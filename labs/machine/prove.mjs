#!/usr/bin/env node
// Proves every state in machine.js and machine.html comes from the recordings
// in labs/workerd-cluster, and fails when a moment is removed or a count or commit size is changed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = import.meta.dirname;
const TRACES_DIR = path.join(ROOT, '../workerd-cluster/traces');

const machineMod = await import(pathToFileURL(path.join(ROOT, '../../preview/shallows/src/figures/machine.js')).href);
const {
  RECORDINGS,
  NODES,
  deriveState,
  buildTimeline,
  momentIndexAtPlayTime,
  renderStage,
  renderStoryboardHtml,
  keyPoints,
} = machineMod;

function extractHtmlRecording(html, mode) {
  const re = new RegExp(
    `<script type="application/json" id="machine-data-${mode}">([\\s\\S]*?)</script>`
  );
  const m = html.match(re);
  assert.ok(m, `machine.html missing embedded ${mode} recording`);
  return JSON.parse(m[1]);
}

function countStageWords(svgMarkup) {
  const wideOnly = svgMarkup.split('</svg>')[0];
  const texts = [...wideOnly.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1].trim());
  // Count alphabetic words (letters); numerals like "3" are numbers, not words.
  const words = texts
    .join(' ')
    .split(/\s+/)
    .filter((tok) => /[A-Za-z]/.test(tok));
  return { words, count: words.length };
}

export function verifyRecording(embedded, truth) {
  assert.equal(
    embedded.moments.length,
    truth.moments.length,
    `${truth.experiment}: moment count mismatch (${embedded.moments.length} vs ${truth.moments.length})`
  );
  assert.deepEqual(embedded, truth, `${truth.experiment}: embedded trace diverges from source`);

  const tl = buildTimeline(embedded);
  const pts = keyPoints(embedded);
  const ms = embedded.moments;

  // Playback duration bounds from specification
  if (truth.experiment === 'crash') {
    assert.ok(
      tl.totalPlayMs >= 20000 && tl.totalPlayMs <= 28000,
      `crash playback ${tl.totalPlayMs} ms must be within 20–28 s`
    );
  } else {
    assert.ok(
      tl.totalPlayMs <= 16000,
      `handover playback ${tl.totalPlayMs} ms must be at most 16 s`
    );
  }

  // Lease / claim / release ordering
  if (truth.experiment === 'crash') {
    assert.ok(
      ms[pts.exit].tMs < truth.leaseExpiresMs && truth.leaseExpiresMs < ms[pts.claim].tMs,
      'crash: claim must occur after lease expiry'
    );
    assert.equal(ms[pts.exit].signal, 'SIGKILL');
    assert.ok(!ms.some((m) => m.kind === 'released'));
  } else {
    assert.ok(
      pts.signal < pts.released && pts.released < pts.claim && pts.five < pts.exit,
      'handover: release must precede claim, exit after count 5'
    );
    assert.ok(ms[pts.claim].tMs < truth.leaseExpiresMs, 'handover: claim occurs before old expiry');
    assert.equal(ms[pts.exit].code, 0);
  }

  const expectedCommits = [];
  const expectedRestores = [];
  const expectedAnswers = [];
  const ackSteps = [];
  let expectedNoAnswers = 0;
  let expectedEpoch = 0;
  let signalMs = null;
  let firstRecoveryAnswerMs = null;
  let maxStageWords = 0;

  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    const s = deriveState(embedded, i);
    const s2 = deriveState(embedded, i);
    assert.deepEqual(s, s2, `${truth.experiment}[${i}]: non-deterministic state`);

    // Single leader invariant
    const activeLeaders = NODES.filter((id) => s.nodes[id].hasAlice).length;
    assert.ok(activeLeaders <= 1, `${truth.experiment}[${i}]: ${activeLeaders} active leaders`);

    // Timeline strict monotonicity and round-trip
    if (i > 0) {
      assert.ok(tl.playTimes[i] > tl.playTimes[i - 1], `${truth.experiment}[${i}]: non-monotonic`);
    }
    assert.equal(momentIndexAtPlayTime(tl, tl.playTimes[i]), i);

    if (m.kind === 'savesCommit') expectedCommits.push(m.bytes);
    if (m.kind === 'restores') expectedRestores.push(m.bytes);
    if (m.kind === 'noAnswer') expectedNoAnswers++;
    if (m.kind === 'leads' || m.kind === 'claims') expectedEpoch = m.epoch;
    if (m.kind === 'signal') signalMs = m.tMs;
    if (m.kind === 'answer') {
      expectedAnswers.push(m.count);
      if (signalMs !== null && firstRecoveryAnswerMs === null) {
        firstRecoveryAnswerMs = m.tMs;
      }
    }

    assert.equal(s.tMs, m.tMs);
    assert.deepEqual(
      s.store.commits.map((c) => c.bytes),
      expectedCommits
    );
    assert.equal(s.store.restoredCount, expectedRestores.length);
    assert.equal(s.silence.noAnswerCount, expectedNoAnswers);
    assert.equal(s.alice.epoch, expectedEpoch);
    assert.equal(s.alice.count, expectedAnswers.length ? expectedAnswers.at(-1) : null);

    if (s.ack.step) ackSteps.push(s.ack.step);

    // Check first-view word count <= 8 at every single moment
    const svg = renderStage(s, { details: false });
    const wc = countStageWords(svg);
    if (wc.count > maxStageWords) maxStageWords = wc.count;
    assert.ok(
      wc.count <= 8,
      `${truth.experiment}[${i}]: stage has ${wc.count} words (${wc.words.join(', ')}), max 8`
    );

    // Check no praise / false claims
    assert.ok(!/restored safely/i.test(s.sentence), 'must not contain praise');
  }

  assert.deepEqual(expectedCommits.slice(0, 3), [407, 125, 125]);
  assert.deepEqual(expectedRestores, [407, 125, 125]);
  assert.deepEqual(expectedAnswers, [1, 2, 3, 3, 4, 5]);
  assert.equal(expectedEpoch, 2);
  assert.equal(firstRecoveryAnswerMs - signalMs, truth.signalToFirstAnswerMs);

  // Every add write progresses save -> check -> answer
  assert.equal(ackSteps.length, 15, `${truth.experiment}: 5 writes × 3 ack steps`);
  for (let w = 0; w < 5; w++) {
    assert.deepEqual(ackSteps.slice(w * 3, w * 3 + 3), ['save', 'check', 'answer']);
  }

  return { maxStageWords, totalPlayMs: tl.totalPlayMs, silencePlayMs: tl.silencePlayMs };
}

// 1. Verify pinned trace bytes
const truths = {};
for (const mode of ['crash', 'handover']) {
  const raw = fs.readFileSync(path.join(TRACES_DIR, `${mode}.replay.json`));
  truths[mode] = JSON.parse(raw.toString('utf8'));
}

// 2. Verify machine.js and machine.html embedded recordings + invariants
const html = fs.readFileSync(path.join(ROOT, 'machine.html'), 'utf8');
for (const mode of ['crash', 'handover']) {
  const htmlRec = extractHtmlRecording(html, mode);
  const stats = verifyRecording(RECORDINGS[mode], truths[mode]);
  verifyRecording(htmlRec, truths[mode]);
  console.log(
    `PASS ${mode}: ${truths[mode].moments.length} moments, ` +
      `playback ${(stats.totalPlayMs / 1000).toFixed(1)} s ` +
      `(silence ${(stats.silencePlayMs / 1000).toFixed(1)} s), ` +
      `max stage words = ${stats.maxStageWords}`
  );
}

// 3. Verify static fallback storyboard in machine.html comes from the trace
assert.ok(
  html.includes(renderStoryboardHtml(truths.crash)),
  'machine.html static storyboard does not match generated output'
);

// 4. Negative mutation tests: removing a moment, changing a count, changing a commit size MUST fail
function assertMutationFails(label, mode, mutate) {
  const copy = structuredClone(RECORDINGS[mode]);
  mutate(copy);
  let failed = false;
  try {
    verifyRecording(copy, truths[mode]);
  } catch {
    failed = true;
  }
  assert.ok(failed, `Proof MUST fail on mutation: ${label}`);
}

assertMutationFails('remove a moment (crash)', 'crash', (c) => c.moments.splice(10, 1));
assertMutationFails('remove a moment (handover)', 'handover', (c) => c.moments.splice(5, 1));
assertMutationFails('change a count (crash)', 'crash', (c) => {
  c.moments.find((m) => m.kind === 'answer' && m.count === 3).count = 99;
});
assertMutationFails('change a commit size (crash)', 'crash', (c) => {
  c.moments.find((m) => m.kind === 'savesCommit' && m.bytes === 407).bytes = 999;
});
assertMutationFails('change a commit size (handover)', 'handover', (c) => {
  c.moments.find((m) => m.kind === 'restores' && m.bytes === 125).bytes = 124;
});

console.log('PASS: all 5 negative mutation tests (remove moment, change count, change commit size) rejected.');

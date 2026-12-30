#!/usr/bin/env node
// Proves that every state shown in machine.html corresponds strictly to the recorded
// moments in crash.replay.json and handover.replay.json, and fails if a moment is
// removed or a count is changed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { deriveState, buildTimeline, momentIndexAtPlayTime, NODES } from '../src/state.mjs';

const CRASH_PATH = 'repo/labs/workerd-cluster/traces/crash.replay.json';
const HANDOVER_PATH = 'repo/labs/workerd-cluster/traces/handover.replay.json';

function extractEmbedded(html) {
  const mCrash = html.match(/crash:\s*(\{[\s\S]*?\}),\n\s*handover:/);
  const mHandover = html.match(/handover:\s*(\{[\s\S]*?\})\n\s*\};/);
  assert.ok(mCrash && mHandover, 'Could not find embedded RECORDINGS in machine.html');
  return {
    crash: JSON.parse(mCrash[1]),
    handover: JSON.parse(mHandover[1]),
  };
}

export function verifyRecording(embedded, truth) {
  // 1. Exact equality with recorded trace (fails immediately if any moment is removed or any count changed)
  assert.equal(embedded.moments.length, truth.moments.length,
    `${truth.experiment}: moment count mismatch (${embedded.moments.length} vs ${truth.moments.length})`);
  assert.deepEqual(embedded, truth, `${truth.experiment}: embedded recording diverges from source trace`);

  const tl = buildTimeline(embedded);
  assert.equal(tl.playTimes.length, embedded.moments.length);

  // 2. Verify every single moment 0..N-1
  let expectedCommits = [];
  let expectedRestores = [];
  let expectedNoAnswers = 0;
  let expectedAnswers = [];
  let expectedEpoch = 0;
  let signalMs = null;
  let firstRecoveryAnswerMs = null;
  let writeAckLog = [];

  for (let i = 0; i < embedded.moments.length; i++) {
    const m = embedded.moments[i];
    const s = deriveState(embedded, i);

    // Determinism: calling deriveState twice returns identical state
    const s2 = deriveState(embedded, i);
    assert.deepEqual(s, s2, `${truth.experiment}[${i}]: non-deterministic state`);

    // At most one process ever runs alice (never copied to 3 machines)
    const activeCount = NODES.filter((id) => s.nodes[id].hasAlice).length;
    assert.ok(activeCount <= 1, `${truth.experiment}[${i}]: ${activeCount} nodes running alice simultaneously`);

    // Update ground-truth expectations directly from moment m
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

    // Check derived state matches ground truth
    assert.equal(s.tMs, m.tMs);
    assert.equal(s.store.commits.length, expectedCommits.length, `${truth.experiment}[${i}]: commit count mismatch`);
    assert.deepEqual(s.store.commits.map((c) => c.bytes), expectedCommits, `${truth.experiment}[${i}]: commit bytes mismatch`);
    assert.equal(s.store.restoredCount, expectedRestores.length, `${truth.experiment}[${i}]: restore count mismatch`);
    assert.equal(s.silence.noAnswerCount, expectedNoAnswers, `${truth.experiment}[${i}]: noAnswer count mismatch`);
    assert.equal(s.alice.epoch, expectedEpoch, `${truth.experiment}[${i}]: epoch mismatch`);

    if (expectedAnswers.length === 0) {
      assert.equal(s.alice.count, null);
    } else {
      assert.equal(s.alice.count, expectedAnswers.at(-1), `${truth.experiment}[${i}]: count mismatch`);
    }

    if (s.ack.step) {
      writeAckLog.push({ i, step: s.ack.step, kind: m.kind });
    }
  }

  // 3. Domain invariants from the recordings
  assert.deepEqual(expectedCommits.slice(0, 3), [407, 125, 125], `${truth.experiment}: initial 3 commit sizes`);
  assert.deepEqual(expectedRestores, [407, 125, 125], `${truth.experiment}: restored commit sizes must match saved`);
  assert.deepEqual(expectedAnswers, [1, 2, 3, 3, 4, 5], `${truth.experiment}: answer count sequence`);
  assert.equal(expectedEpoch, 2, `${truth.experiment}: final epoch must be 2`);
  assert.equal(firstRecoveryAnswerMs - signalMs, truth.signalToFirstAnswerMs,
    `${truth.experiment}: recovery silence duration mismatch`);

  // 4. Write acknowledgement order: every add write must progress save -> check -> answer
  const steps = writeAckLog.map((x) => x.step);
  assert.equal(steps.length, 15, `${truth.experiment}: 5 writes × 3 ack steps`);
  for (let w = 0; w < 5; w++) {
    assert.deepEqual(steps.slice(w * 3, w * 3 + 3), ['save', 'check', 'answer'],
      `${truth.experiment}: write #${w + 1} violated save -> check -> answer order`);
  }

  // 5. Timeline monotonic & crash duration in 20–30 s window
  for (let i = 1; i < tl.playTimes.length; i++) {
    assert.ok(tl.playTimes[i] >= tl.playTimes[i - 1], `${truth.experiment}: non-monotonic timeline at ${i}`);
  }
  if (truth.experiment === 'crash') {
    assert.ok(tl.totalPlayMs >= 20000 && tl.totalPlayMs <= 30000,
      `crash playback duration ${tl.totalPlayMs} ms outside 20–30 s window`);
  }
  // Scrubbing to any playTime resolves to a valid moment index
  assert.equal(momentIndexAtPlayTime(tl, 0), 0);
  assert.equal(momentIndexAtPlayTime(tl, tl.totalPlayMs), embedded.moments.length - 1);
}

// Run proof against machine.html
const html = fs.readFileSync('machine.html', 'utf8');
const embedded = extractEmbedded(html);
const crashTruth = JSON.parse(fs.readFileSync(CRASH_PATH, 'utf8'));
const handoverTruth = JSON.parse(fs.readFileSync(HANDOVER_PATH, 'utf8'));

verifyRecording(embedded.crash, crashTruth);
verifyRecording(embedded.handover, handoverTruth);
console.log(`PASS: crash (${crashTruth.moments.length} moments) and handover (${handoverTruth.moments.length} moments) verified against source traces.`);

// Negative mutation tests: prove the verifier FAILS if a moment is removed or a count is changed
const removedMoment = structuredClone(embedded.crash);
removedMoment.moments.splice(10, 1);
let failedOnRemove = false;
try {
  verifyRecording(removedMoment, crashTruth);
} catch {
  failedOnRemove = true;
}
assert.ok(failedOnRemove, 'Proof script MUST fail when a moment is removed');

const changedCount = structuredClone(embedded.handover);
const ans = changedCount.moments.find((m) => m.kind === 'answer' && m.count === 3);
ans.count = 99;
let failedOnCount = false;
try {
  verifyRecording(changedCount, handoverTruth);
} catch {
  failedOnCount = true;
}
assert.ok(failedOnCount, 'Proof script MUST fail when a count is changed');

console.log('PASS: negative mutation tests confirmed (removing a moment or changing a count fails verification).');

// Proves that every number, instance, filename, hex byte, and metadata field
// in own-database.html comes from memory.replay.json and fails if hardcoded.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const origTracePath = existsSync('repo/labs/workerd-cluster/traces/memory.replay.json')
  ? 'repo/labs/workerd-cluster/traces/memory.replay.json'
  : 'src/inputs/memory.replay.json';
const orig = JSON.parse(readFileSync(origTracePath, 'utf8'));

// Build a completely altered trace with distinct sentinel values
const mutated = structuredClone(orig);
mutated.recordedAt = '2099-07-19T12:00:00.000Z';
mutated.workerd.package = '9.20990719.9';
mutated.workerd.version = 'workerd 2099-07-19\nv8 99.8.7.6';

const instMap = { '6ad8': 'q1w2', aa18: 'e3r4', a591: 't5y6', '73ed': 'u7i8' };
const aliceSavedMap = { 1: 41, 2: 42, 3: 43, 4: 44 };
const bobSavedMap = { 1: 77 };

for (const m of mutated.moments) {
  if (m.kind === 'answer') {
    m.instance = instMap[m.instance] || 'zzzz';
    if (m.name === 'alice') {
      m.saved = aliceSavedMap[m.saved];
      m.field = m.field === 2 ? 12 : 11;
    } else if (m.name === 'bob') {
      m.saved = bobSavedMap[m.saved];
      m.field = 19;
    }
  } else if (m.kind === 'idle') {
    m.seconds = 37;
  }
}

const fileUpdates = [
  { oldVal: 2, newFile: '111111111111111111111111111111111111111111111111111111111111aaaa.sqlite', newHex: 'aa11bb22', newVal: 55 },
  { oldVal: 4, newFile: '222222222222222222222222222222222222222222222222222222222222bbbb.sqlite', newHex: 'cc33dd44', newVal: 44 },
  { oldVal: 1, newFile: '333333333333333333333333333333333333333333333333333333333333cccc.sqlite', newHex: 'ee55ff66', newVal: 77 },
];
for (const f of mutated.files) {
  const u = fileUpdates.find((x) => x.oldVal === f.rows[0].value);
  f.file = u.newFile;
  f.rows[0].key = 'tally';
  f.rows[0].hex = u.newHex;
  f.rows[0].value = u.newVal;
}

const work = mkdtempSync(join(tmpdir(), 'prove-own-db-'));
const mutTracePath = join(work, 'mutated.replay.json');
const mutHtmlPath = join(work, 'mutated.html');
writeFileSync(mutTracePath, JSON.stringify(mutated, null, 1));

execFileSync('node', ['src/build.mjs', '--trace', mutTracePath, '--out', mutHtmlPath], { stdio: 'inherit' });

const browser = await chromium.launch({ executablePath: '/opt/pplx-chromium/chrome' });

async function verifyRendered(htmlPath) {
  const url = 'file://' + htmlPath;

  // Check JS-disabled still
  const noJsCtx = await browser.newContext({ viewport: { width: 760, height: 900 }, javaScriptEnabled: false });
  const noJsPage = await noJsCtx.newPage();
  await noJsPage.goto(url, { waitUntil: 'load' });
  const noJsText = await noJsPage.textContent('body');
  for (const needle of ['2099-07-19', '9.20990719.9', '#u7i8', 'count = 44', 'count = 77', '222222…bbbb.sqlite', '333333…cccc.sqlite', '111111…aaaa.sqlite', 'cc 33 dd 44', 'ee 55 ff 66', 'aa 11 bb 22', 'tally']) {
    assert.ok(noJsText.includes(needle), `No-JS render missing mutated value: ${needle}`);
  }
  for (const stale of ['6ad8', 'aa18', 'a591', '73ed', 'ff 0f 49 08', 'ff 0f 49 02', 'ff 0f 49 04', '46474a', '68e747', '452be7', '1.20261227.1']) {
    assert.ok(!noJsText.includes(stale), `No-JS render still contains hardcoded original value: ${stale}`);
  }
  await noJsCtx.close();

  // Check JS-enabled playback + file lids across every step
  const ctx = await browser.newContext({ viewport: { width: 760, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });

  const allStepText = [];
  const stepCount = await page.evaluate(() => window.__ownDb.steps.length);
  for (let i = 0; i < stepCount; i++) {
    await page.evaluate((k) => window.__ownDb.render(k), i);
    allStepText.push(await page.textContent('body'));
  }
  const combined = allStepText.join('\n');
  for (const needle of ['#q1w2', '#e3r4', '#t5y6', '#u7i8', '37 s quiet', 'saved 41, field 11', 'saved 42, field 12', 'saved 77, field 19', 'saved 43, field 11', 'saved 44, field 11']) {
    assert.ok(combined.includes(needle), `Interactive render missing mutated step value: ${needle}`);
  }
  for (const stale of ['6ad8', 'aa18', 'a591', '73ed', '12 s quiet', '46474a', '68e747', '452be7', 'ff 0f 49 08']) {
    assert.ok(!combined.includes(stale), `Interactive render still contains original value: ${stale}`);
  }

  for (const [name, hex, val, file] of [
    ['alice', 'cc 33 dd 44', '44', '222222222222222222222222222222222222222222222222222222222222bbbb.sqlite'],
    ['bob', 'ee 55 ff 66', '77', '333333333333333333333333333333333333333333333333333333333333cccc.sqlite'],
    ['warmup', 'aa 11 bb 22', '55', '111111111111111111111111111111111111111111111111111111111111aaaa.sqlite'],
  ]) {
    await page.click(`#file-${name}`);
    const lid = await page.textContent('#file-lid');
    assert.ok(lid.includes(file), `Lid for ${name} missing mutated filename`);
    assert.ok(lid.includes('tally'), `Lid for ${name} missing mutated key`);
    assert.ok(lid.includes(hex), `Lid for ${name} missing mutated bytes ${hex}`);
    assert.ok(lid.includes(val), `Lid for ${name} missing mutated value ${val}`);
  }
  await ctx.close();
}

try {
  await verifyRendered(mutHtmlPath);
  console.log('PASS: Mutated trace verified — every number, instance, filename, key, byte, and metadata value comes from memory.replay.json.');

  // Negative self-check: verify that running the same check against the UNMUTATED own-database.html fails as expected
  let failedAsExpected = false;
  try {
    await verifyRendered(join(process.cwd(), 'own-database.html'));
  } catch {
    failedAsExpected = true;
  }
  assert.equal(failedAsExpected, true, 'Proof script must fail when trace data does not match');
  console.log('PASS: Negative self-check confirmed — proof script fails when data is altered/mismatched.');
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}

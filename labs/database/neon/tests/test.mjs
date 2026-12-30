import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const fileUrl = 'file://' + resolve('own-database.html');
const browser = await chromium.launch({ executablePath: '/opt/pplx-chromium/chrome' });

let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log('PASS:', name);
}

try {
  // 1. File-system load, zero console/page errors, zero external requests, 320/400/760px light & dark
  await check('loads from file:// with zero errors, zero external requests, and no overflow at 320/400/760px in light & dark', async () => {
    for (const theme of ['light', 'dark']) {
      for (const width of [320, 400, 760]) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
        const page = await ctx.newPage();
        const errors = [];
        const externalRequests = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(String(e)));
        page.on('request', (req) => {
          const u = req.url();
          if (!u.startsWith('file://') && !u.startsWith('data:')) externalRequests.push(u);
        });
        await page.goto(fileUrl, { waitUntil: 'load' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.equal(errors.length, 0, `Console/page errors at ${width}px ${theme}: ${errors.join('; ')}`);
        assert.equal(externalRequests.length, 0, `External requests: ${externalRequests.join(', ')}`);
        assert.ok(overflow <= 1, `Horizontal overflow ${overflow}px at ${width}px ${theme}`);
        await ctx.close();
      }
    }
  });

  // 2. Jump vs play/step equivalence across all steps
  await check('jumping to any moment yields the exact same picture and code highlight as stepping/playing to it', async () => {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 } });
    const pageA = await ctx.newPage();
    const pageB = await ctx.newPage();
    await pageA.goto(fileUrl, { waitUntil: 'load' });
    await pageB.goto(fileUrl, { waitUntil: 'load' });

    const snap = (page) =>
      page.evaluate(() => ({
        svg: document.getElementById('stage-svg').innerHTML,
        capMain: document.getElementById('cap-main').textContent,
        capSub: document.getElementById('cap-sub').textContent,
        capTime: document.getElementById('cap-time').textContent,
        activeLines: [...document.querySelectorAll('.cl.active')].map((e) => e.dataset.line),
        goneLines: [...document.querySelectorAll('.cl.gone')].map((e) => e.dataset.line),
        guessHidden: document.getElementById('guess-strip').hidden,
      }));

    const count = await pageA.evaluate(() => window.__ownDb.steps.length);
    for (let k = 0; k < count; k++) {
      if (k > 0) await pageA.click('#btn-next');
      // Jump backwards then directly to k on pageB
      await pageB.evaluate((idx) => {
        window.__ownDb.render(window.__ownDb.steps.length - 1);
        window.__ownDb.render(idx);
      }, k);
      assert.deepEqual(await snap(pageB), await snap(pageA), `Mismatch at step ${k}`);
    }
    await ctx.close();
  });

  // 3. Opened file lids: table, key, raw bytes, value, matching explanation, Workers KV distinction
  await check('all three SQLite files open with exact schema, key, bytes, value, and matching rationale', async () => {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(fileUrl, { waitUntil: 'load' });

    const expected = [
      ['alice', '46474a029cba4eee052dd57728c93865453a9d17cba6a659abc3d132b450bd1f.sqlite', 'ff 0f 49 08', '4'],
      ['bob', '68e747fe768270818843d0d1f4428519d25f3e14f5dab6a834d35dbf4bd3b53a.sqlite', 'ff 0f 49 02', '1'],
      ['warmup', '452be75f22fb7642dead70d9dde96139b5bcb4db0b4d9e039857b6e57d5655e6.sqlite', 'ff 0f 49 04', '2'],
    ];
    for (const [name, file, hex, val] of expected) {
      await page.click(`#file-${name}`);
      const lidVisible = await page.evaluate(() => !document.getElementById('file-lid').hidden);
      assert.equal(lidVisible, true, `Lid should open for ${name}`);
      const lidText = await page.textContent('#file-lid');
      assert.ok(lidText.includes(file), `Missing full filename for ${name}`);
      assert.ok(lidText.includes('CREATE TABLE _cf_KV'), `Missing schema for ${name}`);
      assert.ok(lidText.includes('count'), `Missing key for ${name}`);
      assert.ok(lidText.includes(hex), `Missing raw bytes ${hex} for ${name}`);
      assert.ok(lidText.includes(val), `Missing value ${val} for ${name}`);
      assert.ok(lidText.includes('hash'), `Missing hash matching explanation for ${name}`);
      assert.ok(lidText.includes('not the separate Workers KV service'), `Missing Workers KV distinction`);
    }
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.getElementById('file-lid').hidden), true, 'Escape closes lid');
    await ctx.close();
  });

  // 4. Optional non-blocking guess: skipping loses nothing, guessing shows feedback
  await check('skipping the guess loses nothing; clicking a guess gives accurate feedback', async () => {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(fileUrl, { waitUntil: 'load' });
    // Skip guess: move through idle (step 3) to step 4
    await page.evaluate(() => window.__ownDb.render(3));
    assert.equal(await page.evaluate(() => document.getElementById('guess-strip').hidden), false);
    await page.click('#btn-next');
    assert.equal(await page.evaluate(() => document.getElementById('guess-feedback').hidden), true);
    assert.ok((await page.textContent('#cap-main')).includes('saved 3, field 1'));

    // Now go back, pick guess, advance
    await page.click('#btn-prev');
    await page.click('.guess-btn[data-guess="3-1"]');
    await page.click('#btn-next');
    assert.equal(await page.evaluate(() => document.getElementById('guess-feedback').hidden), false);
    assert.ok((await page.textContent('#guess-feedback')).includes('matched'));
    await ctx.close();
  });

  // 5. Keyboard navigation, reduced motion, screen-reader live region, and truth guardrails
  await check('keyboard navigation, reduced motion, screen-reader text, and truth guardrails work', async () => {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(fileUrl, { waitUntil: 'load' });

    // Reduced motion starts at step 4 (informative still with both files & field 1 vs saved 3)
    assert.equal(await page.evaluate(() => window.__ownDb.cur), 4);
    await page.keyboard.press('Home');
    assert.equal(await page.evaluate(() => window.__ownDb.cur), 0);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => window.__ownDb.cur), 1);
    await page.keyboard.press('End');
    assert.equal(await page.evaluate(() => window.__ownDb.cur), 8);

    const liveText = await page.textContent('#live-region');
    assert.ok(liveText.includes('SIGTERM'), 'Live region announces current step');

    const fullText = await page.textContent('body');
    assert.ok(fullText.includes('Recorded 2026-12-30'), 'Includes recorded date');
    assert.ok(fullText.includes('1.20261227.1'), 'Includes workerd version');
    assert.ok(fullText.includes('One workerd process on one computer'), 'Includes single-process setting');
    assert.ok(fullText.includes('no endorsement'), 'Includes no endorsement');
    assert.ok(fullText.includes('not promised'), 'Does not generalise idle eviction time');
    await ctx.close();
  });

  // 6. Still picture without JavaScript
  await check('no-JS still shows two names, two separate SQLite files, temporary vs saved, and hides JS controls', async () => {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(fileUrl, { waitUntil: 'load' });
    const svgText = await page.textContent('#stage-svg');
    assert.ok(svgText.includes('/alice') && svgText.includes('/bob'));
    assert.ok(svgText.includes('this.field') && svgText.includes('count = 4') && svgText.includes('count = 1'));
    assert.ok(svgText.includes('46474a') && svgText.includes('68e747'));
    const controlsVisible = await page.isVisible('#controls');
    assert.equal(controlsVisible, false, 'JS-only playback controls hidden without JS');
    await ctx.close();
  });

  console.log(`\nAll ${passed} tests passed.`);
} finally {
  await browser.close();
}

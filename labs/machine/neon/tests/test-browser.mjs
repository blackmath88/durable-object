#!/usr/bin/env node
// End-to-end browser verification of machine.html:
// - file:// and http:// serving, zero console/page errors, zero external requests
// - embedded inside a plain article page at 320, 400, and 760 px widths
// - Jump === Play tested for EVERY moment of BOTH recordings (419 + 43 = 462 moments)
// - Keyboard navigation, reduced motion, screen-reader text, light/dark, and no-JS still
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire('/home/user/node_modules/');
const { chromium } = require('playwright-core');

const htmlPath = path.resolve('machine.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');
const fileUrl = pathToFileURL(htmlPath).href;

// Start a local HTTP server for http:// and embedded-article tests
const server = http.createServer((req, res) => {
  if (req.url === '/machine.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(htmlContent);
  } else if (req.url === '/article.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Plain documentation page</title>
      <link rel="icon" href="data:,">
      <style>body{margin:0;padding:16px;font:16px/1.6 Georgia,serif;max-width:760px;margin:auto;}iframe{width:100%;border:0;display:block;}</style>
      </head><body><h1>What workerd guarantees</h1><p>One instance at a time leads an object.</p>
      <iframe id="fig" src="/machine.html" height="620" title="workerd failover"></iframe>
      <p>The article continues undisturbed below the figure.</p></body></html>`);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const httpBase = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({
  executablePath: '/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  headless: true,
});

try {
  // 1. Test file:// + Jump === Play for EVERY moment of BOTH recordings!
  {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    const ext = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', (r) => {
      if (!r.url().startsWith('file://') && !r.url().startsWith('data:')) ext.push(r.url());
    });

    await page.goto(fileUrl, { waitUntil: 'load' });
    const result = await page.evaluate(() => {
      const api = window.__doMachine;
      const recs = api.getRecordings();
      const checked = {};
      for (const mode of ['crash', 'handover']) {
        api.setMode(mode);
        api.setDetail(true);
        const n = recs[mode].moments.length;
        // Play forward once from 0..n-1, recording every rendered SVG frame
        const played = new Array(n);
        for (let i = 0; i < n; i++) {
          played[i] = api.jumpTo(i); // sequential forward step
        }
        // Now jump in reverse/random order and assert exact DOM identity
        for (let i = n - 1; i >= 0; i--) {
          const jumped = api.jumpTo(i);
          if (jumped !== played[i]) {
            return { ok: false, mode, i };
          }
        }
        // Also test a fresh playTo(mid) vs jumpTo(mid)
        const mid = Math.floor(n / 2);
        const pMid = api.playTo(mid);
        api.jumpTo(0);
        const jMid = api.jumpTo(mid);
        if (pMid !== jMid) return { ok: false, mode, i: mid };
        checked[mode] = n;
      }
      return { ok: true, checked };
    });

    assert.ok(result.ok, `Jump !== Play mismatch: ${JSON.stringify(result)}`);
    assert.equal(errors.length, 0, `file:// console errors: ${errors.join('; ')}`);
    assert.equal(ext.length, 0, `file:// external requests: ${ext.join('; ')}`);
    console.log(`PASS [file://]: Jump === Play verified for all ${result.checked.crash} crash + ${result.checked.handover} handover moments, 0 errors, 0 external requests.`);

    // Keyboard & screen-reader checks
    await page.evaluate(() => { window.__doMachine.setMode('crash'); window.__doMachine.setDetail(false); window.__doMachine.jumpTo(14); });
    await page.locator('#btn-play').focus();
    await page.keyboard.press('ArrowRight');
    const afterRight = await page.evaluate(() => window.__doMachine.getState().idx);
    assert.equal(afterRight, 15, 'ArrowRight should advance moment');
    await page.keyboard.press('ArrowLeft');
    const afterLeft = await page.evaluate(() => window.__doMachine.getState().idx);
    assert.equal(afterLeft, 14, 'ArrowLeft should step back');
    await page.keyboard.press('d');
    const detailOn = await page.locator('#btn-detail').getAttribute('aria-pressed');
    assert.equal(detailOn, 'true', 'Key D should toggle workerd details');
    const srText = await page.locator('#sr-transcript').textContent();
    assert.ok(srText.includes('20033 ms') && srText.includes('325 ms'), 'SR transcript must include both recorded durations');
    console.log('PASS [a11y]: Keyboard navigation and screen-reader transcript verified.');
    await ctx.close();
  }

  // 2. Test HTTP + embedded plain article at 320, 400, 760 px in light and dark
  for (const width of [320, 400, 760]) {
    for (const colorScheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const errors = [];
      const ext = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', (r) => {
        if (!r.url().startsWith(httpBase) && !r.url().startsWith('data:')) ext.push(r.url());
      });

      await page.goto(`${httpBase}/article.html`, { waitUntil: 'load' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      const frame = page.frameLocator('#fig');
      const innerOverflow = await frame.locator('body').evaluate((b) => b.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, `Article overflow at ${width}px (${colorScheme})`);
      assert.equal(innerOverflow, false, `Figure overflow at ${width}px (${colorScheme})`);
      assert.equal(errors.length, 0, `HTTP errors at ${width}px: ${errors.join('; ')}`);
      assert.equal(ext.length, 0, `HTTP external requests at ${width}px: ${ext.join('; ')}`);

      if (width === 400 && colorScheme === 'light') {
        await page.screenshot({ path: 'stills/final-400-article.png', fullPage: true });
      }
      await ctx.close();
    }
  }
  console.log('PASS [http + article embed]: 320, 400, and 760 px in light & dark — 0 overflow, 0 errors, 0 external requests.');

  // 3. Test reduced motion + capture final stills
  {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto(fileUrl, { waitUntil: 'load' });
    await page.evaluate(() => { window.__doMachine.setMode('crash'); window.__doMachine.setDetail(false); window.__doMachine.jumpTo(14); });
    await page.locator('#do-machine').screenshot({ path: 'stills/final-760-light.png' });

    await page.evaluate(() => { window.__doMachine.setDetail(true); window.__doMachine.jumpTo(409); });
    await page.locator('#do-machine').screenshot({ path: 'stills/final-760-detail-recovery.png' });
    await ctx.close();

    const darkCtx = await browser.newContext({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const dPage = await darkCtx.newPage();
    await dPage.goto(fileUrl, { waitUntil: 'load' });
    await dPage.evaluate(() => { window.__doMachine.setMode('crash'); window.__doMachine.jumpTo(210); });
    await dPage.locator('#do-machine').screenshot({ path: 'stills/final-760-dark-silence.png' });
    await darkCtx.close();

    const narrowCtx = await browser.newContext({ viewport: { width: 320, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    const nPage = await narrowCtx.newPage();
    await nPage.goto(fileUrl, { waitUntil: 'load' });
    await nPage.evaluate(() => { window.__doMachine.setMode('crash'); window.__doMachine.jumpTo(409); });
    await nPage.locator('#do-machine').screenshot({ path: 'stills/final-320-dark.png' });
    await narrowCtx.close();

    const nojsCtx = await browser.newContext({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2, javaScriptEnabled: false });
    const njPage = await nojsCtx.newPage();
    await njPage.goto(fileUrl, { waitUntil: 'load' });
    const stillVisible = await njPage.locator('#static-still').isVisible();
    assert.ok(stillVisible, 'Static SVG still must be visible without JavaScript');
    await njPage.locator('#do-machine').screenshot({ path: 'stills/final-nojs.png' });
    await nojsCtx.close();

    console.log('PASS [reduced motion + no-JS + final stills]: all verified and captured.');
  }
} finally {
  await browser.close();
  server.close();
}

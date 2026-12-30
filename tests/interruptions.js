import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { createRequire } from "node:module";

// From the repository root: npm run build:shallows && node /path/to/repro.mjs
const repo = resolve(process.env.REPO_ROOT || ".");
const { chromium, firefox, webkit } = createRequire(resolve(repo, "package.json"))("playwright");
const engine = process.env.BROWSER || "chromium";
const dist = resolve(repo, "preview/shallows/dist");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
await readFile(resolve(dist, "index.html"));
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const file = resolve(dist, "." + (pathname === "/" ? "/index.html" : pathname));
  if (!file.startsWith(dist + sep)) return res.writeHead(404).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath: process.env.BROWSER_EXE || undefined,
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const evidence = process.env.EVIDENCE_DIR;
const runs = Number(process.env.REPEAT || 1);
const tests = [];
const check = (id, name, test, options = {}) => tests.push({ id, name, test, options });

check("01", "A failed figure load is explained and Back stays usable", async (page, shot) => {
  await page.route("**/figures/machine.js", (route) => route.abort());
  const failed = page.waitForEvent("requestfailed", { predicate: r => r.url().endsWith("/machine.js") });
  await page.goto(url + "#counter");
  await page.locator("[data-door=counter]").click();
  await failed;
  await page.waitForTimeout(150);
  await shot();
  assert.match(await page.locator("#cat-door").innerText(), /could not|couldn.t|unavailable/i);
  await page.getByRole("button", { name: "Back to the example" }).click();
  await page.locator("[data-door=counter]").waitFor();
});

check("02", "The active recording stops when reduced motion changes", async (page, shot) => {
  const stillPlaying = [];
  for (const [hash, selector] of [["seat/waiting", ".fig-controls button"], ["memory/database", ".db-figure button"], ["counter/machine", "[data-dm-play]"]]) {
    await page.goto("about:blank");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(url + "#" + hash);
    const pause = page.locator(selector).filter({ hasText: "Pause" });
    await pause.waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(200);
    if (await pause.isVisible()) stillPlaying.push(hash);
    if (hash === "seat/waiting") await shot();
  }
  assert.deepEqual(stillPlaying, []);
});

check("03", "Tab wraps in both directions inside the modal", async (page, shot) => {
  await page.goto(url + "#counter");
  const back = page.locator("#cat-back");
  const last = page.locator("[data-door=counter]");
  await back.focus();
  await page.keyboard.press("Shift+Tab");
  await shot();
  assert.equal(await last.evaluate(el => document.activeElement === el), true,
    "Shift+Tab from All examples must focus the last control, not leave the dialog");
  await page.keyboard.press("Tab");
  assert.equal(await back.evaluate(el => document.activeElement === el), true);
  await page.goto(url + "#seat/waiting");
  const summary = page.locator("#cat-door summary");
  await summary.waitFor();
  await back.focus();
  await page.keyboard.press("Shift+Tab");
  assert.equal(await summary.evaluate(el => document.activeElement === el), true);
  await page.keyboard.press("Tab");
  assert.equal(await back.evaluate(el => document.activeElement === el), true);
}, { reducedMotion: "reduce" });

check("04", "Each database timeline update has one live-region producer", async (page, shot) => {
  const duplicates = [];
  for (const [hash, selector] of [["memory/database", ".db-sr"], ["counter/machine", "[data-dm-sentence]"]]) {
    await page.goto(url + "#" + hash);
    await page.waitForFunction(sel => document.querySelector(sel)?.textContent.trim(), selector);
    const producers = await page.locator("#cat-door :is([aria-live=polite],[role=status])").evaluateAll(els =>
      els.map(el => el.textContent.trim()).filter(Boolean));
    if (hash === "memory/database") await shot();
    if (producers.length !== 1) duplicates.push([hash, producers]);
  }
  assert.deepEqual(duplicates, []);
});

check("05", "With JavaScript disabled, the catalogue still lists the examples", async (page, shot) => {
  await page.goto(url + "#catalogue");
  await shot();
  assert.equal(await page.locator("#cat-grid a").count(), 19);
}, { javaScriptEnabled: false });

check("06", "With JavaScript disabled, dead Pause and Replay controls are hidden", async (page, shot) => {
  await page.goto(url);
  await shot("cover");
  await page.goto(url + "#what-is-a-durable-object");
  await shot("opening");
  assert.deepEqual(await Promise.all(["#shallows-pause", "#opening-replay"].map(id => page.locator(id).isVisible())), [false, false]);
}, { javaScriptEnabled: false, viewport: { width: 1100, height: 800 } });

check("07", "Replay keeps the first sender visible before the bridge lands", async (page, shot) => {
  await page.goto(url);
  const replay = page.locator("#opening-replay");
  await page.evaluate(() => scrollTo({ top: document.querySelector("#what-is-a-durable-object").offsetTop - 170, behavior: "instant" }));
  const sender = page.locator("[data-first-person]");
  assert.ok(await sender.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  }), "precondition: sender is in the viewport");
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector("#fleck-bridge")).opacity) > 0);
  await replay.click();
  await shot();
  assert.equal(await sender.evaluate(el => getComputedStyle(el).opacity), "1");
}, { viewport: { width: 360, height: 900 } });

check("08", "The dialog name follows the visible example or experiment heading", async (page, shot) => {
  await page.goto(url + "#counter/machine");
  await page.locator("#cat-door h2").waitFor();
  const view = page.locator("#cat-view");
  const doorName = await view.getAttribute("aria-labelledby");
  await shot();
  assert.equal(await page.getByRole("dialog", { name: "What if the machine disappears?", exact: true }).count(), 1,
    `Dialog labelled by ${doorName}`);
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog", { name: "Build a counter", exact: true }).count(), 1);
}, { reducedMotion: "reduce" });

check("09", "Fullscreen recording yields a printable document instead of a fixed overlay", async (page, shot) => {
  await page.goto(url + "#memory/database");
  await page.locator(".db-figure").waitFor();
  await page.emulateMedia({ media: "print" });
  if (process.env.PRINT_FILE && engine === "chromium") {
    await page.pdf({ path: process.env.PRINT_FILE, format: "A4" });
  }
  const state = await page.evaluate(() => [getComputedStyle(document.body).position,
    getComputedStyle(document.querySelector("#cat-view")).position,
    getComputedStyle(document.querySelector("#cat-door")).overflowY]);
  await shot();
  assert.deepEqual(state, ["static", "static", "visible"]);
}, { reducedMotion: "reduce" });

check("10", "Forced colors distinguishes the current step from completed steps", async (page, shot) => {
  await page.goto(url + "#counter");
  const current = page.locator("#cat-beats [aria-current=step]");
  await current.waitFor();
  const styles = await page.locator("#cat-beats :is(.done,[aria-current=step])").evaluateAll(items =>
    items.map(el => {
      const style = getComputedStyle(el, "::before");
      return [style.backgroundColor, style.borderStyle, style.borderWidth, style.boxShadow];
    }));
  await shot();
  assert.ok(styles.length > 1 && JSON.stringify(styles.at(-1)) !== JSON.stringify(styles[0]),
    JSON.stringify(styles));
}, { forcedColors: "active", reducedMotion: "reduce" });

check("11", "A database recording does not skip ahead while the tab is hidden", async (page, shot) => {
  await page.clock.install();
  await page.addInitScript(() => {
    // Headless tabs do not reliably get native visibility transitions. Mirror native RAF suspension
    // and keep the virtual minute short. The separate headed experiment uses a real tab and minute.
    const raf = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const pending = new Map();
    let hidden = false;
    let serial = 0;
    Object.defineProperty(document, "hidden", { get: () => hidden });
    window.setTestHidden = (value) => {
      hidden = value;
      document.dispatchEvent(new Event("visibilitychange"));
    };
    window.requestAnimationFrame = (callback) => {
      const id = ++serial;
      const run = now => {
        if (hidden) pending.set(id, raf(run));
        else {
          pending.delete(id);
          callback(now);
        }
      };
      pending.set(id, raf(run));
      return id;
    };
    window.cancelAnimationFrame = id => {
      cancel(pending.get(id));
      pending.delete(id);
    };
  });
  await page.goto(url + "#memory/database");
  const timeline = page.locator(".db-time");
  await timeline.waitFor();
  await page.clock.runFor(250);
  const before = await page.evaluate(() => {
    window.setTestHidden(true);
    return document.querySelector(".db-time").valueAsNumber;
  });
  assert.ok(before > 0 && before < 2000, `precondition: just started, got ${before} ms`);
  await page.clock.fastForward(61000);
  assert.equal(Number(await timeline.inputValue()), before, "precondition: no visible frames ran in the hidden tab");
  await page.evaluate(() => window.setTestHidden(false));
  await page.clock.runFor(200);
  const after = Number(await timeline.inputValue());
  await shot();
  assert.ok(after > before && after < before + 1000, `playhead jumped from ${before} to ${after} ms`);
});

let failures = 0;
try {
  if (evidence) await mkdir(evidence, { recursive: true });
  console.log(`${engine} ${browser.version()}`);
  for (const { id, name, test, options } of tests) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(id)) continue;
    for (let n = 1; n <= runs; n++) {
      const context = await browser.newContext({ viewport: { width: 1100, height: 800 }, ...options });
      await context.route("**/*", route => {
        const requestUrl = route.request().url();
        return requestUrl.startsWith(url) || /^(data|blob):/.test(requestUrl) ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(4500);
      try {
        await test(page, async (suffix = "") => {
          if (evidence) await page.screenshot({ path: resolve(evidence, `${id}-${n}${suffix && "-" + suffix}.png`) });
        });
        console.log(`PASS ${id}.${n} ${name}`);
      } catch (error) {
        failures++;
        console.log(`FAIL ${id}.${n} ${name}\n  ${error.message}`);
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await new Promise((ok) => server.close(ok));
}
process.exitCode = Number(failures > 0);

// Acceptance test for preview/shallows. Reads the built folder, or a live URL: node tests/shallows.js [URL]
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const dist = fileURLToPath(new URL("../preview/shallows/dist/", import.meta.url));
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname));
  try {
    const body = await readFile(join(dist, path.endsWith("/") ? path + "index.html" : path));
    response.writeHead(200, { "content-type": types[extname(path)] ?? "text/html" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = process.argv[2] ?? `http://127.0.0.1:${server.address().port}/`;
const examples = [
  "counter", "memory", "meta", "kv", "stream", "alarm", "ttl", "ws", "hib", "test",
  "seat", "control", "out", "in", "session", "user", "load", "timers", "tenants",
];

const browser = await chromium.launch();
let failed = 0;
async function check(name, options, run) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && problems.push(response.status() + " " + response.url()));
  page.on("request", (request) => {
    if (!request.url().startsWith(new URL(url).origin) && !/^(data|blob):/.test(request.url()))
      problems.push("external " + request.url());
  });
  try {
    await page.goto(url);
    await run(page);
    assert.deepEqual(problems, []);
    console.log("ok   " + name);
  } catch (error) {
    failed++;
    console.log("FAIL " + name + "\n     " + error.message.split("\n").slice(0, 12).join("\n     "));
  }
  await context.close();
}

const definition = (page) => page.getByRole("heading", { name: "What is a Durable Object?" });
const catalogue = (page) => page.getByRole("heading", { name: "The Durable Objects catalogue, drawn" });
const card = (page, id) => page.locator(`button[data-id="${id}"], a[data-id="${id}"]`);
const dialog = (page) => page.locator('[role="dialog"]:visible, dialog[open]');
const pixels = (page) =>
  page.locator("section canvas").first().evaluate((canvas) => canvas.toDataURL());
// The number the page tells a screen reader, not the canvas.
const count = (page) => page.locator("[data-count]").getAttribute("data-count");
const settled = (page) =>
  page.waitForFunction(() => document.querySelector("[data-count]")?.dataset.count === "2", null, { timeout: 20000 });

for (const width of [320, 360, 600, 768, 800, 801, 1024, 1440, 1920]) {
  await check(`three sections, native scroll, no overflow at ${width}`, { viewport: { width, height: 800 } }, async (page) => {
    assert.equal(await page.locator("section:not([role=dialog] section)").count(), 3);
    await page.getByRole("heading", { level: 1 }).waitFor();
    assert.match((await page.getByRole("heading", { level: 1 }).innerText()).replace(/\s+/g, " "), /^A thing that remembers\.$/);
    assert.equal(await definition(page).count(), 1);
    assert.equal(await catalogue(page).count(), 1);
    const state = await page.evaluate(() => ({
      snap: getComputedStyle(document.documentElement).scrollSnapType,
      overflow: document.documentElement.scrollWidth - innerWidth,
      ids: [...document.querySelectorAll("[id]")].map((e) => e.id).filter((id, i, all) => all.indexOf(id) !== i),
      frames: document.querySelectorAll("iframe").length,
    }));
    assert.deepEqual(state, { snap: "none", overflow: 0, ids: [], frames: 0 });
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.mouse.move(width / 2, 400);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => Math.round(scrollY)), 500);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), height, "layout jumped");
  });
}

await check("the cover has no study controls and an arrow to the question", {}, async (page) => {
  const cover = page.locator("section:not([role=dialog] section)").first();
  assert.doesNotMatch(await cover.innerText(), /0\d \/|basin|far shore|the shallows/i);
  await cover.locator('a[href^="#"]').click();
  await page.waitForFunction(() => {
    const heading = [...document.querySelectorAll("h2")].find((h) => h.textContent.trim() === "What is a Durable Object?");
    const box = heading.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight;
  });
});

await check("exactly the owner's three lines, nothing else to read", {}, async (page) => {
  const lines = await page.locator(".explain p:not(.sr-only)").allInnerTexts();
  assert.deepEqual(lines, ["A Worker does things.", "A database remembers things.", "A Durable Object does both."]);
  assert.equal((await page.locator(".explain").innerText()).replace(/\s+/g, " ").replace(/[+\d ]+(?=\+|\d|$)/g, "").includes("small program"), false);
});

await check("Pause freezes the cover, resume continues", {}, async (page) => {
  await page.waitForTimeout(500);
  const moving = await pixels(page);
  await page.waitForTimeout(500);
  assert.notEqual(await pixels(page), moving);
  await page.getByRole("button", { name: /pause/i }).click();
  await page.waitForTimeout(200);
  const still = await pixels(page);
  await page.waitForTimeout(700);
  assert.equal(await pixels(page), still);
  await page.getByRole("button", { name: /play|resume/i }).first().click();
  await page.waitForTimeout(500);
  assert.notEqual(await pixels(page), still);
});

await check("the counter ends at 2, also after five replays and scrolling away", {}, async (page) => {
  await definition(page).scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelectorAll("section:not([role=dialog] section)")[1].scrollIntoView());
  await settled(page);
  const replay = page.getByRole("button", { name: /replay/i });
  for (let i = 0; i < 5; i++) await replay.click();
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    seen.add(await count(page));
    await page.evaluate((y) => scrollTo(0, y), i % 2 ? 900 : 0);
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => document.querySelectorAll("section:not([role=dialog] section)")[1].scrollIntoView());
  await settled(page);
  for (let i = 0; i < 20; i++) {
    seen.add(await count(page));
    await page.waitForTimeout(200);
  }
  assert.equal(await count(page), "2");
  assert.ok([...seen].every((n) => ["0", "1", "2"].includes(n)), [...seen].join());
});

await check("reduced motion is still and complete", { reducedMotion: "reduce" }, async (page) => {
  await page.waitForTimeout(300);
  const cover = await pixels(page);
  await page.waitForTimeout(600);
  assert.equal(await pixels(page), cover);
  await page.evaluate(() => document.querySelectorAll("section:not([role=dialog] section)")[1].scrollIntoView());
  await page.waitForTimeout(300);
  assert.equal(await count(page), "2");
  assert.equal(await page.getByRole("button", { name: /^(play|pause)$/i }).count(), 0);
  const shot = await page.screenshot();
  await page.waitForTimeout(700);
  assert.ok(shot.equals(await page.screenshot()), "something moves");
});

await check("nineteen cards, the counter first, credit and legacy link", {}, async (page) => {
  assert.deepEqual(await page.locator("[data-id]").evaluateAll((all) => all.map((e) => e.dataset.id)), examples);
  const text = await page.locator("body").innerText();
  assert.match(text, /Cloudflare/);
  assert.match(text, /independent|unofficial/i);
  assert.match(text, /simulat/i);
  assert.equal(
    await page.getByRole("link", { name: "Legacy version" }).getAttribute("href"),
    "https://review.durable-objects-03.pages.dev/",
  );
});

for (const [i, id] of examples.entries()) {
  const how = ["Escape", "All examples", "browser Back"][i % 3];
  await check(`${id} opens by click and returns with ${how}`, {}, async (page) => {
    await card(page, id).scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    const title = await card(page, id).locator("b").innerText();
    const before = await page.evaluate(() => Math.round(scrollY));
    await card(page, id).click();
    await dialog(page).waitFor();
    assert.equal(new URL(page.url()).hash, "#" + id);
    assert.equal(await dialog(page).getByRole("heading").first().innerText(), title);
    assert.match(
      await dialog(page).getByRole("link", { name: /original/i }).getAttribute("href"),
      /^https:\/\/developers\.cloudflare\.com\/durable-objects\//,
    );
    assert.equal(await dialog(page).locator("[aria-current=step] code").count(), 1);
    if (how === "Escape") await page.keyboard.press("Escape");
    else if (how === "browser Back") await page.goBack();
    else await dialog(page).getByRole("button", { name: "All examples" }).click();
    await dialog(page).waitFor({ state: "hidden" });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.id), id);
    assert.ok(Math.abs((await page.evaluate(() => scrollY)) - before) <= 1, "scroll position moved");
  });
  await check(`#${id} opens directly`, {}, async (page) => {
    await page.goto(url + "#" + id);
    await page.reload();
    await dialog(page).waitFor();
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
    await page.waitForTimeout(150);
    const box = await card(page, id).boundingBox();
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.id), id);
    assert.ok(box.y > -box.height && box.y < 900, "card is not on screen");
  });
}

await check("the counter example plays through its code steps in order", {}, async (page) => {
  await page.goto(url + "#counter");
  await page.reload();
  await dialog(page).waitFor();
  const steps = await page.evaluate(async () => {
    const seen = [];
    const end = Date.now() + 30000;
    while (Date.now() < end) {
      const all = [...document.querySelectorAll('[role="dialog"] button:has(code), dialog button:has(code)')];
      const now = all.findIndex((b) => b.getAttribute("aria-current") === "step");
      if (now >= 0 && seen.at(-1) !== now) seen.push(now);
      if (/play again/i.test(document.querySelector('[role="dialog"], dialog').innerText) && now === all.length - 1) break;
      await new Promise((r) => setTimeout(r, 60));
    }
    return seen;
  });
  assert.deepEqual(steps, [0, 1, 2]);
});

await check("the example is a real dialog: focus stays inside", {}, async (page) => {
  await card(page, "kv").click();
  await dialog(page).waitFor();
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("[role=dialog]"));
    assert.ok(inside, "focus reached the page behind");
  }
});

await check("Next then Back, and Back, Forward, Escape, all return to the opened card", { viewport: { width: 360, height: 780 } }, async (page) => {
  await page.evaluate(() => scrollTo({ top: document.querySelector("[data-id=counter]").getBoundingClientRect().top + scrollY - 120, behavior: "instant" }));
  await page.waitForTimeout(200);
  const before = await page.evaluate(() => scrollY);
  const home = async () => {
    await dialog(page).waitFor({ state: "hidden" });
    await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(() => [document.activeElement.dataset.id, scrollY]), ["counter", before]);
  };
  await card(page, "counter").click();
  await dialog(page).getByRole("button", { name: "Next example" }).click();
  await page.goBack();
  await home();
  await card(page, "counter").click();
  await page.goBack();
  await home();
  await card(page, "counter").click();
  await dialog(page).getByRole("button", { name: "Next example" }).click();
  await page.reload();
  await dialog(page).waitFor();
  await page.goBack();
  await home();
  await page.goForward();
  await dialog(page).waitFor();
  await page.keyboard.press("Escape");
  await home();
});

await check("a deep link never leads out of the site on Escape", {}, async (page) => {
  await page.goto("about:blank");
  await page.goto(url + "#kv");
  await dialog(page).getByRole("button", { name: "Next example" }).click();
  await page.keyboard.press("Escape");
  await dialog(page).waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement.dataset.id), "stream");
});

await check("Replay and examples still play while the cover is paused", {}, async (page) => {
  await page.getByRole("button", { name: /pause/i }).click();
  await page.evaluate(() => document.querySelectorAll("section")[1].scrollIntoView());
  await settled(page);
  await page.getByRole("button", { name: /replay/i }).click();
  assert.equal(await count(page), "0");
  await settled(page);
  await card(page, "counter").click();
  await dialog(page).locator("[aria-current=step]", { hasText: "Increment" }).waitFor({ timeout: 15000 });
});

for (const [id, slug, ask] of [
  ["counter", "machine", "What if the machine disappears?"],
  ["memory", "database", "What if it is saved?"],
  ["seat", "waiting", "What if it waits in between?"],
]) {
  await check(`#${id} leads to "${ask}" and back, step by step`, {}, async (page) => {
    await card(page, id).click();
    await dialog(page).getByRole("button", { name: ask }).click();
    await dialog(page).getByRole("heading", { name: ask }).waitFor();
    assert.equal(new URL(page.url()).hash, `#${id}/${slug}`);
    await dialog(page).getByRole("button", { name: "Pause" }).waitFor();
    await page.keyboard.press("Escape");
    await dialog(page).locator("[aria-current=step]").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.door), id);
    await page.goForward();
    await dialog(page).getByRole("heading", { name: ask }).waitFor();
    await dialog(page).getByRole("button", { name: "Back to the example" }).click();
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), id);
  });
  await check(`#${id}/${slug} opens directly, also still`, { reducedMotion: "reduce" }, async (page) => {
    await page.goto(url + `#${id}/${slug}`);
    await page.reload();
    await dialog(page).getByRole("heading", { name: ask }).waitFor();
    await page.locator(".door-figure > *").first().waitFor();
    const shot = await page.screenshot();
    await page.waitForTimeout(600);
    assert.ok(shot.equals(await page.screenshot()), "something moves");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
  });
}

await check("reduced motion shows a chosen code step at once", { reducedMotion: "reduce" }, async (page) => {
  await card(page, "counter").click();
  await dialog(page).locator("button", { hasText: "Increment" }).click();
  await page.waitForTimeout(300);
  assert.match(await dialog(page).locator("[aria-current=step]").innerText(), /Increment/);
  const shown = await dialog(page).locator("canvas").evaluate((canvas) => canvas.toDataURL());
  await page.waitForTimeout(500);
  assert.equal(await dialog(page).locator("canvas").evaluate((canvas) => canvas.toDataURL()), shown);
});

for (const [width, height] of [[360, 640], [360, 780], [720, 450], [768, 1024], [860, 900], [861, 900], [1440, 900]]) {
  await check(`one fleck becomes the first sender, both ways, clear of text at ${width} × ${height}`, { viewport: { width, height } }, async (page) => {
    await page.waitForTimeout(8000); // the opening drift ends first
    const at = (y) =>
      page.evaluate(async (y) => {
        scrollTo({ top: y, behavior: "instant" });
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        const fleck = document.querySelector("#fleck-bridge");
        const box = fleck.getBoundingClientRect();
        // Compare with the drawn lines of text, not with their wide boxes.
        const hit = [...document.querySelectorAll("h1, .explain h2, .breath p, #opening-replay, .shallows-down")].some((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          return [...range.getClientRects()].some((r) => r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top);
        });
        const outside = box.bottom > innerHeight + 1 || box.top < -1;
        return { outside, x: box.x + box.width / 2, y: box.y + box.height / 2 + scrollY, shown: +getComputedStyle(fleck).opacity > 0, hit };
      }, y);
    const end = await page.evaluate(() => document.querySelectorAll("section")[1].offsetTop + (innerHeight < 700 ? 400 : 0)); // short screens land once the diagram is in view
    const down = [];
    for (let y = 0; y <= end; y += 12) down.push(await at(y));
    assert.ok(down[0].shown && !down.at(-1).shown);
    assert.ok(!down.some((p) => p.shown && p.hit), "the fleck crosses text");
    assert.ok(!down.some((p) => p.shown && p.outside), "the fleck leaves the screen");
    const path = down.filter((p) => p.shown);
    for (let i = 1; i < path.length; i++)
      assert.ok(Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y) < 45, "the fleck jumps");
    for (let y = Math.floor(end / 12) * 12, i = down.length - 1; y >= 0; y -= 12, i--) {
      const back = await at(y);
      assert.equal(back.shown, down[i].shown);
      if (back.shown) assert.ok(Math.hypot(back.x - down[i].x, back.y - down[i].y) < 1, `differs on the way back: ${JSON.stringify([y, down[i], back])}`);
    }
  });
}

await browser.close();
server.close();
console.log(failed ? `${failed} failed` : "All Shallows checks passed");
process.exit(failed ? 1 : 0);

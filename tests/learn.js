import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright";
import { serve } from "../server.js";

const server = serve(0);
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch();
const expected = [
  "1, 1",
  "1, 2",
  "1, 1, 2",
  "Jazz · 0 changes",
  "Jazz · revision 1",
  "Ada · Ben refused",
  "Denied · revision 1",
  "042-01 · 1 start",
  "News · old report rejected",
  "Jazz reported · News pending",
];
try {
  const errors = [];
  const path = base + "/run/alpha/beta";
  assert.equal((await fetch(path, { method: "POST" })).status, 403);
  const headers = { origin: base, "x-lesson": "1" };
  assert.equal(
    (await fetch(path + "/gamma", { method: "POST", headers })).status,
    400,
  );
  if (!process.env.LESSON_COUNTER)
    assert.equal((await fetch(path, { method: "POST", headers })).status, 503);
  for (const width of [360, 768, 1320]) {
    const p = await browser.newPage({
      viewport: { width, height: 820 },
      reducedMotion: width === 360 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => errors.push(e.message));
    const run = async () => {
      await p.locator("#run").focus();
      await p.keyboard.press("Enter");
      await p.waitForFunction(() =>
        /returned|Observed|unavailable/.test(
          document.querySelector("output").textContent,
        ),
      );
      return p.locator("output").textContent();
    };
    for (const [i, value] of expected.entries()) {
      const num = String(i + 1).padStart(2, "0");
      await p.goto(base + "/#level-" + num);
      await p.reload();
      await p.locator("#run").waitFor();
      assert.equal(await p.locator("#n").textContent(), num + " / 10");
      if (i < 3) await p.selectOption("#guess", "1");
      const text = await run();
      if (i < 3 && !process.env.LESSON_COUNTER)
        assert.match(text, /unavailable/);
      else
        assert.ok(
          text.endsWith((i < 3 ? "returned " : "Observed ") + value + "."),
          text,
        );
      const why = await p.locator("#why").textContent();
      if (i < 3 && process.env.LESSON_COUNTER)
        assert.match(
          why,
          [
            /^As you predicted.*starts at 0 for every request/,
            /^Not what you predicted.*Both requests reached alpha.*stored 1/,
            /^As you predicted.*beta has its own storage/,
          ][i],
        );
      else assert.equal(why, "");
      if (i < 3)
        assert.match(
          await p.locator("#snippet mark").textContent(),
          [/let count = 0/, /value = value \+ 1.*stored/, /idFromName\("beta"\)/][i],
        );
      if (i === 3)
        assert.match(await p.locator("#snippet code").textContent(), /saved: o\.saved/);
      if (i >= 3) {
        const code = await p.locator("#snippet code").textContent();
        assert.equal(code.split("{").length, code.split("}").length);
      }
      if (i === 9) {
        await p.click("#run");
        assert.match(await p.locator("output").innerText(),
          /News after reconnect.*Old report rejected.*Kitchen still stores Jazz.*Studio stores News/);
      }
      if (i === 2 && process.env.LESSON_COUNTER) {
        await p.selectOption("#route", "alpha");
        await p.selectOption("#guess", "2");
        assert.equal(await p.locator("#why").textContent(), "");
        assert.match(await run(), /returned 1, 2, 3\./);
        assert.match(await p.locator("#why").textContent(), /^As you predicted.*Both requests reached alpha/);
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.click("#again");
      assert.doesNotMatch(
        await p.locator("output").textContent(),
        /returned|Observed|unavailable/,
      );
      console.log(width, num, text);
    }
    await p.click("#back");
    await p.waitForURL("**/#level-09");
    await p.goBack();
    await p.waitForURL("**/#level-10");
    await p.goForward();
    await p.waitForURL("**/#level-09");
    await p.click("#next");
    await p.click("#next");
    await p.click('[href="#phone"]');
    await p.locator('[data-do="unplug"]').first().waitFor();
    await p.goBack();
    await p.locator('[href="#body"]').waitFor();
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}

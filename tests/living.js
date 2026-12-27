import { chromium } from "playwright";
import assert from "node:assert/strict";
import { once } from "node:events";
import { serve } from "../server.js";
import { replay, run } from "../src/engine.js";
import { cases } from "../src/atlas.js";
const server = serve(0);
await once(server, "listening");
const base =
  process.env.REMOTE || "http://127.0.0.1:" + server.address().port + "/";
const browser = await chromium.launch();
const errors = [];
try {
  for (const width of [360, 768, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: true,
      reducedMotion: width === 360 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const go = async (hash) => {
      await p.goto(base + "#" + hash);
      await p.locator("#act button").first().waitFor();
    };
    const act = async (id) => {
      const b = p.locator('[data-do="' + id + '"]').first();
      if (width === 360) await b.tap();
      else {
        await b.focus();
        await p.keyboard.press("Enter");
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        id,
      );
    };
    const say = async (re) =>
      assert.match(await p.locator("#app").innerText(), re);
    const state = () => p.evaluate(() => history.state);
    const check = async () => {
      const w = run((await state()).commands);
      assert.deepEqual(w, replay(w));
      return w.body;
    };
    await go("phone");
    await act("unplug");
    await say(/independent player/);
    await act("Keyboard");
    await act("unplug");
    await say(/Three notes/);
    await act("Only player");
    await act("unplug");
    await say(/Silence/);
    await act("restore");
    assert.equal((await check()).cutaway.loop, false);
    await p.reload();
    await say(/No held notes/);
    await act("start");
    await act("strip");
    await say(/asleep/);
    await act("body");
    for (const id of [
      "A",
      "screen",
      "knob",
      "turn",
      "play",
      "report",
      "remove",
      "turn",
      "try",
      "B",
      "late",
      "play",
      "report",
    ]) {
      await act(id);
      if (id === "remove") await say(/unknown/);
      if (id === "try") await say(/no audio/);
      if (id === "late") {
        await say(/retired/);
        assert.equal((await check()).cutaway.B, "silent");
      }
    }
    assert.equal((await check()).report.output, "Pines");
    await act("swap");
    for (const id of ["Synth", "Clock", "Departures", "Radio"]) {
      await act(id);
      assert.equal((await check()).cutaway.B, "silent");
      if (id === "Radio") await say(/Pines/);
      await act("turn");
    }
    assert.deepEqual((await check()).settings, {
      Radio: 3,
      Synth: 1,
      Clock: 1,
      Departures: 1,
    });
    await act("schedule");
    await act("stop");
    await act("deliver");
    await say(/predates/);
    await act("inspect");
    assert.match(await p.locator("pre").innerText(), /reject play/);
    await p.keyboard.press("Escape");
    await act("button");
    for (const id of ["down", "shutter", "up"]) await act(id);
    await say(/Wrong frame/);
    await act("fix");
    for (const id of ["down", "shutter", "up"]) await act(id);
    await say(/Refused/);
    assert.equal((await check()).frames, 0);
    await act("down");
    await act("up");
    await say(/current grant/);
    assert.equal((await check()).frames, 0);
    for (const id of ["authorise", "down", "up"]) await act(id);
    await say(/One fictional frame/);
    await act("owners");
    assert.doesNotMatch(await p.locator("#tx").innerText(), /Ben/);
    await act("Cleo and Dan");
    await say(/Ada and Ben saw/);
    await act("policy");
    await act("Ada and Ben");
    await say(/Cleo and Dan saw/);
    await p.goBack();
    await say(/One object per speaker/);
    await p.locator("#again").click();
    await say(/One object per room/);
    await go("atlas");
    assert.equal(cases.length, 12);
    for (let i = 0; i < 12; i++) {
      assert.equal(await p.locator("#hd").innerText(), cases[i][0]);
      if (![0, 5].includes(i)) {
        await act("reveal");
        assert.equal(await p.locator("#tx").innerText(), cases[i][5]);
      } else {
        await act("playCase");
        await p.goBack();
      }
      await act("nextCase");
    }
    await go("button");
    const circle = p.locator("circle.wrong");
    const rect = await circle.boundingBox();
    await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(1150);
    await p.mouse.up();
    await say(/Wrong frame/);
    await go("body");
    await act("A");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.context().setOffline(true);
    await p.reload();
    await act("screen");
    await say(/display reads/);
    await p.evaluate(() => (location.hash = "code"));
    await p
      .frameLocator("iframe")
      .getByText("Use KV within Durable Objects", { exact: true })
      .first()
      .waitFor({ state: "attached" });
    await p.locator("#return").click();
    await say(/display reads/);
    await act("knob");
    await p.context().setOffline(false);
    await p.close();
    console.log(base, width, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}

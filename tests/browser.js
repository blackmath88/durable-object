import { chromium } from "playwright";
import { once } from "node:events";
import assert from "node:assert/strict";
import { serve } from "../server.js";
import { lessons } from "../src/lessons.js";
const server = serve(0);
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/#";
const browser = await chromium.launch();
const errors = [];
try {
  for (const width of [1280, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    page.setDefaultTimeout(4000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const get = (selector) => page.locator(selector);
    const record = async () =>
      JSON.parse(await get("#inspect > details:last-child pre").textContent());
    const fits = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        page.url(),
      );
    const click = async (selector) => {
      await get(selector).click();
      await fits();
    };
    for (const l of lessons) {
      await page.goto(base + l.id);
      await get("#step0").waitFor();
      assert.equal(await get("h1").textContent(), l.question);
      await page.reload();
      await get("#step0").focus();
      await page.keyboard.press("Enter");
      assert.ok((await record()).events.length);
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "step0",
      );
      for (let i = 1; i < l.steps.length; i++) {
        await click("#step" + i);
        if (l.id === "boundary" && i === 3) {
          assert.equal((await record()).config.policy, "speaker");
          assert.match(await get("main").innerText(), /Seen by Cleo, Dan/);
          for (const policy of ["building", "person"]) {
            await get("#policy").selectOption(policy);
            await click("#step3");
            assert.equal((await record()).config.policy, policy);
          }
        }
        if (l.id === "place" && i === 2)
          assert.match(await get("main").innerText(), /7 remote paths/);
      }
      if (l.id === "boundary")
        assert.equal((await record()).config.policy, "room");
      for (let i = 0; i < l.extras.length; i++) await click("#extra" + i);
      const w = await record();
      for (const op of l.evidence)
        assert.ok(
          w.events.some((e) => e.operation === op),
          l.id + " " + op,
        );
      await click("#jump");
      await get("#entity").selectOption("S2");
      for (const mode of ["State", "Outstanding", "All events", "Request"]) {
        await get("#mode").selectOption(mode);
        assert.equal(await get("#entity").inputValue(), "S2");
        await fits();
      }
      await get("#request").selectOption("q1");
      await click("#inspect details:first-of-type summary");
      await click("#reset");
      assert.equal((await record()).events.length, 0);
      console.log(width, l.id, "OK");
    }
    await page.goto(base + "story");
    for (let i = 0; i < 7; i++) await click("#next");
    assert.equal((await record()).speakers.S2.reported.station, "Folk");
    await page.goto(base + "evidence");
    await get("#request").waitFor();
    assert.equal(await get("#request").inputValue(), "q9");
    await click('nav a[href="#radio"]:first-child');
    await click("#step0");
    await click("#carry");
    await get("h1").filter({ hasText: "falls asleep" }).waitFor();
    assert.equal((await record()).speakers.S1.reported.station, "Jazz");
    await page.reload();
    assert.equal((await record()).events.length, 0);
    await page.context().setOffline(true);
    await click("#step0");
    await click("#step1");
    await click("#step2");
    assert.equal((await record()).owners["Radio/room/Kitchen"].generation, 2);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Story, evidence, continuity, loaded offline interaction and console checks passed",
  );
} finally {
  await browser.close();
  server.close();
}

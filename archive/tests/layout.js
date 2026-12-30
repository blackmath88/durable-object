import { chromium } from "playwright";
import { serve } from "../server.js";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ colorScheme: "dark", hasTouch: true });
  const base = "http://127.0.0.1:" + server.address().port + "/";
  for (const width of [360, 699, 700, 701, 768, 1079, 1080, 1081, 1280]) {
    await p.setViewportSize({ width, height: 720 });
    await p.goto(base + "#swap");
    await p.locator("[data-knob] circle").first().tap();
    assert.match(await p.locator("#say").innerText(), /Delta/);
    await p.locator("#pause").click();
    await p.locator("[data-do=Departures]").click();
    await p.locator("[data-do=turn]").click();
    assert.match(await p.locator("#say").innerText(), /8:26 Hill/);
    await p.locator("#pause").click();
    await p.locator("#again").click();
    assert.match(await p.locator("#say").innerText(), /Pines/);
    await p.addStyleTag({ content: "body{font-size:24px}" });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.goto(base + "#phone");
    await p.locator("#act button").first().focus();
    await p.keyboard.press("Enter");
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.do),
      "Keyboard",
    );
    await p.keyboard.press("Enter");
    await p.keyboard.press("Enter");
    assert.match(await p.locator("#tx").innerText(), /Three notes/);
    await p.goBack();
    await p.goBack();
    assert.match(await p.locator("#tx").innerText(), /independent/);
    console.log(
      width,
      "dark, touch, enlarged body, keyboard and reversal passed",
    );
  }
} finally {
  await browser.close();
  server.close();
}

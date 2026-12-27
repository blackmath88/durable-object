import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { serve } from "../server.js";
import { once } from "node:events";
const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch();
const folder = "docs/review/" + process.argv[2];
mkdirSync(folder, { recursive: true });
try {
  for (const width of [360, 768, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: true,
    });
    const capture = async (name) => {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: folder + "/" + name + "-" + width + ".png" });
    };
    for (const [name, path] of Object.entries(
      process.argv[2] === "original"
        ? {
            claude: "design/north-star/index.html",
            mission: "story.html#mission",
            atlas: "design/atlas/index.html",
            code: "design/catalogue/index.html",
          }
        : { phone: "", body: "#swap", button: "#button", boundary: "#owners" },
    )) {
      await p.goto("http://127.0.0.1:" + server.address().port + "/" + path);
      await p.waitForTimeout(1000);
      await capture(name);
      if (name === "phone") {
        await p.locator("#act button").first().tap();
        await p.waitForTimeout(260);
        await capture("unplug");
        if (process.argv[2] === "pass3") {
          const click = (id) =>
            p
              .locator('[data-do="' + id + '"]')
              .first()
              .tap();
          for (const id of ["Only player", "unplug", "restore", "strip"])
            await click(id);
          await p.waitForTimeout(750);
          await capture("asleep");
          for (const id of [
            "body",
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
          ])
            await click(id);
          await capture("refusal");
        }
      }
      if (name === "boundary" && process.argv[2] === "pass3") {
        const click = (id) =>
          p
            .locator('[data-do="' + id + '"]')
            .first()
            .tap();
        await click("Ada and Ben");
        await p.waitForTimeout(480);
        await capture("room");
        await click("policy");
        await click("Cleo and Dan");
        await p.waitForTimeout(1400);
        await capture("speaker");
      }
      if (name === "body") {
        await p.locator('[data-do="turn"]').tap();
        await p.waitForTimeout(300);
        await capture("tune");
      }
    }
    await p.close();
  }
} finally {
  await browser.close();
  server.close();
}

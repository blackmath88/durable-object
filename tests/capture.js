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

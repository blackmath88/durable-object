import {
  mkdir,
  copyFile,
  writeFile,
  mkdtemp,
  readFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
const dir = await mkdtemp(join(tmpdir(), "durable-03-"));
const assets = [
  "index.html",
  "lab.html",
  "story.html",
  "style.css",
  "living.css",
  "prototype/index.html",
  ...["atlas", "north-star", "catalogue"].map(
    (x) => "design/" + x + "/index.html",
  ),
  ...[
    "app",
    "entry",
    "learn",
    "atlas",
    "body",
    "draw",
    "engine",
    "inspector",
    "lessons",
    "living",
    "scenarios",
    "world",
  ].map((x) => "src/" + x + ".js"),
];
const hash = createHash("sha256");
for (const file of assets) {
  await mkdir(dirname(join(dir, file)), { recursive: true });
  await copyFile(file, join(dir, file));
  hash.update(await readFile(file));
}
const sw = await readFile("sw.js", "utf8");
await writeFile(
  join(dir, "sw.js"),
  sw.replace("local-development", hash.update(sw).digest("hex").slice(0, 12)),
);
console.log(dir);

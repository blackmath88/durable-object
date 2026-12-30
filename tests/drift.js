// Are the code lines in the catalogue still what Cloudflare publishes? Needs the network, so it isn't part of npm test.
// node tests/drift.js
import { readFile } from "node:fs/promises";

const RAW = "https://raw.githubusercontent.com/cloudflare/cloudflare-docs/production/src/content/docs/durable-objects/";
const html = await readFile(new URL("../preview/shallows/src/catalogue.html", import.meta.url), "utf8");
const pages = new Map();
const page = (path) => {
  if (!pages.has(path)) pages.set(path, fetch(`${RAW}${path}.mdx`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${path}: ${r.status}`)))));
  return pages.get(path);
};
const flat = (s) => s.replace(/<[\w<>, {}:;]+>(?=\()/g, "").replace(/(\w): [A-Za-z][\w |]*(?=[,)])/g, "$1").replace(/\s+/g, "").replace(/,\)/g, ")").replace(/'/g, '"').replace(/;$/, "");
const base = { EX: "examples/", D: "", AR: "best-practices/architecture-examples" };

let id, path, checked = 0;
const gone = [];
const NAMES = /account:|cart:|conv:|run:|session:|shared:|stream:|entity:\{/; // name patterns, drawn as routing labels
for (const line of html.split("\n")) {
  const head = line.match(/^([a-z]+):\{g:.*?url:([A-Z]+)\+'([^']*)'/);
  if (head) {
    id = head[1];
    path = head[2] === "AR" ? base.AR : base[head[2]] + head[3].replace(/\/$/, "");
  }
  const beat = line.match(/^ \['(?:[^'\\]|\\.)*',(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"),async/);
  if (!beat || !id) continue;
  const code = (beat[1] ?? beat[2]).replace(/\\'/g, "'");
  const source = flat(await page(path));
  for (const part of code.split("\\n")) {
    if (part.startsWith("//") || NAMES.test(part)) continue;
    // "…" and names from the drawing stand for something else, so compare the fixed pieces around them.
    const pieces = part.split(/…|"A"|"B"|"world"|\{ \}/).map(flat).map((s) => s.replace(/^[,)}\s]+|[,(\s]+$/g, "")).filter((s) => s.length > 5);
    checked++;
    const missing = pieces.filter((s) => !source.includes(s));
    if (missing.length) gone.push({ id, part, missing });
  }
}
for (const g of gone) console.log(`${g.id}: ${g.part}\n    not found: ${g.missing.join("  |  ")}`);
console.log(`${checked} code lines checked, ${gone.length} no longer found at Cloudflare`);
process.exit(gone.length ? 1 : 0);

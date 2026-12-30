// Run with: node preview/study07/build.mjs
// Builds Study 06, copies it into preview/study07/dist/, patches integration points
// (failing loudly if any patch point changed), and writes both standalone offline HTML files:
//   dist/Durable-Objects-07-Gallery.html
//   dist/Durable-Objects-07-Counter.html

import { cp, readFile, writeFile, rm, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));

// 1. Build Study 06 cleanly without modifying its source
execFileSync(process.execPath, ["../shallows/build.mjs"], { stdio: "inherit" });

await rm("dist", { recursive: true, force: true });
await cp("../shallows/dist", "dist", { recursive: true });

// 2. Copy Study 07 source files into dist/
for (const file of ["ideas.js", "events.js", "state.js", "sound.js", "draw.js", "gallery.js", "study.css", "apps"]) {
  await cp(file, path.join("dist", file), { recursive: true });
}

// 3. Patch Study 06 copy in dist/, failing loudly if any anchor changed
async function patch(file, anchor, replacement) {
  const fullPath = path.join("dist", file);
  const src = await readFile(fullPath, "utf8");
  const parts = src.split(anchor);
  if (parts.length !== 2) {
    throw new Error(`Study 06 integration mismatch in ${file}: expected 1 occurrence of ${JSON.stringify(anchor)}, found ${parts.length - 1}`);
  }
  await writeFile(fullPath, src.replace(anchor, () => replacement), "utf8");
}

await patch(
  "index.html",
  "</head>",
  '  <link rel="stylesheet" href="./study.css">\n</head>',
);

await patch(
  "app.js",
  "const router = initRouter",
  'import { installGallery } from "./gallery.js";\ninstallGallery({ catalogue });\nconst router = initRouter',
);

// Patch router.js: single owner of hash, Back, Escape, focus loop, scroll lock, and app routes
await patch(
  "router.js",
  "      if (inDoor) doors.show(id);",
  '      window.dispatchEvent(new CustomEvent("study-view", { detail: { id, door, inDoor } }));\n      if (inDoor) doors.show(id);',
);

await patch(
  "router.js",
  "    } else if (shown) {\n      unlockScroll(catalogue.closeExample(), origin);\n    }",
  '    } else if (shown) {\n      window.dispatchEvent(new CustomEvent("study-view", { detail: { id: null, door: null, inDoor: false } }));\n      unlockScroll(catalogue.closeExample(), origin);\n    }',
);

await patch(
  "router.js",
  "  function openDoor(id) {\n    history.pushState({ ...history.state, door: true }, \"\", `#${id}/${doors.slugOf(id)}`);\n    syncFromHash();\n  }",
  `  function openDoor(id) {
    history.pushState({ ...history.state, door: true }, "", \`#\${id}/\${doors.slugOf(id)}\`);
    syncFromHash();
  }

  function openApp(id, slug) {
    if (!catalogue.hasExample(id)) return;
    // One history entry for all applications. After a deep link it is the reader's own entry.
    if (window.__studyGallery?.getOpenApp()) {
      history.replaceState(history.state, "", \`#\${id}/\${slug}\`);
    } else {
      history.pushState({ ...history.state, app: true }, "", \`#\${id}/\${slug}\`);
    }
    syncFromHash();
  }

  function closeApp() {
    const openId = catalogue.getOpen();
    if (!openId) return;
    if (history.state?.app) {
      history.back();
    } else {
      history.replaceState({ ...history.state, app: null }, "", "#" + openId);
      syncFromHash();
    }
  }`,
);

await patch(
  "router.js",
  "    if (doors.getShown()) {\n      if (history.state?.door) history.back();\n      else {\n        history.replaceState(history.state, \"\", \"#\" + doors.getShown());\n        syncFromHash();\n      }\n      return;\n    }",
  `    if (doors.getShown()) {
      if (history.state?.door) history.back();
      else {
        history.replaceState(history.state, "", "#" + doors.getShown());
        syncFromHash();
      }
      return;
    }
    if (window.__studyGallery?.getOpenApp()) {
      closeApp();
      return;
    }`,
);

await patch(
  "router.js",
  '    } else if (e.key === "ArrowRight" && !doors.getShown()) {',
  '    } else if (e.key === "ArrowRight" && !doors.getShown() && !window.__studyGallery?.getOpenApp()) {',
);

// "Next example" from an open application first steps back to the example's own entry,
// so Back still leads to the gallery.
await patch(
  "router.js",
  "    if (catalogue.getOpen()) history.replaceState(history.state, \"\", \"#\" + id);",
  `    if (next) { next = id; return; }
    if (history.state?.app) { next = id; history.back(); return; }
    if (catalogue.getOpen()) history.replaceState(history.state, "", "#" + id);`,
);

await patch(
  "router.js",
  "  function syncFromHash() {\n",
  `  let next = null;
  function syncFromHash() {
    if (next) {
      history.replaceState(history.state, "", "#" + next);
      next = null;
    }
`,
);

await patch(
  "router.js",
  "  const api = { open, close, navigate: open, syncFromHash };",
  "  const api = { open, close, navigate: open, syncFromHash, openApp, closeApp };",
);

// Patch catalogue.js:
// 1. Remove auto-scroll in mark(P) so playing drawing NEVER scrolls #cat-side or moves focus.
//    Notify gallery of active step so active step code stays synced.
await patch(
  "catalogue.js",
  `    const q = B[P.i].getBoundingClientRect();
    const r = $('cat-side').getBoundingClientRect();
    if (q.bottom > r.bottom - 6 || q.top < r.top) {
      $('cat-side').scrollBy({
        top: q.bottom > r.bottom ? q.bottom - r.bottom + 16 : q.top - r.top - 16,
        behavior: calm ? 'auto' : 'smooth'
      });
    }`,
  `    window.dispatchEvent(new CustomEvent("study-step", { detail: { step: P.i, play: P.play } }));`,
);

// 2. The drawing stands still while an application is open
await patch(
  "catalogue.js",
  "    s.tick(dt);\n    s.draw();",
  '    if (s !== big || !document.getElementById("cat-view").classList.contains("app-open")) s.tick(dt);\n    s.draw();',
);

// 3. Only the steps and the play button drive the drawing. (A gallery row is replaced while its own
//    click is still travelling up, so asking where the button sits would come too late.)
await patch(
  "catalogue.js",
  "if (!t || !open || t.dataset.door) return;",
  'if (!t || !open || t.dataset.door || (t.dataset.b === undefined && t.id !== "cat-pp")) return;',
);

await patch(
  "catalogue.js",
  "  getBigStage: () => big,",
  "  getBigStage: () => big,\n  showStep: (id, i, go) => { if (calm) settle(big, id, i); else big.play(id, i, go); ensureRaf(); },",
);

// 4. Build standalone offline HTML bundles (no external requests, no import(), no fetch, works from disk)
function resolveModuleId(fromId, spec) {
  const dir = path.posix.dirname(fromId);
  const joined = path.posix.normalize(path.posix.join(dir, spec));
  return joined.startsWith("./") || joined.startsWith("../") ? joined : "./" + joined;
}

function transformEsModule(moduleId, rawCode) {
  let code = rawCode;

  // Replace dynamic import in doors.js with synchronous inlined module lookup
  if (moduleId === "./doors.js") {
    const dyn = "({ mount } = await import(`./figures/${DOORS[id].slug}.js`));";
    if (!code.includes(dyn)) {
      throw new Error("Offline bundler: expected dynamic import in doors.js not found");
    }
    code = code.replace(dyn, '({ mount } = __require("./figures/" + DOORS[id].slug + ".js"));');
  }

  // Rewrite static imports:
  //   import foo from "./x.js";
  //   import { a, b as c } from "./x.js";
  code = code.replace(
    /^import\s+([\s\S]*?)\s+from\s+["']([^"']+)["'];?/gm,
    (_match, clause, spec) => {
      const target = resolveModuleId(moduleId, spec);
      const trimmed = clause.trim();
      if (trimmed.startsWith("{")) {
        const inner = trimmed.slice(1, -1).replace(/\s+as\s+/g, ": ");
        return `const { ${inner} } = __require(${JSON.stringify(target)});`;
      }
      return `const ${trimmed} = __require(${JSON.stringify(target)}).default;`;
    },
  );

  // Rewrite exports:
  //   export default ...
  //   export async function foo(...) / export function foo(...)
  //   export const foo = ... / export let foo = ...
  //   export { a, b }
  const exportedNames = [];

  code = code.replace(/^export\s+default\s+/gm, "exports.default = ");

  code = code.replace(/^export\s+(async\s+)?function\s+([A-Za-z0-9_$]+)/gm, (_m, asyncKw, name) => {
    exportedNames.push(name);
    return `${asyncKw || ""}function ${name}`;
  });

  code = code.replace(/^export\s+(const|let|var)\s+([A-Za-z0-9_$]+)/gm, (_m, kw, name) => {
    exportedNames.push(name);
    return `${kw} ${name}`;
  });

  code = code.replace(/^export\s*\{([^}]+)\};?/gm, (_m, list) => {
    const assigns = list
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item) => {
        const [local, alias] = item.split(/\s+as\s+/).map((x) => x.trim());
        return `exports.${alias || local} = ${local};`;
      });
    return assigns.join("\n");
  });

  const tail = exportedNames.map((n) => `exports.${n} = ${n};`).join("\n");
  return `__define(${JSON.stringify(moduleId)}, function(exports, __require) {\n${code}\n${tail}\n});`;
}

// Every module the page can reach. The recorded experiments are loaded by name, so they are listed.
const OFFLINE_MODULES = ["./figures/machine.js", "./figures/database.js", "./figures/waiting.js", "./app.js"];
for (const id of OFFLINE_MODULES) {
  const code = await readFile(path.join("dist", id), "utf8");
  for (const [, spec] of code.matchAll(/^import\s+[\s\S]*?\s+from\s+["']([^"']+)["']/gm)) {
    const target = resolveModuleId(id, spec);
    if (!OFFLINE_MODULES.includes(target)) OFFLINE_MODULES.push(target);
  }
}

async function buildOfflineBundle({ openCounter = false } = {}) {
  const indexHtml = await readFile("dist/index.html", "utf8");
  const stylesCss = await readFile("dist/styles.css", "utf8");
  const catalogueCss = await readFile("dist/catalogue.css", "utf8");
  const studyCss = await readFile("dist/study.css", "utf8");
  const catalogueJs = await readFile("dist/catalogue.js", "utf8");

  const definedModules = [];
  for (const modId of OFFLINE_MODULES) {
    const rel = modId.replace(/^\.\//, "");
    const raw = await readFile(path.join("dist", rel), "utf8");
    definedModules.push(transformEsModule(modId, raw));
  }

  const bootstrap = openCounter
    ? 'if (!location.hash) { try { history.replaceState(null, "", "#counter"); } catch { location.hash = "#counter"; } }\n'
    : "";

  const appBundleJs = `(function() {\n"use strict";\n${bootstrap}const __defs = Object.create(null);\nconst __cache = Object.create(null);\nfunction __define(id, fn) { __defs[id] = fn; }\nfunction __require(id) {\n  if (__cache[id]) return __cache[id];\n  if (!__defs[id]) throw new Error("Missing inlined module: " + id);\n  const exports = {};\n  __cache[id] = exports;\n  __defs[id](exports, __require);\n  return exports;\n}\n${definedModules.join("\n")}\n__require("./app.js");\n})();`;

  // Fail loudly at build time if either script fails to parse
  new vm.Script(catalogueJs, { filename: "catalogue.js" });
  new vm.Script(appBundleJs, { filename: "app-bundle.js" });

  // Safe </script> escaping inside inline script tags
  const safeScript = (s) => s.replace(/<\/script/gi, "<\\/script");

  let html = indexHtml;
  html = html.replace(
    '  <link rel="stylesheet" href="./styles.css">\n  <link rel="stylesheet" href="./catalogue.css">\n  <link rel="stylesheet" href="./study.css">',
    `<style>\n${stylesCss}\n</style>\n<style>\n${catalogueCss}\n</style>\n<style>\n${studyCss}\n</style>`,
  );
  html = html.replace(
    '  <script src="./catalogue.js"></script>\n  <script type="module" src="./app.js"></script>',
    `<script>\n${safeScript(catalogueJs)}\n</script>\n<script>\n${safeScript(appBundleJs)}\n</script>`,
  );

  return html;
}

const galleryHtml = await buildOfflineBundle({ openCounter: false });
const counterHtml = await buildOfflineBundle({ openCounter: true });

await writeFile("dist/Durable-Objects-07-Gallery.html", galleryHtml, "utf8");
await writeFile("dist/Durable-Objects-07-Counter.html", counterHtml, "utf8");

console.log(
  `Built preview/study07/dist/ + offline bundles (${Math.round(galleryHtml.length / 1024)} KB each).`,
);

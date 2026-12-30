#!/usr/bin/env node
// Builds preview/shallows/dist/ as a self-contained static folder.
// Derives the catalogue section from src/catalogue.html, a corrected copy of
// design/catalogue/index.html, and fails loudly if that file no longer matches what this build expects.

import { cp, readFile, writeFile, mkdir, copyFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { stills, SUMMARY } from "./src/opening.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const srcDir = path.join(__dirname, "src");
const catalogueSourcePath = path.join(srcDir, "catalogue.html");
const distDir = path.join(__dirname, "dist");

const EXPECTED_IDS = [
  "counter",
  "memory",
  "meta",
  "kv",
  "stream",
  "alarm",
  "ttl",
  "ws",
  "hib",
  "test",
  "seat",
  "control",
  "out",
  "in",
  "session",
  "user",
  "load",
  "timers",
  "tenants",
];

function fail(message) {
  throw new Error(`build.mjs: upstream catalogue mismatch — ${message}`);
}

function assertIncludes(haystack, needle, label) {
  if (!haystack.includes(needle)) {
    fail(`missing expected ${label}: ${JSON.stringify(needle)}`);
  }
}

function scopeCatalogueCss(rawCss) {
  // Remove global body/html overrides that assume the catalogue is the whole page
  let css = rawCss.replace(
    /html,body\{height:auto\}body\{overflow:auto;overflow-x:clip\}/,
    "",
  );
  if (css === rawCss) {
    fail("could not strip global html,body override from catalogue CSS");
  }

  // Rename short IDs to scoped IDs (CSS identifier boundary prevents prefix collisions like #cat-wrap)
  const idMap = [
    [/#wrap(?![a-z0-9-])/g, "#cat-wrap"],
    [/#cat(?![a-z0-9-])/g, "#cat-grid"],
    [/#view(?![a-z0-9-])/g, "#cat-view"],
    [/#top(?![a-z0-9-])/g, "#cat-top"],
    [/#stage(?![a-z0-9-])/g, "#cat-stage"],
    [/#cv(?![a-z0-9-])/g, "#cat-cv"],
    [/#side(?![a-z0-9-])/g, "#cat-side"],
    [/#beats(?![a-z0-9-])/g, "#cat-beats"],
    [/#note(?![a-z0-9-])/g, "#cat-note"],
  ];
  for (const [from, to] of idMap) {
    css = css.replace(from, to);
  }

  // Scope bare h1 and class selectors so they cannot leak into Sections 1 & 2
  css = css
    .replace(/(^|\}|\n)h1\{/gm, "$1#catalogue #cat-wrap h2#catalogue-heading{")
    .replace(/(^|\}|\n)\.lead\{/gm, "$1#catalogue .lead{")
    .replace(/(^|\}|\n)\.sec\{/gm, "$1#catalogue .sec{")
    .replace(/(^|\}|\n)\.sec h2\{/gm, "$1#catalogue .sec h2{")
    .replace(/(^|\}|\n)\.sec p\{/gm, "$1#catalogue .sec p{")
    .replace(/(^|\}|\n)\.grid\{/gm, "$1#catalogue .grid{")
    .replace(/(^|\}|\n)\.card\{/gm, "$1#catalogue .card{")
    .replace(/(^|\}|\n)\.card canvas\{/gm, "$1#catalogue .card canvas{")
    .replace(/(^|\}|\n)\.card:hover canvas\{/gm, "$1#catalogue .card:hover canvas{")
    .replace(/(^|\}|\n)\.card b\{/gm, "$1#catalogue .card b{")
    .replace(/(^|\}|\n)\.card span\{/gm, "$1#catalogue .card span{")
    .replace(/(^|\}|\n)\.small\{/gm, "$1#catalogue .small{")
    .replace(/(^|\}|\n)\.btn\{/gm, "$1#cat-view .btn{")
    .replace(/(^|\}|\n)\.btn:active\{/gm, "$1#cat-view .btn:active{")
    .replace(/(^|\}|\n)\.p\{/gm, "$1#cat-view .p{")
    .replace(/(^|\}|\n)\.row\{/gm, "$1#cat-view .row{");

  // Match vertical rhythm with Section 2
  css = css.replace(
    "padding:28px clamp(16px,3vw,36px) 60px",
    "padding:clamp(56px,7vw,84px) clamp(16px,3vw,36px) 60px",
  );

  // Ensure dialog z-index sits cleanly above page content
  css = css.replace("z-index:2}", "z-index:100}");

  return `/* Derived from src/catalogue.html — scoped for The Shallows */\n${css.trim()}\n`;
}

function deriveCatalogueHtml(sourceHtml) {
  const wrapStart = sourceHtml.indexOf('<div id="wrap">');
  const viewStart = sourceHtml.indexOf('<div id="view" role="dialog" aria-label="Example">');
  const scriptStart = sourceHtml.indexOf("<script>", viewStart);
  if (wrapStart < 0 || viewStart < 0 || scriptStart < 0) {
    fail("could not locate #wrap, #view, or <script> boundaries");
  }

  let wrapHtml = sourceHtml.slice(wrapStart, viewStart).trim();
  let viewHtml = sourceHtml.slice(viewStart, scriptStart).trim();

  assertIncludes(wrapHtml, "<h1>The Durable Objects catalogue, drawn</h1>", "catalogue heading");
  assertIncludes(wrapHtml, '<div id="cat"></div>', "catalogue grid container");
  assertIncludes(viewHtml, 'id="back"', "modal back button");
  assertIncludes(viewHtml, 'id="next"', "modal next button");
  assertIncludes(viewHtml, 'id="cv"', "modal canvas");
  assertIncludes(viewHtml, 'id="side"', "modal sidebar");

  wrapHtml = wrapHtml
    .replace('<div id="wrap">', '<div id="cat-wrap">')
    .replace(
      "<h1>The Durable Objects catalogue, drawn</h1>",
      '<h2 id="catalogue-heading">The Durable Objects catalogue, drawn</h2>',
    )
    .replace('<div id="cat"></div>', '<div id="cat-grid"></div>')
    .replace(
      "An unofficial companion to ",
      "The examples come from Cloudflare; the illustrations are independent. An unofficial companion to ",
    );

  // Use <div id="cat-stage"> instead of nested <main> so landmark structure stays clean
  viewHtml = viewHtml
    .replace('id="view" role="dialog" aria-label="Example"', 'id="cat-view" role="dialog" aria-modal="true" aria-labelledby="cat-example-heading"')
    .replace('id="top"', 'id="cat-top"')
    .replace('id="back"', 'id="cat-back"')
    .replace('id="next"', 'id="cat-next"')
    .replace('<main id="stage">', '<div id="cat-stage">')
    .replace("</main>", "</div>")
    .replace('id="cv"', 'id="cat-cv"')
    .replace('id="side"', 'id="cat-side"');

  return { wrapHtml, viewHtml };
}

function deriveCatalogueJs(rawScript) {
  assertIncludes(rawScript, "const GR={", "GR groups map");
  assertIncludes(rawScript, "const SC={", "SC examples map");
  assertIncludes(rawScript, "function Stage(", "Stage engine");
  assertIncludes(rawScript, "function route(){", "route function");
  assertIncludes(rawScript, "addEventListener('hashchange',route);route()", "hashchange binding");

  // Verify all 19 expected example keys exist and counter is first
  const scStart = rawScript.indexOf("const SC={");
  const scEnd = rawScript.indexOf("/* ---------- shared look ---------- */");
  if (scStart < 0 || scEnd < 0) {
    fail("could not isolate SC block");
  }
  const scBlock = rawScript.slice(scStart, scEnd);
  const foundKeys = [...scBlock.matchAll(/^\s*([a-z]+):\{g:'/gm)].map((m) => m[1]);
  if (foundKeys.length !== EXPECTED_IDS.length) {
    fail(`expected ${EXPECTED_IDS.length} examples in SC, found ${foundKeys.length}`);
  }
  if (foundKeys[0] !== "counter") {
    fail(`expected first example to be "counter", found "${foundKeys[0]}"`);
  }
  for (const id of EXPECTED_IDS) {
    if (!foundKeys.includes(id)) {
      fail(`missing expected example "${id}" in SC`);
    }
  }

  // Split right before the gallery/router tail so we keep SC, GR, theme, and Stage intact
  const galleryMarker = "/* ---------- gallery ---------- */";
  const galleryIdx = rawScript.indexOf(galleryMarker);
  if (galleryIdx < 0) {
    fail("missing gallery marker comment");
  }

  let enginePart = rawScript.slice(0, galleryIdx);

  // Make `calm` dynamic so runtime reduced-motion changes take effect cleanly
  const calmDecl = "const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,";
  if (!enginePart.includes(calmDecl)) {
    fail("missing expected calm declaration");
  }
  enginePart = enginePart.replace(
    calmDecl,
    "const $=i=>document.getElementById(i);let calm=matchMedia('(prefers-reduced-motion:reduce)').matches;const ",
  );

  // Ensure put() initializes n.f so awake circles always have crisp white text before first tick
  enginePart = enginePart.replace(
    "if(calm)Object.assign(n,{x:g.x,y:g.y,r:g.r,a:1})",
    "if(calm)Object.assign(n,{x:g.x,y:g.y,r:g.r,a:1,f:(g.st||'awake')==='awake'?1:0})",
  );

  // Remove the leading `{` from the block wrapper — we will wrap in an IIFE
  enginePart = enginePart.replace(/^\s*\{/, "");

  const scopedIntegration = `
/* ---------- scoped gallery & single-router integration ---------- */
const ids = Object.keys(SC);
const cards = new Map();
const seen = new Set();
let open = null;
let paused = calm;

$('cat-grid').innerHTML = Object.entries(GR).map(([g, [t, p]]) =>
  \`<div class="sec"><h3>\${t}</h3><p>\${p}</p></div><div class="grid">\${
    ids.filter(i => SC[i].g === g).map(i =>
      \`<button type="button" class="card" data-id="\${i}"><canvas aria-hidden="true"></canvas><b>\${SC[i].h}</b><span>\${SC[i].s}</span></button>\`
    ).join('')
  }</div>\`
).join('');

// Still pictures: run the last step to its end at once, without showing movement.
async function settle(s, id, i = SC[id].beats.length - 1) {
  s.play(id, i, false);
  const run = s.P;
  while (s.P === run && s.seeking) await null;
  for (let k = 0; k < 400 && s.P === run && run.end === undefined; k++) {
    s.tick(50);
    for (let j = 0; j < 8; j++) await null;
  }
  if (s.P === run) {
    // Let final link fades and other easing settle as well.
    for (let k = 0; k < 32; k++) s.tick(50);
    s.draw();
  }
}

const io = new IntersectionObserver(es => es.forEach(e => {
  const id = e.target.dataset.id;
  if (e.isIntersecting) {
    if (!cards.has(id)) {
      const s = Stage(e.target.firstElementChild, { loop: true });
      cards.set(id, s);
      if (calm) settle(s, id);
      else s.play(id, 0);
    }
    seen.add(id);
    ensureRaf();
  } else {
    seen.delete(id);
  }
}), { rootMargin: '60px' });

document.querySelectorAll('#cat-grid .card').forEach(e => {
  io.observe(e);
  e.onclick = () => {
    if (window.__shallowsRouter) window.__shallowsRouter.open(e.dataset.id);
  };
});

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const big = Stage($('cat-cv'), {
  mark(P) {
    const B = [...document.querySelectorAll('#cat-beats button')];
    if (!B.length) return;
    B.forEach((e, k) => {
      e.className = k < P.i ? 'done' : '';
      k === P.i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current');
    });
    const pp = $('cat-pp');
    if (pp) pp.textContent = P.play ? 'Pause after this' : P.i >= B.length - 1 ? 'Play again' : 'Continue';
    const q = B[P.i].getBoundingClientRect();
    const r = $('cat-side').getBoundingClientRect();
    if (q.bottom > r.bottom - 6 || q.top < r.top) {
      $('cat-side').scrollBy({
        top: q.bottom > r.bottom ? q.bottom - r.bottom + 16 : q.top - r.top - 16,
        behavior: calm ? 'auto' : 'smooth'
      });
    }
  }
});

function openExample(id) {
  if (!SC[id]) return false;
  open = id;
  const s = SC[id];
  const nx = ids[(ids.indexOf(id) + 1) % ids.length];
  $('cat-view').className = 'on';
  $('cat-side').innerHTML =
    \`<h2 id="cat-example-heading" tabindex="-1">\${s.h}</h2>\` +
    \`<p style="color:var(--mid);margin-top:8px">\${s.s}</p>\` +
    \`<div id="cat-beats">\${s.beats.map((b, i) =>
      \`<button type="button" data-b="\${i}">\${b[0]}<code>\${esc(b[1]).replace(/\\n/g, '<br>')}</code></button>\`
    ).join('')}</div>\` +
    \`<div class="row"><button type="button" class="btn p" id="cat-pp">Play again</button><a class="btn" href="\${s.url}" target="_blank" rel="noopener">Read the original</a></div>\` +
    (s.note ? \`<div id="cat-note">\${s.note}</div>\` : '');
  $('cat-side').scrollTop = 0;
  $('cat-view').setAttribute('aria-labelledby', 'cat-example-heading');
  $('cat-next').textContent = 'Next example';
  $('cat-next').onclick = () => {
    if (window.__shallowsRouter) window.__shallowsRouter.navigate(nx);
  };
  $('cat-cv').setAttribute('aria-label', s.h + '. ' + s.beats.map(b => b[0]).join(' '));
  $('cat-side').firstElementChild.focus({ preventScroll: true });
  big.stop();
  if (calm) settle(big, id);
  else big.play(id, 0);
  ensureRaf();
  return true;
}

function closeExample() {
  if (!open) return null;
  const prevId = open;
  open = null;
  $('cat-view').className = '';
  big.stop();
  ensureRaf();
  return document.querySelector(\`#cat-grid [data-id="\${prevId}"]\`);
}

function nextExample() {
  if (!open) return null;
  return ids[(ids.indexOf(open) + 1) % ids.length];
}

$('cat-side').onclick = e => {
  const t = e.target.closest('button');
  if (!t || !open || t.dataset.door) return;
  if (t.dataset.b !== undefined) {
    if (calm) settle(big, open, +t.dataset.b);
    else big.play(open, +t.dataset.b);
    ensureRaf();
  } else if (big.P.play) {
    big.pause();
    t.textContent = 'Continue';
  } else {
    const i = big.P.i >= SC[open].beats.length - 1 ? 0 : big.P.i + 1;
    if (calm) settle(big, open, i);
    else big.play(open, i);
    ensureRaf();
  }
};

$('cat-back').onclick = () => {
  if (window.__shallowsRouter) window.__shallowsRouter.close();
};

const live = () => open ? [big] : [...seen].map(i => cards.get(i)).filter(Boolean);

// Pause belongs to the page. Someone who opens an example has asked to see it.
const still = () => document.hidden || calm || (paused && !open);
let rafId = 0;
let last = performance.now();

function frameLoop(t) {
  rafId = 0;
  if (still()) return;
  const stages = live();
  if (!stages.length) return;
  const dt = Math.min(50, Math.max(0, t - last));
  last = t;
  for (const s of stages) {
    s.tick(dt);
    s.draw();
  }
  rafId = requestAnimationFrame(frameLoop);
}

function ensureRaf() {
  if (still()) {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    return;
  }
  if (!rafId && live().length) {
    last = performance.now();
    rafId = requestAnimationFrame(frameLoop);
  }
}

document.addEventListener('visibilitychange', ensureRaf);

function setPaused(p) {
  paused = Boolean(p);
  ensureRaf();
}

function setReducedMotion(reduce) {
  calm = Boolean(reduce);
  if (calm) {
    for (const [id, s] of cards) settle(s, id);
    if (open) settle(big, open);
  } else {
    for (const [id, s] of cards) s.play(id, 0);
    if (open) big.play(open, 0);
  }
  paused = calm;
  ensureRaf();
}

window.__shallowsCatalogue = {
  hasExample: id => Boolean(SC[id]),
  getIds: () => [...ids],
  getOpen: () => open,
  openExample,
  closeExample,
  nextExample,
  setPaused,
  setReducedMotion,
  getBigStage: () => big,
};
`;

  // Also ensure .sec h3 matches the original .sec h2 styling
  return `/* Derived from src/catalogue.html */\n(() => {\n${enginePart}\n${scopedIntegration}\n})();\n`;
}

function catalogueFallback(rawScript) {
  const start = rawScript.indexOf("const D=");
  const end = rawScript.indexOf("/* ---------- shared look ---------- */");
  if (start < 0 || end < start) fail("could not isolate catalogue data");
  // Read only the catalogue declarations, never run the browser integration at build time.
  const { GR, SC } = runInNewContext(rawScript.slice(start, end) + "\n;({ GR, SC })", {}, { timeout: 1000 });
  const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
  return Object.entries(GR).map(([group, [title]]) =>
    `<h3>${esc(title)}</h3><ul>${EXPECTED_IDS.filter((id) => SC[id].g === group).map((id) => {
      const { h, s, url } = SC[id];
      return `<li><a href="${esc(url)}">${esc(h)}</a>: ${esc(s)}</li>`;
    }).join("")}</ul>`,
  ).join("");
}

async function build() {
  const sourceHtml = await readFile(catalogueSourcePath, "utf8");

  // Extract the two <style> blocks
  const styleMatches = [...sourceHtml.matchAll(/<style>([\s\S]*?)<\/style>/g)];
  if (styleMatches.length !== 2) {
    fail(`expected 2 <style> blocks, found ${styleMatches.length}`);
  }
  let catalogueCss = scopeCatalogueCss(styleMatches[1][1]);
  // Group headings become h3 inside section 3 (h2 is the section heading)
  catalogueCss = catalogueCss.replaceAll(".sec h2{", ".sec h3{");

  const { wrapHtml, viewHtml } = deriveCatalogueHtml(sourceHtml);

  const scriptMatch = sourceHtml.match(/<script>([\s\S]*?)<\/script>/);
  if (!scriptMatch) {
    fail("missing <script> block");
  }
  const catalogueJs = deriveCatalogueJs(scriptMatch[1]);

  // Assemble dist/
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  const template = await readFile(path.join(srcDir, "template.html"), "utf8");
  // The finished opening is part of the page, so it stands without JavaScript.
  const opening = stills().reduce((html, svg, i) => html.replace(`<!-- {{STILL_${i}}} -->`, svg), template);
  const finalHtml = opening
    .replace("<!-- {{SUMMARY}} -->", SUMMARY)
    .replace("<!-- {{CATALOGUE_HTML}} -->", () => wrapHtml.replace(
      '<div id="cat-grid"></div>',
      `<div id="cat-grid"><noscript>${catalogueFallback(scriptMatch[1])}</noscript></div>`,
    ))
    .replace("<!-- {{CATALOGUE_DIALOG}} -->", viewHtml);

  await writeFile(path.join(distDir, "index.html"), finalHtml, "utf8");
  await writeFile(path.join(distDir, "catalogue.css"), catalogueCss, "utf8");
  await writeFile(path.join(distDir, "catalogue.js"), catalogueJs, "utf8");

  const staticFiles = [
    "styles.css",
    "app.js",
    "cover.js",
    "opening.js",
    "transition.js",
    "doors.js",
    "router.js",
  ];
  for (const file of staticFiles) {
    await copyFile(path.join(srcDir, file), path.join(distDir, file));
  }

  await cp(path.join(srcDir, "figures"), path.join(distDir, "figures"), { recursive: true });

  console.log(`Built preview/shallows/dist/ with ${EXPECTED_IDS.length} derived catalogue examples.`);
}

build().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

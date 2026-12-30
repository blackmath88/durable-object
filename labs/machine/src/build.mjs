#!/usr/bin/env node
// Reproducible builder for machine.js (zero-dependency ES module) and machine.html (self-contained).
import fs from 'node:fs';
import path from 'node:path';
import { renderStoryboardHtml } from './player.js';

const SRC_DIR = import.meta.dirname;
const ROOT = path.join(SRC_DIR, '..');
const TRACES_DIR = path.join(ROOT, '../workerd-cluster/traces');
const PAGE_DIR = path.join(ROOT, '../../preview/shallows/src/figures');

export function readTraces() {
  const crashRaw = fs.readFileSync(path.join(TRACES_DIR, 'crash.replay.json'), 'utf8');
  const handoverRaw = fs.readFileSync(path.join(TRACES_DIR, 'handover.replay.json'), 'utf8');
  return {
    crashRaw,
    handoverRaw,
    crash: JSON.parse(crashRaw),
    handover: JSON.parse(handoverRaw),
  };
}

function stripImportsExports(code) {
  return code
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+/gm, '');
}

export function buildModule() {
  const { crash, handover } = readTraces();
  const cssText = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8');
  const stateCode = stripImportsExports(fs.readFileSync(path.join(SRC_DIR, 'state.js'), 'utf8'));
  const renderCode = stripImportsExports(fs.readFileSync(path.join(SRC_DIR, 'render.js'), 'utf8'));
  const playerCode = stripImportsExports(fs.readFileSync(path.join(SRC_DIR, 'player.js'), 'utf8'));

  return `// The disappearing machine — self-contained ES module without dependencies.
// Usage: import { mount } from './machine.js';
// const ctrl = mount(host, { reducedMotion, onStatus });
// ctrl -> { play(), pause(), showFinal(), destroy(), getState() }

const RECORDINGS = {
  crash: ${JSON.stringify(crash)},
  handover: ${JSON.stringify(handover)}
};

const CSS_TEXT = ${JSON.stringify(cssText)};

${stateCode}

${renderCode}

${playerCode}

export const mount = createMount(RECORDINGS, CSS_TEXT);
export {
  RECORDINGS,
  NODES,
  deriveState,
  buildTimeline,
  momentIndexAtPlayTime,
  renderStage,
  renderStillPanelSvg,
  storyboardIndices,
  renderStoryboardHtml,
  keyPoints,
  formatClock,
};
`;
}

export function buildHtml() {
  const { crash, handover } = readTraces();
  const cssText = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8');
  const stateCode = stripImportsExports(fs.readFileSync(path.join(SRC_DIR, 'state.js'), 'utf8'));
  const renderCode = stripImportsExports(fs.readFileSync(path.join(SRC_DIR, 'render.js'), 'utf8'));
  const playerCode = stripImportsExports(fs.readFileSync(path.join(SRC_DIR, 'player.js'), 'utf8'));

  const staticCrashStill = renderStoryboardHtml(crash);
  const safeJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The disappearing machine</title>
<style id="dm-machine-styles">
${cssText}
</style>
</head>
<body class="dm-page">
<header class="dm-page-head">
  <h1>A machine disappears, the count doesn’t.</h1>
  <p>A counter called <code class="dm-mono">alice</code> was on 3. Its process stopped; its saved pieces stayed on the shelf outside.</p>
</header>

<main id="machine-host">
  <div class="dm-root">
    <div class="dm-still">
      ${staticCrashStill}
    </div>
    <p class="dm-foot">Recorded on 30 December 2026 with workerd 1.20261227.1: three processes and a test store on one computer, not three machines. Independent of Cloudflare.</p>
  </div>
</main>

<script type="application/json" id="machine-data-crash">${safeJson(crash)}</script>
<script type="application/json" id="machine-data-handover">${safeJson(handover)}</script>
<script type="module">
const RECORDINGS = {
  crash: JSON.parse(document.getElementById('machine-data-crash').textContent),
  handover: JSON.parse(document.getElementById('machine-data-handover').textContent),
};

const CSS_TEXT = document.getElementById('dm-machine-styles').textContent;

${stateCode}

${renderCode}

${playerCode}

const mount = createMount(RECORDINGS, CSS_TEXT);
const host = document.getElementById('machine-host');
window.__machine = mount(host);
</script>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const mod = buildModule();
  const html = buildHtml();
  fs.writeFileSync(path.join(PAGE_DIR, 'machine.js'), mod, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'machine.html'), html, 'utf8');
  console.log(`Built machine.js (${mod.length} B) and machine.html (${html.length} B)`);
}

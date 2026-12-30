import fs from 'node:fs';

const crash = JSON.parse(fs.readFileSync('repo/labs/workerd-cluster/traces/crash.replay.json', 'utf8'));
const handover = JSON.parse(fs.readFileSync('repo/labs/workerd-cluster/traces/handover.replay.json', 'utf8'));
const stateSource = fs.readFileSync('src/state.mjs', 'utf8')
  .replace(/^export /gm, '');

const recordedDate = crash.recordedAt.slice(0, 10);
const workerdVer = crash.workerd.version.split('\n')[0];
const workerdPkg = crash.workerd.package;

function buildSrSummary(rec) {
  const sig = rec.moments.find((m) => m.kind === 'signal');
  const noAns = rec.moments.filter((m) => m.kind === 'noAnswer').length;
  const commits = rec.moments.filter((m) => m.kind === 'savesCommit').slice(0, 3).map((m) => `${m.bytes} B`).join(', ');
  const restores = rec.moments.filter((m) => m.kind === 'restores').map((m) => `${m.bytes} B`).join(', ');
  return `${rec.experiment === 'crash' ? 'Killed (SIGKILL)' : 'Asked to stop (SIGTERM)'}: ` +
    `Process ${rec.leader.before.node} leads alice at epoch ${rec.leader.before.epoch}, counts to 3, and saves three commits (${commits}) to the shared store. ` +
    `At ${sig.tMs} ms, process ${sig.node} receives ${sig.signal}. ` +
    `For ${rec.signalToFirstAnswerMs} ms (${noAns} unanswered reads), nobody can reach alice. ` +
    `Process ${rec.leader.after.node} then claims epoch ${rec.leader.after.epoch}, restores the same three commits (${restores}), answers 3, and continues to 4 and 5.`;
}

const srCrash = buildSrSummary(crash);
const srHandover = buildSrSummary(handover);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>A machine disappears, the count doesn’t — workerd recording</title>
<link rel="icon" href="data:,">
<style>
:root {
  color-scheme: light dark;
  --bg: #ffffff;
  --sub: #f9f9f9;
  --ink: #0d0d0d;
  --inv: #ffffff;
  --mid: #5d5d5d;
  --dim: #767676;
  --ring: #b9b9b9;
  --soft: #ededed;
  --line: rgba(0, 0, 0, 0.10);
  --blue: #0285ff;
  --blue-soft: rgba(2, 133, 255, 0.12);
  --red: #e02e2a;
  --red-soft: rgba(224, 46, 42, 0.10);
  --lift: #ffffff;
  --ease: cubic-bezier(.19, 1, .22, 1);
  --sans: ui-sans-serif, -apple-system, system-ui, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0d0d0d;
    --sub: #161616;
    --ink: #ffffff;
    --inv: #0d0d0d;
    --mid: #afafaf;
    --dim: #8f8f8f;
    --ring: #4f4f4f;
    --soft: #282828;
    --line: rgba(255, 255, 255, 0.12);
    --blue: #339cff;
    --blue-soft: rgba(51, 156, 255, 0.16);
    --red: #ff6764;
    --red-soft: rgba(255, 103, 100, 0.16);
    --lift: #363636;
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0d0d0d;
  --sub: #161616;
  --ink: #ffffff;
  --inv: #0d0d0d;
  --mid: #afafaf;
  --dim: #8f8f8f;
  --ring: #4f4f4f;
  --soft: #282828;
  --line: rgba(255, 255, 255, 0.12);
  --blue: #339cff;
  --blue-soft: rgba(51, 156, 255, 0.16);
  --red: #ff6764;
  --red-soft: rgba(255, 103, 100, 0.16);
  --lift: #363636;
}
:root[data-theme="light"] {
  color-scheme: light;
}
*, *::before, *::after { box-sizing: border-box; min-width: 0; }
html { background: var(--bg); color: var(--ink); }
body {
  margin: 0;
  padding: 12px;
  background: var(--bg);
  color: var(--ink);
  font: 400 15px/1.5 var(--sans);
  -webkit-font-smoothing: antialiased;
}
.do-machine {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  color: var(--ink);
  font-family: var(--sans);
}
.do-machine button, .do-machine input {
  font: inherit;
  color: inherit;
}
.do-machine button {
  border: 0;
  background: none;
  cursor: pointer;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}
.do-machine :focus-visible {
  outline: 2px solid var(--blue);
  outline-offset: 2px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.do-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  margin-bottom: 10px;
}
.do-seg {
  display: inline-flex;
  background: var(--soft);
  border-radius: 99px;
  padding: 2px;
  max-width: 100%;
}
.do-seg button {
  min-height: 34px;
  padding: 4px 12px;
  border-radius: 99px;
  font-size: 13px;
  font-weight: 500;
  color: var(--mid);
  white-space: nowrap;
  transition: background .18s var(--ease), color .18s var(--ease);
}
.do-seg button[aria-pressed="true"] {
  background: var(--lift);
  color: var(--ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.do-seg .do-dur {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--dim);
  margin-left: 5px;
}
.do-seg button[aria-pressed="true"] .do-dur {
  color: var(--mid);
}
.do-machine .do-detail-btn {
  min-height: 34px;
  padding: 4px 12px;
  border-radius: 99px;
  font-size: 13px;
  font-weight: 500;
  color: var(--mid);
  border: 1px solid var(--line);
  background: var(--bg);
  transition: border-color .18s var(--ease), color .18s var(--ease), background .18s var(--ease);
}
.do-machine .do-detail-btn:hover {
  border-color: var(--ring);
  color: var(--ink);
}
.do-machine .do-detail-btn[aria-pressed="true"] {
  border-color: var(--blue);
  background: var(--blue-soft);
  color: var(--ink);
}

.do-stage {
  position: relative;
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--sub);
  overflow: hidden;
}
.do-stage svg {
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
}

.do-caption {
  min-height: 44px;
  padding: 10px 4px 6px;
  font-size: 14px;
  line-height: 1.45;
  color: var(--ink);
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
}
.do-caption-text { flex: 1 1 220px; }
.do-caption-text.is-fail { color: var(--red); }
.do-caption-meta {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--dim);
  font-variant-numeric: tabular-nums;
}

.do-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 0 8px;
}
.do-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  min-width: 36px;
  padding: 0 14px;
  border-radius: 99px;
  font-size: 13px;
  font-weight: 500;
  background: var(--soft);
  color: var(--ink);
  transition: transform .15s var(--ease), box-shadow .15s var(--ease);
}
.do-btn:hover { box-shadow: inset 0 0 0 1px var(--ring); }
.do-btn:active { transform: scale(0.97); }
.do-btn.primary {
  background: var(--ink);
  color: var(--inv);
  min-width: 72px;
}
.do-btn.primary:hover { opacity: 0.88; box-shadow: none; }
.do-btn.icon { padding: 0 10px; font-size: 15px; }

.do-scrub-wrap {
  flex: 1 1 140px;
  position: relative;
  display: flex;
  align-items: center;
  height: 36px;
}
.do-scrub {
  width: 100%;
  height: 28px;
  margin: 0;
  accent-color: var(--ink);
  cursor: pointer;
}
.do-marks {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 2px;
  height: 4px;
  pointer-events: none;
}
.do-mark {
  position: absolute;
  top: 0;
  width: 2px;
  height: 4px;
  border-radius: 1px;
  transform: translateX(-50%);
}
.do-mark.kill { background: var(--red); }
.do-mark.rec { background: var(--blue); }

.do-time {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--dim);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.do-moments {
  margin-top: 8px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--sub);
  overflow: hidden;
}
.do-moments[hidden] { display: none; }
.do-moments-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  font-size: 12px;
  font-weight: 600;
  color: var(--mid);
}
.do-moments-list {
  max-height: 184px;
  overflow-y: auto;
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 1.5;
}
.do-moment-row {
  display: grid;
  grid-template-columns: 58px 94px 32px minmax(0, 1fr) auto;
  gap: 6px;
  width: 100%;
  padding: 4px 12px;
  text-align: left;
  color: var(--mid);
  border-bottom: 1px solid var(--line);
  font-variant-numeric: tabular-nums;
}
.do-moment-row:last-child { border-bottom: 0; }
.do-moment-row:hover { background: var(--soft); color: var(--ink); }
.do-moment-row[aria-current="step"] {
  background: var(--blue-soft);
  color: var(--ink);
  font-weight: 600;
}
.do-moment-row.is-red { color: var(--red); }
.do-moment-row .ev { color: var(--dim); font-size: 10.5px; }

.do-foot {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--line);
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--dim);
}

.do-js-only { display: none; }
.has-js .do-js-only { display: flex; }
.has-js .do-moments.is-open { display: block; }
noscript .do-noscript-note {
  display: block;
  margin-top: 8px;
  font-size: 13px;
  color: var(--mid);
}

@media (max-width: 440px) {
  body { padding: 8px; }
  .do-seg button { padding: 4px 9px; font-size: 12px; }
  .do-detail-btn { padding: 4px 10px; font-size: 12px; }
  .do-moment-row { grid-template-columns: 50px 84px 24px minmax(0, 1fr); }
  .do-moment-row .ev { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
</style>
</head>
<body>
<figure class="do-machine" id="do-machine" aria-label="Recorded workerd failover for counter alice">
  <div class="do-top do-js-only">
    <div class="do-seg" role="group" aria-label="Stop mode">
      <button type="button" id="mode-crash" aria-pressed="true">Killed<span class="do-dur">20.0 s</span></button>
      <button type="button" id="mode-handover" aria-pressed="false">Asked to stop<span class="do-dur">0.33 s</span></button>
    </div>
    <button type="button" class="do-detail-btn" id="btn-detail" aria-pressed="false">Show workerd details</button>
  </div>

  <div class="do-stage">
    <svg id="stage-svg" viewBox="0 0 640 370" role="img" aria-labelledby="svg-title svg-desc">
      <title id="svg-title">A machine disappears, the count doesn’t</title>
      <desc id="svg-desc">${srCrash}</desc>
      <g id="static-still">
        <text x="20" y="26" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--dim)">STILL · RECORDED WORKERD CRASH (20.0 s SILENCE)</text>

        <rect x="20" y="42" width="188" height="202" rx="12" fill="var(--bg)" stroke="var(--line)"/>
        <text x="34" y="64" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--dim)">1 · process b runs alice</text>
        <circle cx="114" cy="134" r="34" fill="var(--ink)"/>
        <text x="114" y="142" text-anchor="middle" font-size="24" font-weight="600" fill="var(--inv)">3</text>
        <text x="114" y="186" text-anchor="middle" font-size="12" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--ink)">alice</text>
        <text x="114" y="228" text-anchor="middle" font-size="11" fill="var(--mid)">3 pieces saved below</text>

        <rect x="226" y="42" width="188" height="202" rx="12" fill="var(--bg)" stroke="var(--red)" stroke-dasharray="5 5"/>
        <text x="240" y="64" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--red)">2 · process b killed</text>
        <circle cx="320" cy="134" r="34" fill="none" stroke="var(--red)" stroke-width="1.5" stroke-dasharray="4 4"/>
        <text x="320" y="139" text-anchor="middle" font-size="12" fill="var(--red)">gone</text>
        <text x="320" y="190" text-anchor="middle" font-size="12" font-weight="600" fill="var(--red)">20.0 s silence</text>
        <text x="320" y="228" text-anchor="middle" font-size="11" fill="var(--mid)">129 reads unanswered</text>

        <rect x="432" y="42" width="188" height="202" rx="12" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.3"/>
        <text x="446" y="64" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--ink)">3 · process c continues</text>
        <circle cx="526" cy="134" r="34" fill="var(--ink)"/>
        <text x="526" y="142" text-anchor="middle" font-size="22" font-weight="600" fill="var(--inv)">3 → 4</text>
        <text x="526" y="186" text-anchor="middle" font-size="12" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--ink)">alice</text>
        <text x="526" y="228" text-anchor="middle" font-size="11" fill="var(--blue)">restores 407, 125, 125 B</text>

        <path d="M114 244 L114 268 M320 244 L320 268 M526 244 L526 268" stroke="var(--ring)" stroke-width="1.2"/>
        <rect x="20" y="268" width="600" height="82" rx="12" fill="var(--bg)" stroke="var(--ring)"/>
        <text x="36" y="290" font-size="11" font-weight="600" fill="var(--dim)">SHARED STORE</text>
        <text x="36" y="314" font-size="12" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="var(--ink)">leader: b (epoch 1) → c (epoch 2)</text>
        <text x="36" y="334" font-size="11" fill="var(--mid)">Polite stop (SIGTERM): 0.33 s handover</text>
        <rect x="356" y="296" width="104" height="28" rx="6" fill="var(--blue)"/>
        <text x="408" y="314" text-anchor="middle" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="#ffffff">407 B</text>
        <rect x="468" y="296" width="66" height="28" rx="6" fill="var(--blue)"/>
        <text x="501" y="314" text-anchor="middle" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="#ffffff">125 B</text>
        <rect x="542" y="296" width="66" height="28" rx="6" fill="var(--blue)"/>
        <text x="575" y="314" text-anchor="middle" font-size="11" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" fill="#ffffff">125 B</text>
      </g>
    </svg>
  </div>

  <div class="do-caption do-js-only" aria-live="polite" aria-atomic="true">
    <span class="do-caption-text" id="caption-text"></span>
    <span class="do-caption-meta" id="caption-meta"></span>
  </div>

  <div class="do-controls do-js-only" role="group" aria-label="Playback controls">
    <button type="button" class="do-btn primary" id="btn-play" aria-label="Play">Play</button>
    <button type="button" class="do-btn icon" id="btn-prev" aria-label="Previous moment" title="Previous moment (Left arrow)">‹</button>
    <button type="button" class="do-btn icon" id="btn-next" aria-label="Next moment" title="Next moment (Right arrow)">›</button>
    <div class="do-scrub-wrap">
      <input type="range" class="do-scrub" id="scrub" min="0" max="418" value="0" aria-label="Timeline position">
      <div class="do-marks" id="scrub-marks" aria-hidden="true"></div>
    </div>
    <span class="do-time" id="time-readout">0 ms</span>
  </div>

  <div class="do-moments" id="moments-panel" hidden>
    <div class="do-moments-head">
      <span>Recorded moments</span>
      <span id="moments-count" class="do-time"></span>
    </div>
    <div class="do-moments-list" id="moments-list" role="list"></div>
  </div>

  <noscript>
    <div class="do-noscript-note">
      <p>${srCrash}</p>
      <p>${srHandover}</p>
    </div>
  </noscript>

  <div class="sr-only" id="sr-transcript">
    <p>${srCrash}</p>
    <p>${srHandover}</p>
  </div>

  <figcaption class="do-foot">
    Recorded ${recordedDate} from ${workerdVer} (${workerdPkg}), three processes and a test object store on one computer — not three physical machines. Independent of Cloudflare.
  </figcaption>
</figure>

<script>
'use strict';
(function () {
  const RECORDINGS = {
    crash: ${JSON.stringify(crash)},
    handover: ${JSON.stringify(handover)}
  };

  ${stateSource}

  const root = document.getElementById('do-machine');
  root.classList.add('has-js');

  const svg = document.getElementById('stage-svg');
  const captionText = document.getElementById('caption-text');
  const captionMeta = document.getElementById('caption-meta');
  const btnPlay = document.getElementById('btn-play');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const scrub = document.getElementById('scrub');
  const scrubMarks = document.getElementById('scrub-marks');
  const timeReadout = document.getElementById('time-readout');
  const btnCrash = document.getElementById('mode-crash');
  const btnHandover = document.getElementById('mode-handover');
  const btnDetail = document.getElementById('btn-detail');
  const momentsPanel = document.getElementById('moments-panel');
  const momentsList = document.getElementById('moments-list');
  const momentsCount = document.getElementById('moments-count');

  const NODE_X = { a: 116, b: 320, c: 524 };
  const CALLER = { x: 320, y: 52 };
  const BOX_Y = 104;
  const BOX_H = 114;
  const BOX_W = 160;
  const STORE_Y = 256;
  const STORE_H = 96;

  let mode = 'crash';
  let detail = false;
  let idx = 0;
  let initialPreview = true;
  let playing = false;
  let playMs = 0;
  let lastFrame = null;
  let rafId = null;

  const timelines = {
    crash: buildTimeline(RECORDINGS.crash),
    handover: buildTimeline(RECORDINGS.handover),
  };

  function currentRec() { return RECORDINGS[mode]; }
  function currentTl() { return timelines[mode]; }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderMarks() {
    const tl = currentTl();
    const maxPlay = Math.max(1, tl.playTimes.at(-1));
    const killPct = (tl.playTimes[tl.sigIdx] / maxPlay) * 100;
    const recPct = (tl.playTimes[tl.claimsIdx] / maxPlay) * 100;
    scrubMarks.innerHTML =
      '<span class="do-mark kill" style="left:' + killPct.toFixed(2) + '%"></span>' +
      '<span class="do-mark rec" style="left:' + recPct.toFixed(2) + '%"></span>';
  }

  function buildMomentsList() {
    const rec = currentRec();
    momentsCount.textContent = rec.moments.length + ' moments';
    const frag = document.createDocumentFragment();
    rec.moments.forEach((m, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'do-moment-row' + (m.kind === 'noAnswer' || m.signal === 'SIGKILL' ? ' is-red' : '');
      btn.dataset.idx = String(i);
      const extra = m.bytes != null ? (m.bytes + ' B')
        : m.count != null ? ('count=' + m.count)
        : m.epoch != null ? ('epoch ' + m.epoch)
        : m.signal ? m.signal
        : m.error ? m.error
        : m.what ? m.what : '';
      btn.innerHTML =
        '<span>' + m.tMs + ' ms</span>' +
        '<span>' + esc(m.kind) + '</span>' +
        '<span>' + esc(m.node || '') + '</span>' +
        '<span>' + esc(extra) + '</span>' +
        '<span class="ev">[' + m.events.join(',') + ']</span>';
      btn.addEventListener('click', () => {
        pause();
        jumpTo(i);
      });
      frag.appendChild(btn);
    });
    momentsList.replaceChildren(frag);
  }

  function wirePath(from, to) {
    if (from === 'caller' && NODE_X[to]) {
      return { x1: CALLER.x, y1: CALLER.y + 8, x2: NODE_X[to], y2: BOX_Y };
    }
    if (NODE_X[from] && to === 'caller') {
      return { x1: NODE_X[from], y1: BOX_Y, x2: CALLER.x, y2: CALLER.y + 8 };
    }
    if (NODE_X[from] && (to === 'store-commits' || to === 'store-leader')) {
      return { x1: NODE_X[from], y1: BOX_Y + BOX_H, x2: NODE_X[from], y2: STORE_Y };
    }
    if ((from === 'store-commits' || from === 'store-leader') && NODE_X[to]) {
      return { x1: NODE_X[to], y1: STORE_Y, x2: NODE_X[to], y2: BOX_Y + BOX_H };
    }
    return null;
  }

  function renderState(s) {
    const rec = currentRec();
    const tl = currentTl();
    const speedLabel = tl.speedLabels[s.idx] || '';

    const parts = [];

    parts.push(
      '<text x="20" y="24" font-size="11" font-family="var(--mono)" fill="var(--dim)">' +
        't = ' + esc(formatRealTime(s.tMs)) +
        (s.silence.signalMs !== null && !s.silence.recovered
          ? ' · silence ' + esc(formatRealTime(s.silence.elapsedSinceSignalMs))
          : s.silence.recovered
            ? ' · silence was ' + esc(formatRealTime(s.silence.recoveryMs))
            : '') +
      '</text>'
    );
    if (speedLabel) {
      parts.push(
        '<text x="620" y="24" text-anchor="end" font-size="11" font-family="var(--mono)" fill="var(--dim)">' +
          esc(speedLabel) +
        '</text>'
      );
    }

    for (const id of NODES) {
      const nx = NODE_X[id];
      const activeTop = (s.activity.from === 'caller' && s.activity.to === id) ||
        (s.activity.from === id && s.activity.to === 'caller');
      const activeBot = (s.activity.from === id && String(s.activity.to).startsWith('store')) ||
        (String(s.activity.from).startsWith('store') && s.activity.to === id);
      const topStroke = activeTop
        ? (s.activity.tone === 'red' ? 'var(--red)' : 'var(--blue)')
        : 'var(--ring)';
      const botStroke = activeBot
        ? (s.activity.tone === 'ink' ? 'var(--ink)' : 'var(--blue)')
        : 'var(--ring)';
      const deadDim = s.nodes[id].status === 'killed' ? ' opacity="0.28"' : '';

      parts.push(
        '<line x1="' + CALLER.x + '" y1="' + (CALLER.y + 8) + '" x2="' + nx + '" y2="' + BOX_Y +
        '" stroke="' + topStroke + '" stroke-width="' + (activeTop ? '2' : '1.1') + '"' + deadDim + '/>'
      );
      parts.push(
        '<line x1="' + nx + '" y1="' + (BOX_Y + BOX_H) + '" x2="' + nx + '" y2="' + STORE_Y +
        '" stroke="' + botStroke + '" stroke-width="' + (activeBot ? '2' : '1.1') + '"' + deadDim + '/>'
      );
    }

    parts.push(
      '<circle cx="' + CALLER.x + '" cy="' + CALLER.y + '" r="8" fill="var(--mid)"/>' +
      '<text x="' + (CALLER.x - 16) + '" y="' + (CALLER.y + 4) + '" text-anchor="end" font-size="12" fill="var(--mid)">caller</text>'
    );
    if (s.silence.noAnswerCount > 0) {
      parts.push(
        '<text x="' + (CALLER.x + 16) + '" y="' + (CALLER.y + 4) + '" text-anchor="start" font-size="11.5" font-family="var(--mono)" fill="var(--red)">' +
          s.silence.noAnswerCount + ' unanswered' +
        '</text>'
      );
    }

    for (const id of NODES) {
      const nx = NODE_X[id];
      const st = s.nodes[id].status;
      const isLeader = st === 'leading';
      const isClaiming = st === 'claiming';
      const isKilled = st === 'killed';
      const isStopped = st === 'stopping' || st === 'exited';

      const stroke = isKilled ? 'var(--red)'
        : isLeader ? 'var(--ink)'
        : isClaiming ? 'var(--blue)'
        : 'var(--ring)';
      const sw = (isLeader || isKilled || isClaiming) ? '1.6' : '1.1';
      const dash = (isKilled || isStopped) ? ' stroke-dasharray="5 5"' : '';
      const fill = isKilled ? 'var(--red-soft)' : 'var(--bg)';

      parts.push(
        '<rect x="' + (nx - BOX_W / 2) + '" y="' + BOX_Y + '" width="' + BOX_W + '" height="' + BOX_H +
        '" rx="14" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + dash + '/>'
      );

      const pLabel = isKilled ? ('process ' + id + ' · killed')
        : st === 'exited' ? ('process ' + id + ' · exited')
        : st === 'stopping' ? ('process ' + id + ' · stopping')
        : ('process ' + id);
      const pCol = isKilled ? 'var(--red)' : isLeader ? 'var(--ink)' : 'var(--dim)';
      parts.push(
        '<text x="' + nx + '" y="' + (BOX_Y + 20) + '" text-anchor="middle" font-size="11" font-family="var(--mono)" fill="' + pCol + '">' +
          esc(pLabel) +
        '</text>'
      );

      const cy = BOX_Y + 62;
      if (isLeader) {
        const isFirstRecovery = s.moment.kind === 'answer' && s.moment.what === 'read' && s.silence.recoveryMs !== null;
        if (isFirstRecovery) {
          parts.push('<circle cx="' + nx + '" cy="' + cy + '" r="34" fill="none" stroke="var(--blue)" stroke-width="2"/>');
        }
        parts.push('<circle cx="' + nx + '" cy="' + cy + '" r="28" fill="var(--ink)"/>');
        const val = s.alice.count === null ? '·' : String(s.alice.count);
        parts.push(
          '<text x="' + nx + '" y="' + (cy + 7) + '" text-anchor="middle" font-size="22" font-weight="600" fill="var(--inv)">' +
            esc(val) +
          '</text>'
        );
        const plate = detail ? ('alice · e' + s.alice.epoch) : 'alice';
        parts.push(
          '<text x="' + nx + '" y="' + (BOX_Y + BOX_H - 9) + '" text-anchor="middle" font-size="11.5" font-family="var(--mono)" fill="var(--ink)">' +
            esc(plate) +
          '</text>'
        );
      } else if (isClaiming) {
        parts.push(
          '<circle cx="' + nx + '" cy="' + cy + '" r="28" fill="none" stroke="var(--blue)" stroke-width="1.6" stroke-dasharray="4 4"/>' +
          '<text x="' + nx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="11.5" fill="var(--blue)">restoring</text>' +
          '<text x="' + nx + '" y="' + (BOX_Y + BOX_H - 9) + '" text-anchor="middle" font-size="11.5" font-family="var(--mono)" fill="var(--blue)">' +
            (detail ? 'alice · e' + s.alice.epoch : 'alice') +
          '</text>'
        );
      } else if (isKilled) {
        parts.push(
          '<circle cx="' + nx + '" cy="' + cy + '" r="26" fill="none" stroke="var(--red)" stroke-width="1.4" stroke-dasharray="4 4"/>' +
          '<text x="' + nx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="11.5" fill="var(--red)">gone</text>'
        );
      }
    }

    const wp = wirePath(s.activity.from, s.activity.to);
    if (wp) {
      const mx = (wp.x1 + wp.x2) / 2;
      const my = (wp.y1 + wp.y2) / 2;
      const txt = detail ? s.activity.detailLabel : s.activity.label;
      if (txt) {
        const pw = Math.max(44, txt.length * 7.2 + 16);
        const pFill = s.activity.tone === 'red' ? 'var(--red)'
          : s.activity.tone === 'ink' ? 'var(--ink)'
          : 'var(--blue)';
        const pText = s.activity.tone === 'ink' ? 'var(--inv)' : '#ffffff';
        parts.push(
          '<rect x="' + (mx - pw / 2) + '" y="' + (my - 10) + '" width="' + pw + '" height="20" rx="10" fill="' + pFill + '"/>' +
          '<text x="' + mx + '" y="' + (my + 4) + '" text-anchor="middle" font-size="11" font-weight="600" font-family="var(--mono)" fill="' + pText + '">' +
            esc(txt) +
          '</text>'
        );
      }
    }

    parts.push(
      '<rect x="36" y="' + STORE_Y + '" width="568" height="' + STORE_H + '" rx="14" fill="var(--bg)" stroke="var(--ring)" stroke-width="1.2"/>'
    );

    const lr = s.store.leaderRecord;
    const leftTitle = detail ? 'LEADER RECORD (leader.json)' : 'SHARED STORE · WHO RUNS ALICE';
    parts.push(
      '<text x="54" y="' + (STORE_Y + 22) + '" font-size="10.5" font-weight="600" letter-spacing="0.4" fill="var(--dim)">' +
        esc(leftTitle) +
      '</text>'
    );

    let lrText = 'none yet';
    let lrCol = 'var(--dim)';
    if (lr.released) {
      lrText = detail ? 'released (epoch 1 cleared)' : 'released — ready for another';
      lrCol = 'var(--blue)';
    } else if (lr.node) {
      lrText = detail
        ? ('process ' + lr.node + ' · epoch ' + lr.epoch + (lr.expired ? ' · expired' : ''))
        : ('process ' + lr.node + (lr.expired ? ' (timed out)' : ''));
      lrCol = lr.expired ? 'var(--red)' : 'var(--ink)';
    }
    parts.push(
      '<text x="54" y="' + (STORE_Y + 46) + '" font-size="13" font-family="var(--mono)" font-weight="600" fill="' + lrCol + '">' +
        esc(lrText) +
      '</text>'
    );

    const barW = 220;
    const barY = STORE_Y + 60;
    const barFill = lr.released ? 'var(--ring)' : (s.phase === 'silence' ? 'var(--red)' : 'var(--blue)');
    parts.push(
      '<rect x="54" y="' + barY + '" width="' + barW + '" height="7" rx="3.5" fill="var(--soft)"/>' +
      '<rect x="54" y="' + barY + '" width="' + Math.max(0, Math.round(barW * lr.leaseFraction)) + '" height="7" rx="3.5" fill="' + barFill + '"/>'
    );
    const leaseNote = lr.released
      ? (detail ? 'lease released on SIGTERM' : 'turn given back immediately')
      : lr.epoch === 1
        ? (detail
            ? ('lease ' + (lr.leaseRemainingMs / 1000).toFixed(1) + ' s / 19.9 s')
            : (s.phase === 'silence'
                ? ('waiting out ' + (lr.leaseRemainingMs / 1000).toFixed(1) + ' s lock')
                : '20 s lock'))
        : lr.epoch >= 2
          ? (detail ? 'fresh 20 s lease (epoch ' + lr.epoch + ')' : 'new 20 s lock')
          : '';
    parts.push(
      '<text x="54" y="' + (STORE_Y + 83) + '" font-size="11" font-family="var(--mono)" fill="var(--dim)">' +
        esc(leaseNote) +
      '</text>'
    );

    parts.push('<line x1="304" y1="' + (STORE_Y + 14) + '" x2="304" y2="' + (STORE_Y + STORE_H - 14) + '" stroke="var(--line)"/>');

    const rightTitle = detail ? 'SAVED COMMITS (bucket)' : 'SAVED PIECES';
    parts.push(
      '<text x="322" y="' + (STORE_Y + 22) + '" font-size="10.5" font-weight="600" letter-spacing="0.4" fill="var(--dim)">' +
        esc(rightTitle) +
      '</text>'
    );

    if (s.store.commits.length === 0) {
      parts.push(
        '<text x="322" y="' + (STORE_Y + 56) + '" font-size="12" fill="var(--dim)">nothing saved yet</text>'
      );
    } else {
      const epoch1Commits = s.store.commits.filter((c) => c.epoch === 1);
      const epoch2Commits = s.store.commits.filter((c) => c.epoch >= 2);
      let cx = 322;
      const row1Y = STORE_Y + 34;
      epoch1Commits.forEach((c, ci) => {
        const w = c.bytes > 300 ? 54 : 44;
        const fill = c.compacted ? 'var(--blue-soft)' : 'var(--blue)';
        const textCol = c.compacted ? 'var(--blue)' : '#ffffff';
        const strokeAttr = c.compacted
          ? ' stroke="var(--blue)" stroke-width="1.1"'
          : (c.restored ? ' stroke="var(--ink)" stroke-width="1.6"' : '');
        parts.push(
          '<rect x="' + cx + '" y="' + row1Y + '" width="' + w + '" height="22" rx="5" fill="' + fill + '"' + strokeAttr + '/>' +
          '<text x="' + (cx + w / 2) + '" y="' + (row1Y + 14.5) + '" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--mono)" fill="' + textCol + '">' +
            (detail ? (c.bytes + ' B') : ('#' + (ci + 1))) +
          '</text>'
        );
        cx += w + 5;
      });
      if (s.store.snapshot) {
        parts.push(
          '<text x="' + (cx + 4) + '" y="' + (row1Y + 14.5) + '" font-size="11" font-family="var(--mono)" fill="var(--dim)">→</text>' +
          '<rect x="' + (cx + 16) + '" y="' + row1Y + '" width="88" height="22" rx="5" fill="var(--blue)"/>' +
          '<text x="' + (cx + 60) + '" y="' + (row1Y + 14.5) + '" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--mono)" fill="#ffffff">' +
            (detail ? ('snap ' + s.store.snapshot.bytes + ' B') : 'packed') +
          '</text>'
        );
      }

      if (epoch2Commits.length > 0) {
        let cx2 = 322;
        const row2Y = STORE_Y + 64;
        parts.push(
          '<text x="' + cx2 + '" y="' + (row2Y + 14.5) + '" font-size="10.5" font-family="var(--mono)" fill="var(--dim)">' +
            (detail ? 'e2:' : 'new:') +
          '</text>'
        );
        cx2 += detail ? 26 : 32;
        epoch2Commits.forEach((c, ci) => {
          const w = 52;
          parts.push(
            '<rect x="' + cx2 + '" y="' + row2Y + '" width="' + w + '" height="22" rx="5" fill="var(--blue)"/>' +
            '<text x="' + (cx2 + w / 2) + '" y="' + (row2Y + 14.5) + '" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--mono)" fill="#ffffff">' +
              (detail ? (c.bytes + ' B') : ('#' + (epoch1Commits.length + ci + 1))) +
            '</text>'
          );
          cx2 += w + 6;
        });
      } else if (s.store.snapshot) {
        parts.push(
          '<text x="322" y="' + (STORE_Y + 80) + '" font-size="11" font-family="var(--mono)" fill="var(--mid)">' +
            (detail ? 'same 3 commits restored & compacted' : '3 pieces restored safely') +
          '</text>'
        );
      } else if (s.store.restoredCount > 0) {
        parts.push(
          '<text x="322" y="' + (STORE_Y + 80) + '" font-size="11" font-family="var(--mono)" fill="var(--blue)">' +
            'restoring ' + s.store.restoredCount + ' / 3' +
          '</text>'
        );
      }
    }

    if (detail) {
      const steps = [
        ['save', '1 save'],
        ['check', '2 check'],
        ['answer', '3 answer'],
      ];
      const baseX = 20;
      const baseY = 42;
      steps.forEach(([key, label], si) => {
        const active = s.ack.step === key;
        const x = baseX + si * 70;
        parts.push(
          '<rect x="' + x + '" y="' + baseY + '" width="64" height="18" rx="9" fill="' +
            (active ? 'var(--blue)' : 'var(--soft)') + '"/>' +
          '<text x="' + (x + 32) + '" y="' + (baseY + 12.5) + '" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="' +
            (active ? '#ffffff' : 'var(--dim)') + '">' +
            label +
          '</text>'
        );
      });
    }

    svg.innerHTML =
      '<title id="svg-title">A machine disappears, the count doesn’t</title>' +
      '<desc id="svg-desc">' + esc(s.caption.sr) + '</desc>' +
      parts.join('');

    captionText.textContent = detail ? s.caption.detail : s.caption.simple;
    captionText.classList.toggle('is-fail', s.moment.kind === 'noAnswer' || s.moment.signal === 'SIGKILL');
    captionMeta.textContent = 'moment ' + (s.idx + 1) + ' / ' + s.totalMoments;
    scrub.max = String(tl.playTimes.at(-1));
    scrub.value = String(tl.playTimes[s.idx]);
    scrub.setAttribute('aria-valuetext', 'Moment ' + (s.idx + 1) + ' of ' + s.totalMoments + ', ' + formatRealTime(s.tMs));
    timeReadout.textContent = formatRealTime(s.tMs) + ' / ' + formatRealTime(rec.moments.at(-1).tMs);

    if (detail) {
      const prev = momentsList.querySelector('[aria-current="step"]');
      if (prev) prev.removeAttribute('aria-current');
      const row = momentsList.children[s.idx];
      if (row) {
        row.setAttribute('aria-current', 'step');
        row.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function jumpTo(newIdx) {
    initialPreview = false;
    const rec = currentRec();
    idx = Math.max(0, Math.min(rec.moments.length - 1, newIdx));
    playMs = currentTl().playTimes[idx];
    renderState(deriveState(rec, idx));
  }

  function pause() {
    playing = false;
    lastFrame = null;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    btnPlay.textContent = idx >= currentRec().moments.length - 1 ? 'Replay' : 'Play';
    btnPlay.setAttribute('aria-label', btnPlay.textContent);
  }

  function play() {
    const rec = currentRec();
    const tl = currentTl();
    if (initialPreview || idx >= rec.moments.length - 1) {
      initialPreview = false;
      idx = 0;
      playMs = 0;
      renderState(deriveState(rec, 0));
    } else {
      playMs = tl.playTimes[idx];
    }
    playing = true;
    lastFrame = performance.now();
    btnPlay.textContent = 'Pause';
    btnPlay.setAttribute('aria-label', 'Pause');
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!playing) return;
    const dt = Math.min(100, Math.max(0, now - lastFrame));
    lastFrame = now;
    playMs += dt;
    const tl = currentTl();
    const nextIdx = momentIndexAtPlayTime(tl, playMs);
    if (nextIdx !== idx) {
      idx = nextIdx;
      renderState(deriveState(currentRec(), idx));
    }
    if (playMs >= tl.totalPlayMs) {
      idx = currentRec().moments.length - 1;
      renderState(deriveState(currentRec(), idx));
      pause();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function setMode(newMode) {
    if (mode === newMode) return;
    pause();
    mode = newMode;
    btnCrash.setAttribute('aria-pressed', String(mode === 'crash'));
    btnHandover.setAttribute('aria-pressed', String(mode === 'handover'));
    renderMarks();
    buildMomentsList();
    jumpTo(0);
  }

  function setDetail(on) {
    detail = !!on;
    btnDetail.setAttribute('aria-pressed', String(detail));
    btnDetail.textContent = detail ? 'Hide workerd details' : 'Show workerd details';
    momentsPanel.hidden = !detail;
    momentsPanel.classList.toggle('is-open', detail);
    renderState(deriveState(currentRec(), idx));
  }

  btnPlay.addEventListener('click', () => (playing ? pause() : play()));
  btnPrev.addEventListener('click', () => { pause(); jumpTo(idx - 1); });
  btnNext.addEventListener('click', () => { pause(); jumpTo(idx + 1); });
  scrub.addEventListener('input', () => {
    pause();
    const targetIdx = momentIndexAtPlayTime(currentTl(), Number(scrub.value));
    jumpTo(targetIdx);
  });
  btnCrash.addEventListener('click', () => setMode('crash'));
  btnHandover.addEventListener('click', () => setMode('handover'));
  btnDetail.addEventListener('click', () => setDetail(!detail));

  root.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target === scrub && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    if (e.key === ' ' || e.key === 'k' || e.key === 'K') {
      if (e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        playing ? pause() : play();
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      pause();
      jumpTo(idx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      pause();
      jumpTo(idx - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      pause();
      jumpTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      pause();
      jumpTo(currentRec().moments.length - 1);
    } else if (e.key === 'd' || e.key === 'D') {
      setDetail(!detail);
    } else if (e.key === 'm' || e.key === 'M') {
      setMode(mode === 'crash' ? 'handover' : 'crash');
    }
  });

  window.__doMachine = {
    getState: () => deriveState(currentRec(), idx),
    jumpTo: (i) => { pause(); jumpTo(i); return svg.innerHTML; },
    playTo: (targetIdx) => {
      pause();
      const rec = currentRec();
      for (let i = 0; i <= targetIdx; i++) {
        idx = i;
        renderState(deriveState(rec, i));
      }
      return svg.innerHTML;
    },
    setMode,
    setDetail,
    getRecordings: () => RECORDINGS,
    getTimeline: () => currentTl(),
  };

  renderMarks();
  buildMomentsList();
  jumpTo(14);
  initialPreview = true;
})();
</script>
</body>
</html>
`;

fs.writeFileSync('machine.html', html, 'utf8');
console.log('Built machine.html (' + (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB)');

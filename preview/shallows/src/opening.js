// Section 2: the three lines are the picture. Each line has its own small drawing, and all three
// are asked the same thing. The Worker answers and keeps nothing, the database keeps and does
// nothing, the Durable Object does both. Drawing, count and screen-reader text share one clock.
// The build also draws the final state into the page, so it stands without JavaScript.

const DURATION = 7250; // the drawing's own time
const PACE = 1.18; // played a little slower than it was drawn

const BEATS = [
  { at: 0, count: 0, say: "" },
  { at: 100, count: 0, say: "Asked to add one, the Worker answers 1." },
  { at: 1350, count: 0, say: "Asked again, it answers 1 again. It kept nothing." },
  { at: 2650, count: 0, say: "The database holds a 1. By itself it does nothing." },
  { at: 3350, count: 0, say: "Asked to add one, the Durable Object named counter wakes up." },
  { at: 4050, count: 1, say: "It saves 1 inside, answers 1 and goes to sleep." },
  { at: 6220, count: 2, say: "Asked again, it still has the 1. It saves 2, answers 2 and sleeps." },
];
export const SUMMARY =
  "Asked twice to add one, the Worker answers 1 and 1. The database holds a 1. The Durable Object named counter answers 1, then 2, and keeps the 2.";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (p) => {
  const c = clamp01(p);
  return c * c * (3 - 2 * c);
};

function cubicAt(p0, p1, p2, p3, u) {
  const m = 1 - u;
  const m2 = m * m;
  const u2 = u * u;
  return {
    x: m2 * m * p0.x + 3 * m2 * u * p1.x + 3 * m * u2 * p2.x + u2 * u * p3.x,
    y: m2 * m * p0.y + 3 * m2 * u * p1.y + 3 * m * u2 * p2.y + u2 * u * p3.y,
  };
}

// Shared vertical spine across all three breaths: person x=34, actor center x=254, replies x=442
const W_REQ1 = [{ x: 46, y: 51 }, { x: 96, y: 24 }, { x: 158, y: 24 }, { x: 208, y: 45 }];
const W_REQ2 = [{ x: 46, y: 65 }, { x: 96, y: 92 }, { x: 158, y: 92 }, { x: 208, y: 71 }];
const W_REP1 = [{ x: 298, y: 45 }, { x: 340, y: 31 }, { x: 378, y: 31 }, { x: 416, y: 35 }];
const W_REP2 = [{ x: 298, y: 71 }, { x: 340, y: 85 }, { x: 378, y: 85 }, { x: 416, y: 81 }];

const D_REQ1 = [{ x: 46, y: 75 }, { x: 96, y: 42 }, { x: 146, y: 42 }, { x: 190, y: 63 }];
const D_REQ2 = [{ x: 46, y: 89 }, { x: 96, y: 122 }, { x: 146, y: 122 }, { x: 190, y: 101 }];
const D_REP1 = [{ x: 318, y: 63 }, { x: 352, y: 49 }, { x: 382, y: 49 }, { x: 416, y: 53 }];
const D_REP2 = [{ x: 318, y: 101 }, { x: 352, y: 115 }, { x: 382, y: 115 }, { x: 416, y: 111 }];

const pathD = ([p0, p1, p2, p3]) =>
  `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;

const arrowHead = (x, y, angle, color = "var(--ring)", opacity = 1) =>
  `<path d="M -5 -3.5 L 0 0 L -5 3.5" fill="none" stroke="${color}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${angle})" opacity="${opacity}"/>`;

const askChip = (x, y, opacity = 1, active = false) => {
  if (opacity <= 0.005) return "";
  const fill = active ? "var(--blue)" : "var(--bg)";
  const stroke = active ? "var(--blue)" : "var(--ring)";
  const ink = active ? "var(--on-blue)" : "var(--mid)";
  return `<g opacity="${opacity.toFixed(3)}">
    <rect x="${(x - 16).toFixed(1)}" y="${(y - 10.5).toFixed(1)}" width="32" height="21" rx="10.5" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>
    <text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" class="op-mono" font-size="11.5" font-weight="550" fill="${ink}">+1</text>
  </g>`;
};

const replyPill = (x, y, text, { filled = false, opacity = 1 } = {}) => {
  if (opacity <= 0.005) return "";
  const fill = filled ? "var(--blue)" : "var(--bg)";
  const stroke = "var(--blue)";
  const ink = filled ? "var(--on-blue)" : "var(--blue)";
  return `<g opacity="${opacity.toFixed(3)}">
    <rect x="${(x - 18).toFixed(1)}" y="${(y - 13.5).toFixed(1)}" width="36" height="27" rx="13.5" fill="${fill}" stroke="${stroke}" stroke-width="1.45"/>
    <text x="${x.toFixed(1)}" y="${(y + 4.8).toFixed(1)}" text-anchor="middle" class="op-mono" font-size="13.5" font-weight="600" fill="${ink}">${text}</text>
  </g>`;
};

function renderWorker(t) {
  const req1 = seg(t, 100, 560);
  const work1 = seg(t, 560, 760);
  const rep1 = seg(t, 760, 1200);

  const req2 = seg(t, 1350, 1810);
  const work2 = seg(t, 1810, 2010);
  const rep2 = seg(t, 2010, 2450);

  const req1Done = t >= 560;
  const rep1Done = t >= 1200;
  const req2Done = t >= 1810;
  const rep2Done = t >= 2450;

  const workActive = (work1 > 0 && work1 < 1) ? Math.sin(work1 * Math.PI)
    : (work2 > 0 && work2 < 1) ? Math.sin(work2 * Math.PI) : 0;

  let out = "";

  // The fleck from the cover lands here
  out += `<circle data-first-person cx="34" cy="58" r="6.5" fill="var(--mid)"/>`;

  const w1Op = req1 > 0 ? 1 : 0.35;
  const w2Op = req2 > 0 ? 1 : 0.35;
  const r1Op = rep1 > 0 ? 1 : 0.35;
  const r2Op = rep2 > 0 ? 1 : 0.35;

  out += `<path d="${pathD(W_REQ1)}" fill="none" stroke="var(--ring)" stroke-width="1.25" opacity="${w1Op}"/>`;
  out += arrowHead(208, 45, 22, "var(--ring)", w1Op);
  out += `<path d="${pathD(W_REQ2)}" fill="none" stroke="var(--ring)" stroke-width="1.25" opacity="${w2Op}"/>`;
  out += arrowHead(208, 71, -22, "var(--ring)", w2Op);

  out += `<path d="${pathD(W_REP1)}" fill="none" stroke="var(--ring)" stroke-width="1.25" opacity="${r1Op}"/>`;
  out += arrowHead(416, 35, 6, "var(--ring)", r1Op);
  out += `<path d="${pathD(W_REP2)}" fill="none" stroke="var(--ring)" stroke-width="1.25" opacity="${r2Op}"/>`;
  out += arrowHead(416, 81, -6, "var(--ring)", r2Op);

  // Worker box: crisp square, clean empty interior
  out += `<rect x="216" y="26" width="76" height="64" rx="10" fill="var(--sub)" stroke="var(--ink)" stroke-width="1.75"/>`;

  // Blue work stroke on top edge only while actively running
  if (workActive > 0.01) {
    const p = work1 > 0 && work1 < 1 ? work1 : work2;
    const x1 = 226;
    const x2 = 226 + 56 * ease(p);
    out += `<line x1="${x1}" y1="26" x2="${x2.toFixed(1)}" y2="26" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" opacity="${(0.35 + 0.65 * workActive).toFixed(3)}"/>`;
  }

  if (req1Done) out += askChip(112, 28, 1, false);
  if (req2Done) out += askChip(112, 88, 1, false);

  if (req1 > 0 && req1 < 1) {
    const pt = cubicAt(...W_REQ1, ease(req1));
    out += askChip(pt.x, pt.y, 1, true);
  }
  if (req2 > 0 && req2 < 1) {
    const pt = cubicAt(...W_REQ2, ease(req2));
    out += askChip(pt.x, pt.y, 1, true);
  }

  if (rep1 > 0 && rep1 < 1) {
    const pt = cubicAt(...W_REP1, ease(rep1));
    out += replyPill(pt.x, pt.y, "1", { filled: true });
  }
  if (rep2 > 0 && rep2 < 1) {
    const pt = cubicAt(...W_REP2, ease(rep2));
    out += replyPill(pt.x, pt.y, "1", { filled: true });
  }

  if (rep1Done) out += replyPill(442, 35, "1", { filled: false });
  if (rep2Done) out += replyPill(442, 81, "1", { filled: false });

  return out;
}

function renderDatabase() {
  // Nothing arrives, nothing leaves, nothing moves by itself.
  let out = "";
  out += `<rect x="206" y="18" width="96" height="22" rx="6" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;
  out += `<rect x="206" y="45" width="96" height="26" rx="6" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;
  out += `<rect x="206" y="76" width="96" height="22" rx="6" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;
  // Saved blue tile inside the middle shelf
  out += `<rect x="234" y="48.5" width="40" height="19" rx="4.5" fill="var(--blue)"/>`;
  out += `<text x="254" y="62.2" text-anchor="middle" class="op-mono" font-size="13" font-weight="600" fill="var(--on-blue)">1</text>`;
  return out;
}

function renderDurableObject(t) {
  const req1 = seg(t, 3350, 3810);
  const work1 = seg(t, 3810, 4260);
  const rep1 = seg(t, 4260, 4720);
  const sleep1 = seg(t, 4800, 5250);

  const req2 = seg(t, 5550, 6010);
  const work2 = seg(t, 6010, 6410);
  const rep2 = seg(t, 6410, 6820);
  const sleep2 = seg(t, 6850, 7250);

  let awake = 0;
  if (t >= 3810 && t < 4800) {
    awake = ease(seg(t, 3810, 3970));
  } else if (t >= 4800 && t < 5550) {
    awake = 1 - ease(sleep1);
  } else if (t >= 6010 && t < 6850) {
    awake = ease(seg(t, 6010, 6160));
  } else if (t >= 6850) {
    awake = 1 - ease(sleep2);
  }

  const savedValue = t >= 6220 ? "2" : t >= 4050 ? "1" : null;
  const req1Done = t >= 3810;
  const rep1Done = t >= 4720;
  const req2Done = t >= 6010;
  const rep2Done = t >= 6820;

  let out = "";

  out += `<circle cx="34" cy="82" r="7" fill="var(--ink)"/>`;

  const w1Op = req1 > 0 ? 1 : 0.35;
  const w2Op = req2 > 0 ? 1 : 0.35;
  const r1Op = rep1 > 0 ? 1 : 0.35;
  const r2Op = rep2 > 0 ? 1 : 0.35;

  out += `<path d="${pathD(D_REQ1)}" fill="none" stroke="var(--ring)" stroke-width="1.35" opacity="${w1Op}"/>`;
  out += arrowHead(190, 63, 25, "var(--ring)", w1Op);
  out += `<path d="${pathD(D_REQ2)}" fill="none" stroke="var(--ring)" stroke-width="1.35" opacity="${w2Op}"/>`;
  out += arrowHead(190, 101, -25, "var(--ring)", w2Op);

  out += `<path d="${pathD(D_REP1)}" fill="none" stroke="var(--ring)" stroke-width="1.35" opacity="${r1Op}"/>`;
  out += arrowHead(416, 53, 6, "var(--ring)", r1Op);
  out += `<path d="${pathD(D_REP2)}" fill="none" stroke="var(--ring)" stroke-width="1.35" opacity="${r2Op}"/>`;
  out += arrowHead(416, 111, -6, "var(--ring)", r2Op);

  const cx = 254;
  const cy = 82;
  const R = 58;
  out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8"/>`;
  if (awake > 0.005) {
    out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--ink)" opacity="${awake.toFixed(3)}"/>`;
  }

  const activeWork = (work1 > 0 && work1 < 1) ? work1 : (work2 > 0 && work2 < 1) ? work2 : 0;
  if (activeWork > 0) {
    const arcR = R + 6;
    const circ = 2 * Math.PI * arcR;
    const dash = circ * ease(activeWork);
    out += `<circle cx="${cx}" cy="${cy}" r="${arcR}" fill="none" stroke="var(--blue)" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
  }

  // Private saved blue tile inside the Durable Object, the same tile as in the database
  if (savedValue !== null) {
    out += `<rect x="${cx - 22}" y="${cy - 15}" width="44" height="30" rx="6" fill="var(--blue)"/>`;
    out += `<text x="${cx}" y="${cy + 5.5}" text-anchor="middle" class="op-mono" font-size="16" font-weight="600" fill="var(--on-blue)">${savedValue}</text>`;
  } else {
    out += `<rect x="${cx - 22}" y="${cy - 15}" width="44" height="30" rx="6" fill="none" stroke="var(--ring)" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.55"/>`;
  }

  // Monospace nameplate below circle
  out += `<rect x="${cx - 38}" y="152" width="76" height="24" rx="5" fill="var(--soft)"/>`;
  out += `<text x="${cx}" y="168.5" text-anchor="middle" class="op-mono" font-size="13" font-weight="500" fill="var(--ink)">counter</text>`;

  if (req1Done) out += askChip(108, 49, 1, false);
  if (req2Done) out += askChip(108, 115, 1, false);

  if (req1 > 0 && req1 < 1) {
    const pt = cubicAt(...D_REQ1, ease(req1));
    out += askChip(pt.x, pt.y, 1, true);
  }
  if (req2 > 0 && req2 < 1) {
    const pt = cubicAt(...D_REQ2, ease(req2));
    out += askChip(pt.x, pt.y, 1, true);
  }

  if (rep1 > 0 && rep1 < 1) {
    const pt = cubicAt(...D_REP1, ease(rep1));
    out += replyPill(pt.x, pt.y, "1", { filled: true });
  }
  if (rep2 > 0 && rep2 < 1) {
    const pt = cubicAt(...D_REP2, ease(rep2));
    out += replyPill(pt.x, pt.y, "2", { filled: true });
  }

  if (rep1Done) out += replyPill(442, 53, "1", { filled: false });
  if (rep2Done) out += replyPill(442, 111, "2", { filled: true });

  return out;
}

const FIGURES = [
  { render: renderWorker, box: "0 0 490 116" },
  { render: renderDatabase, box: "0 0 490 116" },
  { render: renderDurableObject, box: "0 0 490 184" },
];

// The finished drawings as markup, for the build.
export const stills = () =>
  FIGURES.map(({ render, box }) => `<svg viewBox="${box}" aria-hidden="true"><g>${render(DURATION)}</g></svg>`);

export function initOpening({ section, replayBtn, statusEl, isReducedMotion, isGlobalPaused, onReplay }) {
  const groups = [...section.querySelectorAll(".breath-fig > svg > g")];
  const drawn = [];
  let elapsed = 0;
  let playing = false;
  let hasTriggered = false;
  let asked = false; // Replay also plays while the page is paused
  let visible = false;
  let senderAlpha = 1;
  let frame = 0;
  let last = 0;

  const beat = () => BEATS.findLast((b) => elapsed >= b.at);

  function draw() {
    FIGURES.forEach(({ render }, i) => {
      const markup = render(elapsed);
      if (drawn[i] === markup) return;
      drawn[i] = markup;
      groups[i].innerHTML = markup;
      if (i === 0) paintSender();
    });
    statusEl.dataset.count = beat().count;
  }

  function say(text) {
    if (statusEl.textContent !== text) statusEl.textContent = text;
  }

  const sender = () => groups[0].querySelector("[data-first-person]");
  function paintSender() {
    sender().style.opacity = senderAlpha;
  }

  function showFinal() {
    cancelAnimationFrame(frame);
    frame = 0;
    playing = false;
    elapsed = DURATION;
    draw();
    say(SUMMARY);
  }

  function play() {
    if (isReducedMotion()) return showFinal();
    elapsed = 0;
    playing = true;
    draw();
    say("");
    run();
  }

  function tick(now) {
    frame = 0;
    // A frame can carry a time from just before run() read the clock.
    elapsed = Math.min(DURATION, elapsed + Math.max(0, Math.min(50, now - last)) / PACE);
    last = now;
    draw();
    say(beat().say);
    if (elapsed === DURATION) playing = false;
    run();
  }

  function run() {
    const may = playing && visible && !document.hidden && (asked || !isGlobalPaused());
    if (!may) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  replayBtn.hidden = false;
  replayBtn.addEventListener("click", () => {
    hasTriggered = true;
    asked = true;
    onReplay();
    play();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(section.querySelector(".breaths"));
  document.addEventListener("visibilitychange", run);

  if (isReducedMotion()) showFinal();
  else draw();

  return {
    getState: () => ({ count: beat().count, done: elapsed === DURATION }),
    triggerOnce() {
      if (hasTriggered) return;
      hasTriggered = true;
      if (isGlobalPaused()) showFinal();
      else play();
    },
    syncMotion() {
      if (isReducedMotion()) showFinal();
      else if (isGlobalPaused()) {
        asked = false;
        if (hasTriggered) showFinal();
      } else run();
    },
    getFirstSenderScreenPos() {
      const box = sender().getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2, r: box.width / 2 };
    },
    setFirstSenderAlpha(alpha) {
      if (Math.abs(senderAlpha - alpha) <= 0.005) return;
      senderAlpha = alpha;
      paintSender();
    },
  };
}

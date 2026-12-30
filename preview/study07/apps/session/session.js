import { STAGE_BOX, clamp01, sCircle, sLine, sRect, smoothstep } from "../../draw.js";

export const INK = "var(--ink)";
export const INV = "var(--inv)";
export const MID = "var(--mid)";
export const RING = "var(--ring)";
export const SOFT = "var(--soft)";
export const SUB = "var(--sub)";
export const BG = "var(--bg)";
export const BLUE = "var(--blue)";
export const RED = "var(--red)";

export const path = (d, { fill = "none", stroke = "none", sw = 1.4 } = {}) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Each object owns the record inside its circle, as in the opening drawing.
export const sessionDisc = (x, y, r) =>
  sCircle(x, y, r, { fill: INK }) + sCircle(x, y, r - 7, { stroke: INV, sw: 1, opacity: 0.26 });

export function deviceMark(kind, x, y, awake) {
  const shell = awake ? INK : BG;
  const detail = awake ? INV : RING;
  const caseStyle = { fill: shell, stroke: INK, sw: 1.5, rx: 3 };
  let mark;
  if (kind === "laptop") {
    mark = sRect(-15, -12, 30, 20, caseStyle)
      + path("M-15 8h30l5 4h-40z", { fill: shell, stroke: INK })
      + sLine(-8, -5, 6, -5, { stroke: detail }) + sLine(-8, 0, 3, 0, { stroke: detail });
  } else if (kind === "keys") {
    mark = sRect(-20, -11, 40, 22, caseStyle) + sRect(-15, -6, 12, 12, { fill: detail, rx: 1 })
      + [0, 1, 2].map((i) => sLine(2, -4 + i * 4, 13, -4 + i * 4, { stroke: detail, dash: "2 2" })).join("");
  } else {
    const w = kind === "tablet" ? 29 : 16;
    mark = sRect(-w / 2, -13, w, 26, caseStyle)
      + sRect(2 - w / 2, -10, w - 4, 17, { fill: "none", stroke: detail, sw: 1, rx: 1 })
      + sCircle(0, 10, 0.85, { fill: detail });
  }
  return `<g transform="translate(${x} ${y})">${mark}</g>`;
}

const SVG_NS = "http://www.w3.org/2000/svg";

export function packet(from, to, p, color = BLUE) {
  const t = smoothstep(p);
  return sCircle(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t,
    4, { fill: color, opacity: Math.min(1, p * 8, (1 - p) * 8) });
}

export function pulse(x, y, radius, p, color = BLUE) {
  return sCircle(x, y, radius + 8 * p, { stroke: color, sw: 1.8, opacity: 1 - p });
}

// Mount owns only a disposable overlay. A frame never advances the event list.
export function mountSession(stage, { reducedMotion = false, clock } = {}, view, draw, motion) {
  const win = stage.ownerDocument.defaultView;
  const ticks = clock ?? (typeof win?.requestAnimationFrame === "function" ? {
    now: () => win.performance.now(),
    raf: (f) => win.requestAnimationFrame(f),
    cancelRaf: (id) => win.cancelAnimationFrame(id),
  } : null);
  const make = (tag) => stage.ownerDocument.createElementNS(SVG_NS, tag);
  const svg = make("svg");
  svg.setAttribute("viewBox", STAGE_BOX);
  svg.setAttribute("role", "img");
  svg.classList.add("app-stage-svg");
  stage.append(svg);
  let destroyed = false;
  let paint = null;
  let overlay = null;
  let frame = null;
  let generation = 0;
  function cancel() {
    generation++;
    if (frame !== null) ticks.cancelRaf(frame);
    frame = null;
    overlay?.remove();
    overlay = null;
  }
  return {
    show(events, newest, _ui) {
      if (destroyed) return;
      const interrupted = frame !== null;
      cancel();
      const state = view(events);
      const { markup, label } = draw(state);
      if (paint !== markup) {
        svg.innerHTML = markup;
        paint = markup;
      }
      svg.setAttribute("aria-label", label);
      const event = Array.isArray(newest) ? newest.at(-1) : newest;
      if (!event || !ticks || interrupted || reducedMotion || state.last?.index !== events.length - 1) return;
      const tail = events.at(-1);
      if (!tail || (event !== tail && (event.id == null || event.id !== tail.id))) return;
      const effect = motion(state);
      if (!effect) return;
      overlay = make("g");
      overlay.setAttribute("aria-hidden", "true");
      overlay.setAttribute("data-session-motion", "");
      svg.append(overlay);
      const start = ticks.now();
      const current = generation;
      function tick(now) {
        if (destroyed || current !== generation) return;
        const progress = clamp01((now - start) / effect.ms);
        if (progress === 1) { cancel(); return; }
        overlay.innerHTML = effect.draw(progress);
        frame = ticks.raf(tick);
      }
      tick(start);
    },
    destroy() {
      destroyed = true;
      cancel();
      svg.remove();
    },
  };
}

// The gallery deduplicates transport events. Direct replay must agree with it.
export function replay(events, state, apply) {
  const seen = new Set();
  for (const [index, event] of events.entries()) {
    if (event.id != null) {
      if (seen.has(event.id)) continue;
      seen.add(event.id);
    }
    const outcome = apply(state, event);
    if (outcome) state.last = { ...outcome, index };
  }
  return state;
}

export const seed = () => [];

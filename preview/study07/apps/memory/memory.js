import { STAGE_BOX, clamp01, sCircle, smoothstep } from "../../draw.js";

export const INK = "var(--ink)";
export const INV = "var(--inv)";
export const MID = "var(--mid)";
export const DIM = "var(--dim)";
export const RING = "var(--ring)";
export const SOFT = "var(--soft)";
export const SUB = "var(--sub)";
export const BG = "var(--bg)";
export const BLUE = "var(--blue)";
export const RED = "var(--red)";

export const path = (d, { fill = "none", stroke = "none", sw = 1.5, dash = "", opacity = 1 } = {}) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ""}${opacity < 1 ? ` opacity="${opacity.toFixed(3)}"` : ""}/>`;

export function packet(from, to, p, color = BLUE) {
  const t = smoothstep(p);
  return sCircle(
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    4.2,
    { fill: color, opacity: Math.min(1, p * 8, (1 - p) * 8) },
  );
}

export function pulse(x, y, radius, p, color = BLUE) {
  return sCircle(x, y, radius + 10 * p, { stroke: color, sw: 1.8, opacity: 1 - p });
}

export function replay(events, initial, apply) {
  const seen = new Set();
  for (const [index, event] of events.entries()) {
    if (event.id != null) {
      if (seen.has(event.id)) continue;
      seen.add(event.id);
    }
    const outcome = apply(initial, event);
    if (outcome) initial.last = { ...outcome, index };
  }
  return initial;
}

const SVG_NS = "http://www.w3.org/2000/svg";

// Mounts a stage SVG with disposable motion overlay. Jumping (newest === null),
// interruption, and reducedMotion all settle directly to the derived state.
export function mountMemory(stage, { reducedMotion = false, clock } = {}, view, draw, motion) {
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
  let shown = -1;
  let overlay = null;
  let frame = null;
  let generation = 0;

  function cancel() {
    generation += 1;
    if (frame !== null) ticks.cancelRaf(frame);
    frame = null;
    overlay?.remove();
    overlay = null;
  }

  return {
    show(events, newest, ui) {
      if (destroyed) return;
      // A repeated message changes nothing, not even a movement still under way.
      if (ui?.lastDuplicateId != null && events.length === shown) return;
      shown = events.length;
      const interrupted = frame !== null;
      cancel();
      const state = view(events, { ...ui, lastDuplicateId: null }); // the sentence below tells of repeats
      const { markup, label } = draw(state, ui);
      if (paint !== markup) {
        svg.innerHTML = markup;
        paint = markup;
      }
      svg.setAttribute("aria-label", label);
      const event = Array.isArray(newest) ? newest.at(-1) : newest;
      if (!event || !ticks || interrupted || reducedMotion || state.last?.index !== events.length - 1) return;
      const tail = events.at(-1);
      if (!tail || (event !== tail && (event.id == null || event.id !== tail.id))) return;
      const effect = motion?.(state);
      if (!effect) return;
      overlay = make("g");
      overlay.setAttribute("aria-hidden", "true");
      overlay.setAttribute("data-memory-motion", "");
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

export const seed = () => [];

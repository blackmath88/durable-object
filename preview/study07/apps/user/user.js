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

// Quiet two-voice Web Audio duet scheduled strictly on the audio clock.
// Starts only after a press, silences on mute, Reset, pagehide, and destroy.
const DUET_HZ = [220, 246.94, 293.66, 329.63, 392.0, 440.0];

export function createDuetAudio(win) {
  let ctx = null;
  const active = new Set();

  function stopAll() {
    for (const v of active) {
      v.osc.onended = null;
      try { v.osc.stop(); } catch { /* already stopped */ }
      try { v.osc.disconnect(); } catch { /* ignore */ }
      try { v.gain.disconnect(); } catch { /* ignore */ }
    }
    active.clear();
  }

  function ensure() {
    const AudioCtx = win?.AudioContext || win?.webkitAudioContext || globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try { ctx = new AudioCtx(); } catch { return null; }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function scheduleVoice(audio, hz, type, when, peak, length) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain).connect(audio.destination);
    const voice = { osc, gain };
    active.add(voice);
    osc.onended = () => {
      osc.onended = null;
      try { osc.disconnect(); gain.disconnect(); } catch { /* ignore */ }
      active.delete(voice);
    };
    osc.start(when);
    osc.stop(when + length + 0.02);
  }

  function playDuet(keptStep, todayStep) {
    const audio = ensure();
    if (!audio) return false;
    stopAll();
    const at = audio.currentTime + 0.01;
    const hzKept = DUET_HZ[((keptStep % DUET_HZ.length) + DUET_HZ.length) % DUET_HZ.length];
    const hzToday = DUET_HZ[((todayStep % DUET_HZ.length) + DUET_HZ.length) % DUET_HZ.length];
    // Left voice ("yesterday, kept"): warm triangle; right voice ("today, running"): clear sine slightly staggered.
    scheduleVoice(audio, hzKept, "triangle", at, 0.09, 0.36);
    scheduleVoice(audio, hzToday, "sine", at + 0.09, 0.085, 0.38);
    return true;
  }

  function destroy() {
    stopAll();
    if (ctx && ctx.state !== "closed" && typeof ctx.close === "function") {
      ctx.close().catch(() => {});
    }
    ctx = null;
  }

  return { playDuet, stopAll, destroy };
}

const SVG_NS = "http://www.w3.org/2000/svg";

export function mountUser(stage, { reducedMotion = false, clock } = {}, view, draw, motion, hooks = {}) {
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

  const onPageHide = () => hooks.onSilence?.();
  win?.addEventListener?.("pagehide", onPageHide);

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
      if (!event || ui?.muted) {
        hooks.onSilence?.();
      }
      if (!event || state.last?.index !== events.length - 1) return;
      const tail = events.at(-1);
      if (!tail || (event !== tail && (event.id == null || event.id !== tail.id))) return;
      if (!ui?.muted) {
        hooks.onPress?.(state, ui);
      }
      if (!ticks || interrupted || reducedMotion) return;
      const effect = motion?.(state);
      if (!effect) return;
      overlay = make("g");
      overlay.setAttribute("aria-hidden", "true");
      overlay.setAttribute("data-user-motion", "");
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
      win?.removeEventListener?.("pagehide", onPageHide);
      hooks.onDestroy?.();
      svg.remove();
    },
  };
}

export const seed = () => [];

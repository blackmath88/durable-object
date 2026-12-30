import { STAGE_BOX, clamp01, defaultClock } from "../../draw.js";
import { deriveBus, busReport } from "./bus.js";
import { createVoices } from "./voices.js";

export function mountBus(stage, { reducedMotion = false, clock = defaultClock() } = {}, drawing, movement) {
  const svg = stage.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", STAGE_BOX);
  svg.setAttribute("role", "img");
  svg.classList.add("app-stage-svg");
  stage.append(svg);
  const win = stage.ownerDocument.defaultView;
  const voices = createVoices(win);
  win?.addEventListener("pagehide", voices.silence);
  let destroyed = false, raf = null;
  const stopMotion = () => {
    if (raf === null) return false;
    clock.cancelRaf(raf);
    raf = null;
    return true;
  };
  let prior = [], state = deriveBus(prior);
  const same = (a, b) => a && b && (a.id == null || b.id == null ? a === b : a.id === b.id);
  return {
    show(events, newest, ui) {
      if (destroyed) return;
      const interrupted = stopMotion();
      const last = deriveBus(events);
      const added = Array.isArray(newest) ? newest : newest ? [newest] : [];
      const unchanged = events.length === prior.length && prior.every((event, i) => same(event, events[i]));
      const sequential = added.length > 0 && events.length === prior.length + added.length &&
        prior.every((event, i) => same(event, events[i])) &&
        added.every((event, i) => same(event, events[prior.length + i]));
      if ((!newest && !unchanged) || ui?.muted) voices.silence();
      else if (sequential) {
        let before = state;
        for (let i = prior.length; i < events.length; i++) {
          const after = i === events.length - 1 ? last : deriveBus(events.slice(0, i + 1));
          if (after.last?.event === events[i] && before.last?.event !== events[i]) voices.apply(before, after);
          before = after;
        }
      } else if (!unchanged) {
        voices.silence();
      }
      const animate = !interrupted && !reducedMotion && sequential && last.last &&
        state.last?.event !== last.last.event && added.some((e) => same(e, last.last.event));
      prior = events.slice();
      state = last;
      const base = drawing(last, ui);
      svg.innerHTML = base;
      svg.setAttribute("aria-label", `${busReport(last)} ${last.held ? "Key held." : "No key held."} ` +
        `Filter saved at ${last.saved.filter}%. ${last.silent ? "Speaker disconnected; silent." : "Speaker has its own clock."}`);
      if (animate) {
        const start = clock.now();
        const inFlight = drawing(last, ui, true);
        const frame = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / 420);
          svg.innerHTML = t < 1 ? inFlight + movement(last, t) : base;
          raf = t < 1 ? clock.raf(frame) : null;
        };
        frame(start);
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopMotion();
      win?.removeEventListener("pagehide", voices.silence);
      voices.destroy();
      svg.remove();
    },
  };
}

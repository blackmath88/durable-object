import { thumbSvg } from "../draw.js";
import { BG, BLUE, INK, INV, MID, RED, RING, SOFT, SUB, mountSession, packet, path, pulse, replay, seed } from "./session/session.js";

export { BG, BLUE, INK, INV, MID, RED, RING, SOFT, SUB, packet, path, pulse };

export const reduce = (events, initial, apply) => replay(events, { ...initial, last: null }, (s, e) => {
  const result = apply(s, e.type, e);
  return result ? { kind: e.type, ...result } : null;
});

export const press = (label, type, disabled = false, details = {}) =>
  ({ label, disabled, event: () => ({ type, ...details }) });

export const flight = (from, to, color = BLUE, ms = 360) => ({ ms, draw: (p) => packet(from, to, p, color) });
export const ripple = (x, y, radius, color = MID) => ({ ms: 310, draw: (p) => pulse(x, y, radius, p, color) });

export function simulation({ example, slug, title, line, use, derive, describe, buttons, draw, thumb, rule, motion, audio }) {
  const list = `${example}:${slug}`;
  function view(events) {
    const state = derive(events);
    return { ...state, report: describe(state) };
  }
  return {
    kind: "simulation", list, seed, slug, title, line, use,
    view, draw, rule,
    controls(events) {
      return buttons(view(events)).map((c, i) => ({
        ...c, primary: i === 0,
        event: () => ({ id: `${list}/${events.length + 1}`, ...c.event() }),
      }));
    },
    report(events, ui) {
      return ui?.lastDuplicateId != null
        ? "That message arrived twice, so its second copy changed nothing."
        : view(events).report;
    },
    thumb: () => thumbSvg(thumb),
    ...(audio ? {
      defaultUi: { muted: false },
      options: (ui) => [{ label: "Mute", active: Boolean(ui?.muted), patch: { muted: !ui?.muted } }],
    } : {}),
    mount(stage, settings) {
      const picture = mountSession(stage, settings, view, draw, motion ?? (() => null));
      const speaker = audio?.(stage.ownerDocument.defaultView);
      let destroyed = false;
      let drawn = false;
      let sounded = null;
      return {
        show(events, newest, ui) {
          if (destroyed) return;
          if (ui?.lastDuplicateId != null) {
            if (!drawn) { picture.show(events, null, ui); drawn = true; }
            return;
          }
          picture.show(events, newest, ui);
          drawn = true;
          if (!speaker) return;
          if (!newest || ui?.muted) speaker.silence();
          if (!events.length) sounded = null;
          if (ui?.muted || !newest) return;
          const tail = events.at(-1), e = Array.isArray(newest) ? newest.at(-1) : newest;
          if (!tail || !e || (e !== tail && (e.id == null || e.id !== tail.id))) return;
          const state = view(events);
          if (state.last?.index !== events.length - 1 || (tail.id ?? tail) === sounded) return;
          sounded = tail.id ?? tail;
          speaker.play(state);
        },
        destroy() {
          if (destroyed) return;
          destroyed = true;
          speaker?.destroy();
          picture.destroy();
        },
      };
    },
  };
}

// Application 1: One place left (Use it, Local simulation)
// Shares the `counter:main` event list with `turntable`.

import { seedCounterMain } from "../../events.js";
import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
  tLine,
  sCircle,
  sLine,
  sRect,
  sText,
  sArrowHead,
  sNameplate,
  easeOut,
  clamp01,
  defaultClock,
} from "../../draw.js";

export const CAPACITY = 16;

// Pure projection from the shared append-only event list.
export function deriveNightclub(events) {
  let inside = 0;
  let turnedAway = 0;
  let lastAction = null;

  let i = 0;
  while (i < events.length) {
    const ev = events[i];
    if (ev.type === "leave") {
      if (inside > 0) {
        inside -= 1;
        lastAction = { kind: "leave", actor: ev.actor || "door", inside };
      }
      i += 1;
      continue;
    }

    if (ev.type === "admit" || ev.type === "tap") {
      // Check for a concurrent pair ("Both at once") sharing a batch ID.
      const next = events[i + 1];
      const isPair =
        ev.batch &&
        next &&
        next.batch === ev.batch &&
        (next.type === "admit" || next.type === "tap");

      if (isPair) {
        const rule = ev.rule || "atomic";
        if (rule === "external-wait") {
          // Both requests check `inside < CAPACITY` while the first awaits an outside ID service.
          const saw = inside;
          if (saw < CAPACITY) {
            inside += 2;
            lastAction = {
              kind: "race-both-in",
              saw,
              inside,
              actors: [ev.actor || "A", next.actor || "B"],
              rule,
            };
          } else {
            turnedAway += 2;
            lastAction = {
              kind: "both-refused",
              inside,
              actors: [ev.actor || "A", next.actor || "B"],
              rule,
            };
          }
        } else {
          // Atomic: check and count together. First runs to completion before second checks.
          let aIn = false;
          let bIn = false;
          if (inside < CAPACITY) {
            inside += 1;
            aIn = true;
          } else {
            turnedAway += 1;
          }
          if (inside < CAPACITY) {
            inside += 1;
            bIn = true;
          } else {
            turnedAway += 1;
          }
          lastAction = {
            kind: aIn && bIn ? "both-in" : aIn || bIn ? "split" : "both-refused",
            admitted: aIn ? ev.actor || "A" : bIn ? next.actor || "B" : null,
            refused: !aIn ? ev.actor || "A" : !bIn ? next.actor || "B" : null,
            inside,
            rule,
          };
        }
        i += 2;
        continue;
      }

      // Single request (from Door A, Door B, or Turntable tap)
      if (inside < CAPACITY) {
        inside += 1;
        lastAction = {
          kind: "admitted",
          actor: ev.actor || "A",
          source: ev.type,
          inside,
        };
      } else {
        turnedAway += 1;
        lastAction = {
          kind: "refused",
          actor: ev.actor || "A",
          source: ev.type,
          inside,
        };
      }
      i += 1;
      continue;
    }

    i += 1;
  }

  return {
    inside,
    capacity: CAPACITY,
    free: Math.max(0, CAPACITY - inside),
    over: inside > CAPACITY,
    turnedAway,
    totalEvents: events.length,
    lastAction,
  };
}

let batchSeq = 0;

export default {
  slug: "nightclub",
  title: "One place left",
  line: "Two doors share a room for 16. Send both requests at once and compare the rules.",
  use: "use",
  kind: "simulation",
  list: "counter:main",
  seed: seedCounterMain,
  defaultUi: { rule: "atomic" },

  // Square thumbnail: two doors converging on a solid central room, one blue guest arriving.
  thumb() {
    return thumbSvg(
      tLine(9, 22, 14, 22, { stroke: "currentColor", sw: 1.4, opacity: 0.45 }) +
        tLine(30, 22, 35, 22, { stroke: "currentColor", sw: 1.4, opacity: 0.45 }) +
        tCircle(6, 22, 2.5, { fill: "currentColor" }) +
        tCircle(38, 22, 2.5, { fill: "currentColor" }) +
        tCircle(22, 22, 8.5, { fill: "currentColor" }) +
        tCircle(13, 22, 2.8, { fill: "var(--blue)" }),
    );
  },

  options(ui) {
    const rule = ui?.rule || "atomic";
    return [
      {
        label: "Check and count together",
        active: rule === "atomic",
        patch: { rule: "atomic" },
      },
      {
        label: "Wait for outside ID service",
        active: rule === "external-wait",
        patch: { rule: "external-wait" },
      },
    ];
  },

  controls(events, ui) {
    const state = deriveNightclub(events);
    const rule = ui?.rule || "atomic";
    return [
      {
        label: "Both at once",
        primary: true,
        event: () => {
          batchSeq += 1;
          const batch = `both-${batchSeq}`;
          return [
            { id: `${batch}-A`, type: "admit", actor: "A", rule, batch },
            { id: `${batch}-B`, type: "admit", actor: "B", rule, batch },
          ];
        },
      },
      {
        label: "Door A",
        event: () => ({ type: "admit", actor: "A", rule }),
      },
      {
        label: "Door B",
        event: () => ({ type: "admit", actor: "B", rule }),
      },
      {
        label: "Let one out",
        disabled: state.inside === 0,
        event: () => ({ type: "leave", actor: "door" }),
      },
    ];
  },

  report(events, ui) {
    const s = deriveNightclub(events);
    const rule = ui?.rule || "atomic";
    const last = s.lastAction;

    if (!last || (events.length === 15 && last.actor === "seed")) {
      return `${s.inside} of ${CAPACITY} inside. One place left.`;
    }
    if (last.kind === "race-both-in") {
      return `Both doors saw ${last.saw} while waiting on the ID service, so both entered (${s.inside} inside). An object handles other requests while it waits for something outside.`;
    }
    if (last.kind === "split") {
      return `Door ${last.admitted} took the last place (${s.inside} inside) and Door ${last.refused} was turned away. While an object only waits for its own storage, others wait too.`;
    }
    if (last.kind === "both-in") {
      return `Both doors entered in order. ${s.inside} of ${CAPACITY} inside.`;
    }
    if (last.kind === "both-refused") {
      return `Room full at ${s.inside}. Both doors were turned away (${s.turnedAway} refused).`;
    }
    if (last.kind === "admitted") {
      if (last.source === "tap") {
        return `A turntable tap also counted here: ${s.inside} of ${CAPACITY} inside.`;
      }
      return `Door ${last.actor} admitted one. ${s.inside} of ${CAPACITY} inside${s.free === 0 ? ", full." : `, ${s.free} free.`}`;
    }
    if (last.kind === "refused") {
      return `Full at ${s.inside}. Door ${last.actor} was turned away (${s.turnedAway} refused).`;
    }
    if (last.kind === "leave") {
      return `One left. ${s.inside} of ${CAPACITY} inside, ${s.free} ${s.free === 1 ? "place" : "places"} free.${rule === "external-wait" ? " External ID wait is on." : ""}`;
    }
    return `${s.inside} of ${CAPACITY} inside.`;
  },

  rule(_events, ui) {
    if ((ui?.rule || "atomic") === "external-wait") {
      return (
        `if (this.count < 16) {\n` +
        `  await idService.verify(guest); // another request slips in here\n` +
        `  this.count += 1;\n` +
        `  await this.ctx.storage.put("count", this.count);\n` +
        `}`
      );
    }
    return (
      `const count = (await this.ctx.storage.get("count")) ?? 0;\n` +
      `if (count < 16) await this.ctx.storage.put("count", count + 1);`
    );
  },

  mount(stage, { reducedMotion = false, clock = defaultClock() } = {}) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", STAGE_BOX);
    svg.setAttribute("role", "img");
    svg.classList.add("app-stage-svg");
    stage.append(svg);

    let rafId = 0;
    let destroyed = false;

    function cancelAnim() {
      if (rafId) {
        clock.cancelRaf(rafId);
        rafId = 0;
      }
    }

    function renderFrame(events, ui, progress, animated) {
      const s = deriveNightclub(events);
      const rule = ui?.rule || "atomic";
      const p = clamp01(progress);
      const ep = easeOut(p);

      const cx = 280;
      const cy = 200;
      const R = 64;
      const doorAX = 76;
      const doorBX = 484;

      let out = "";

      // Capacity bar of 16 slots across top (y = 54), plus overflow slot if 17
      const totalSlots = Math.max(CAPACITY, s.inside);
      const stepX = 24;
      const rowW = (totalSlots - 1) * stepX;
      const startX = cx - rowW / 2;
      for (let i = 0; i < totalSlots; i++) {
        const x = startX + i * stepX;
        const isOverflow = i >= CAPACITY;
        const filled = i < s.inside;
        const fill = isOverflow ? "var(--red)" : filled ? "var(--blue)" : "none";
        const stroke = isOverflow ? "var(--red)" : filled ? "var(--blue)" : "var(--ring)";
        out += sCircle(x, 54, 6.5, { fill, stroke, sw: 1.4 });
      }
      out += sText(cx, 82, s.over ? `${s.inside} / ${CAPACITY} over capacity` : `${s.inside} / ${CAPACITY} inside`, {
        size: 13,
        weight: 500,
        fill: s.over ? "var(--red)" : "var(--mid)",
      });

      // Links from Door A and Door B to central Durable Object room
      out += sLine(doorAX + 14, cy, cx - R - 10, cy, { stroke: "var(--ring)", sw: 1.35 });
      out += sArrowHead(cx - R - 10, cy, 0, "var(--ring)");
      out += sLine(doorBX - 14, cy, cx + R + 10, cy, { stroke: "var(--ring)", sw: 1.35 });
      out += sArrowHead(cx + R + 10, cy, 180, "var(--ring)");

      // Optional outside ID service box above-right when external-wait rule is active
      if (rule === "external-wait") {
        const idX = 434;
        const idY = 122;
        out += sLine(cx + 46, cy - 44, idX - 44, idY + 14, { stroke: "var(--ring)", sw: 1.25, dash: "4 3" });
        out += sRect(idX - 54, idY - 16, 108, 32, { rx: 8, fill: "var(--bg)", stroke: "var(--ring)", sw: 1.35 });
        out += sText(idX, idY + 4.5, "ID service", { size: 13, weight: 500, fill: "var(--mid)" });
      }

      // Central room circle (the Counter Durable Object)
      out += sCircle(cx, cy, R, {
        fill: "var(--ink)",
        stroke: s.over ? "var(--red)" : "var(--ink)",
        sw: s.over ? 3 : 1.8,
      });

      // Pulse ring on arrival while animating
      if (animated && p > 0 && p < 1) {
        const pulseR = R + 6 + 18 * ep;
        const pulseColor = s.lastAction?.kind === "refused" || s.lastAction?.kind === "both-refused" || s.over
          ? "var(--red)"
          : "var(--blue)";
        out += sCircle(cx, cy, pulseR, { stroke: pulseColor, sw: 2, opacity: 1 - ep });
      }

      // Count inside the room
      out += sText(cx, cy + 6, String(s.inside), { size: 34, weight: 600, fill: "var(--inv)" });
      out += sText(cx, cy + 28, "inside", { size: 13, weight: 400, fill: "var(--inv)", opacity: 0.8 });

      // Nameplate matching opening.js
      out += sNameplate(cx, cy + R + 24, "room:main");

      // Door A and Door B callers (matching opening.js person circles)
      out += sCircle(doorAX, cy, 8, { fill: "var(--ink)" });
      out += sText(doorAX, cy + 28, "Door A", { size: 13, weight: 500, fill: "var(--mid)" });

      out += sCircle(doorBX, cy, 8, { fill: "var(--ink)" });
      out += sText(doorBX, cy + 28, "Door B", { size: 13, weight: 500, fill: "var(--mid)" });

      // Travelling message dots during animation (or final refusal mark at rest)
      const last = s.lastAction;
      if (animated && p < 1 && last) {
        const travel = (fromX, toX, color) => {
          const x = fromX + (toX - fromX) * ep;
          return sCircle(x, cy, 7.5, { fill: color });
        };
        if (last.kind === "admitted") {
          const from = last.actor === "B" ? doorBX - 12 : doorAX + 12;
          const to = last.actor === "B" ? cx + R : cx - R;
          out += travel(from, to, "var(--blue)");
        } else if (last.kind === "refused") {
          const from = last.actor === "B" ? doorBX - 12 : doorAX + 12;
          const bounce = last.actor === "B" ? cx + R + 26 : cx - R - 26;
          out += travel(from, bounce, "var(--red)");
        } else if (last.kind === "split") {
          // A arrives blue, B bounces red
          out += travel(doorAX + 12, cx - R, "var(--blue)");
          out += travel(doorBX - 12, cx + R + 26, "var(--red)");
        } else if (last.kind === "race-both-in" || last.kind === "both-in") {
          out += travel(doorAX + 12, cx - R, "var(--blue)");
          out += travel(doorBX - 12, cx + R, "var(--blue)");
        } else if (last.kind === "both-refused") {
          out += travel(doorAX + 12, cx - R - 26, "var(--red)");
          out += travel(doorBX - 12, cx + R + 26, "var(--red)");
        }
      }

      // Quiet footer status line inside stage (well below nameplate at y = 348)
      const footer =
        s.turnedAway > 0
          ? `${s.turnedAway} turned away`
          : s.over
            ? "17 inside — over capacity"
            : s.free === 0
              ? "Full"
              : `${s.free} ${s.free === 1 ? "place" : "places"} free`;
      out += sText(cx, 352, footer, {
        size: 14,
        weight: 500,
        fill: s.over || s.turnedAway > 0 ? "var(--red)" : "var(--mid)",
      });

      svg.innerHTML = out;
      svg.setAttribute("aria-label", `One place left. ${s.inside} of ${CAPACITY} inside. ${footer}.`);
    }

    return {
      show(events, newest, ui = { rule: "atomic" }) {
        if (destroyed) return;
        cancelAnim();
        if (!newest || reducedMotion) {
          renderFrame(events, ui, 1, false);
          return;
        }
        const duration = 340;
        const start = clock.now();
        const step = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          renderFrame(events, ui, t, t < 1);
          if (t < 1) {
            rafId = clock.raf(step);
          } else {
            rafId = 0;
          }
        };
        renderFrame(events, ui, 0, true);
        rafId = clock.raf(step);
      },
      destroy() {
        destroyed = true;
        cancelAnim();
        svg.remove();
      },
    };
  },
};

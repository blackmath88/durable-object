// Application 2: A turntable with no motor (Bend it, Local simulation)
// Shares the `counter:main` event list with `nightclub`.
// Every request advances a 16-groove record: step = count % 16.

import { seedCounterMain } from "../../events.js";
import { deriveNightclub } from "./nightclub.js";
import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
  tLine,
  sCircle,
  sLine,
  sRect,
  sText,
  easeOut,
  clamp01,
  defaultClock,
} from "../../draw.js";

export const GROOVES = 16;

// Pure projection from the shared append-only event list.
// A record has no capacity, so requests the venue turned away still count here.
export function deriveTurntable(events) {
  const requests = events.filter((e) => e.type === "tap" || e.type === "admit");
  const count = requests.length;
  const step = count % GROOVES;
  const last = requests.at(-1) || null;
  const played = requests.filter((e) => e.actor === "A" || e.actor === "B");
  const venueRefusedCount = deriveNightclub(events).turnedAway;

  return {
    count,
    step,
    lastActor: last && (last.actor === "A" || last.actor === "B") ? last.actor : null,
    lastEvent: last,
    riff: played.slice(-12), // last 12 player pushes in accepted order
    venueRefusedCount,
  };
}

export default {
  slug: "turntable",
  title: "A turntable with no motor",
  line: "Every tap pushes a 16-groove record by one step. Two players share one order.",
  use: "bend",
  kind: "simulation",
  list: "counter:main",
  seed: seedCounterMain,
  defaultUi: { muted: false },

  // Square thumbnail: off-center vinyl record + diagonal tonearm with blue stylus tip.
  // Strictly currentColor and var(--blue) only.
  thumb() {
    return thumbSvg(
      tCircle(19, 23, 12.5, { stroke: "currentColor", sw: 2.2 }) +
        tCircle(19, 23, 8.2, { stroke: "currentColor", sw: 1.1, opacity: 0.45 }) +
        tCircle(19, 23, 3.2, { stroke: "currentColor", sw: 1.5 }) +
        tCircle(36, 9, 2.2, { fill: "currentColor" }) +
        tLine(36, 9, 27, 22, { stroke: "var(--blue)", sw: 2 }) +
        tCircle(27, 22, 2.2, { fill: "var(--blue)" }),
    );
  },

  options(ui) {
    const muted = Boolean(ui?.muted);
    return [
      {
        label: muted ? "Sound: muted" : "Sound: on",
        active: !muted,
        patch: { muted: !muted },
      },
    ];
  },

  controls(_events, _ui) {
    return [
      {
        label: "Push · Player A",
        primary: true,
        event: () => ({ type: "tap", actor: "A" }),
      },
      {
        label: "Push · Player B",
        event: () => ({ type: "tap", actor: "B" }),
      },
    ];
  },

  report(events) {
    const s = deriveTurntable(events);
    if (!s.lastActor) {
      return `Count ${s.count} puts the needle on groove ${s.step}. The object gives both players one order, not one moment.`;
    }
    const extra =
      s.venueRefusedCount > 0
        ? " A record has no capacity, so requests the venue turned away still count here."
        : " The object gives both players one order, not one moment.";
    return `Player ${s.lastActor} pushed count ${s.count} to groove ${s.step}.${extra}`;
  },

  rule() {
    return (
      `const count = ((await this.ctx.storage.get("count")) ?? 0) + 1;\n` +
      `await this.ctx.storage.put("count", count);\n` +
      `const step = count % 16;`
    );
  },

  mount(stage, { reducedMotion = false, sound = null, clock = defaultClock() } = {}) {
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

    function renderFrame(events, progress, animated) {
      const s = deriveTurntable(events);
      const p = clamp01(progress);
      // Heavy platter feel: smooth ease-out from previous groove angle to current groove angle
      const ep = easeOut(p);
      const angleStep = (Math.PI * 2) / GROOVES;
      const offsetAngle = animated ? -angleStep * (1 - ep) : 0;

      const cx = 266;
      const cy = 184;
      const R = 118;

      let out = "";

      // Player A and Player B callers on the left (continuity with Counter & Nightclub)
      const pX = 68;
      const pAY = 144;
      const pBY = 224;
      const lastIsA = s.lastActor === "A";
      const lastIsB = s.lastActor === "B";

      out += sLine(pX + 12, pAY, cx - R - 8, cy - 26, {
        stroke: lastIsA ? "var(--blue)" : "var(--ring)",
        sw: lastIsA ? 1.5 : 1.25,
      });
      out += sLine(pX + 12, pBY, cx - R - 8, cy + 26, {
        stroke: lastIsB ? "var(--blue)" : "var(--ring)",
        sw: lastIsB ? 1.5 : 1.25,
      });

      out += sCircle(pX, pAY, 7, { fill: lastIsA ? "var(--blue)" : "var(--ink)" });
      out += sText(pX, pAY + 22, "Player A", { size: 12.5, weight: 500, fill: "var(--mid)" });

      out += sCircle(pX, pBY, 7, { fill: lastIsB ? "var(--blue)" : "var(--ink)" });
      out += sText(pX, pBY + 22, "Player B", { size: 12.5, weight: 500, fill: "var(--mid)" });

      // Platter disc (the Counter circle becomes the record)
      out += sCircle(cx, cy, R, { fill: "var(--ink)", stroke: "var(--ink)", sw: 1.8 });

      // Concentric vinyl grooves
      for (let g = 0; g < 5; g++) {
        out += sCircle(cx, cy, 46 + g * 12, { stroke: "var(--inv)", sw: 0.8, opacity: 0.2 });
      }

      // 16 groove markers around the rim; active step is highlighted in blue
      for (let i = 0; i < GROOVES; i++) {
        const a = i * angleStep - Math.PI / 2 + offsetAngle;
        const gx = cx + 98 * Math.cos(a);
        const gy = cy + 98 * Math.sin(a);
        const isCurrent = i === s.step;
        out += sCircle(gx, gy, isCurrent ? 7 : 2.8, {
          fill: isCurrent ? "var(--blue)" : "var(--inv)",
          opacity: isCurrent ? 1 : 0.5,
        });
      }

      // Center label & spindle
      out += sCircle(cx, cy, 35, { fill: "var(--bg)", stroke: "var(--ring)", sw: 1.25 });
      out += sText(cx, cy + 8, String(s.step), { size: 24, weight: 600, fill: "var(--ink)", mono: true });
      out += sText(cx, cy - 14, "groove", { size: 10.5, weight: 500, fill: "var(--mid)" });

      // Tonearm pivot on upper-right, needle resting on active groove
      const pivotX = 450;
      const pivotY = 76;
      const activeA = s.step * angleStep - Math.PI / 2 + offsetAngle;
      const needleX = cx + 98 * Math.cos(activeA);
      const needleY = cy + 98 * Math.sin(activeA);
      out += sLine(pivotX, pivotY, needleX, needleY, { stroke: "var(--blue)", sw: 3 });
      out += sCircle(pivotX, pivotY, 9.5, { fill: "var(--sub)", stroke: "var(--ink)", sw: 1.8 });
      out += sCircle(pivotX, pivotY, 3.2, { fill: "var(--ink)" });

      // Travelling blue push from the active player to the platter rim + impulse ring during animation
      if (animated && p > 0 && p < 1) {
        const fromY = lastIsB ? pBY : pAY;
        const toY = lastIsB ? cy + 26 : cy - 26;
        const bx = pX + 12 + (cx - R - pX - 12) * ep;
        const by = fromY + (toY - fromY) * ep;
        out += sCircle(bx, by, 6.5, { fill: "var(--blue)" });
        const impulseR = R + 5 + 12 * ep;
        out += sCircle(cx, cy, impulseR, { stroke: "var(--blue)", sw: 2, opacity: 1 - ep });
      }

      // Right-hand count readout (plain text, no boxes)
      out += sText(474, 166, `count ${s.count}`, { size: 14.5, weight: 600, fill: "var(--ink)", mono: true });
      out += sText(474, 188, `groove ${s.step} / 15`, { size: 12.5, weight: 400, fill: "var(--mid)", mono: true });
      if (s.lastActor) {
        out += sText(474, 212, `last: ${s.lastActor}`, { size: 13, weight: 500, fill: "var(--blue)" });
      }

      // Ordered riff strip along bottom (y = 352): shows who played what in accepted order
      const stripY = 348;
      out += sText(46, stripY + 4, "Order", { size: 12.5, weight: 500, fill: "var(--mid)", anchor: "start" });
      if (s.riff.length === 0) {
        out += sText(104, stripY + 4, "Tap Player A or B to build one ordered riff", {
          size: 13,
          weight: 400,
          fill: "var(--dim)",
          anchor: "start",
        });
      } else {
        s.riff.forEach((ev, idx) => {
          const x = 108 + idx * 34;
          const isB = ev.actor === "B";
          const isNewest = idx === s.riff.length - 1;
          out += sRect(x - 12, stripY - 12, 24, 24, {
            rx: isB ? 12 : 5,
            fill: isNewest ? "var(--blue)" : isB ? "var(--sub)" : "var(--ink)",
            stroke: isNewest ? "var(--blue)" : "var(--ink)",
            sw: 1.4,
          });
          out += sText(x, stripY + 4.5, ev.actor, {
            size: 12,
            weight: 600,
            fill: isNewest ? "var(--on-blue)" : isB ? "var(--ink)" : "var(--inv)",
            mono: true,
          });
        });
      }

      svg.innerHTML = out;
      svg.setAttribute(
        "aria-label",
        `A turntable with no motor. Count ${s.count}, needle on groove ${s.step}.${s.lastActor ? ` Last push by Player ${s.lastActor}.` : ""}`,
      );
    }

    return {
      show(events, newest, ui = { muted: false }) {
        if (destroyed) return;
        cancelAnim();

        const s = deriveTurntable(events);
        // Play sound ONLY on an explicit new tap event, never on initial mount or view switch.
        if (newest && !ui?.muted && sound && typeof sound.playGroove === "function") {
          const latest = Array.isArray(newest) ? newest.at(-1) : newest;
          if (latest && (latest.type === "tap" || latest.type === "admit")) {
            sound.playGroove(s.step, latest.actor || "A");
          }
        }

        if (!newest || reducedMotion) {
          renderFrame(events, 1, false);
          return;
        }
        const duration = 380;
        const start = clock.now();
        const step = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          renderFrame(events, t, t < 1);
          if (t < 1) {
            rafId = clock.raf(step);
          } else {
            rafId = 0;
          }
        };
        renderFrame(events, 0, true);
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

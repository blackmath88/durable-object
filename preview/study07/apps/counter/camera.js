// Application 4: A camera with 24 exposures (Bend it, Local simulation)
// Own event list (`counter:camera`). Several people share one roll; no frame can be taken back.

import {
  STAGE_BOX,
  thumbSvg,
  tRect,
  sCircle,
  sLine,
  sRect,
  sText,
  sNameplate,
  easeOut,
  clamp01,
  defaultClock,
} from "../../draw.js";

export const ROLL_SIZE = 24;
const PHOTOGRAPHERS = ["Ada", "Ben", "Cleo"];

export function seedCameraRoll() {
  return Array.from({ length: 21 }, (_, i) => ({
    id: `frame-${i + 1}`,
    type: "expose",
    by: PHOTOGRAPHERS[i % PHOTOGRAPHERS.length],
  }));
}

export function deriveCamera(events) {
  const exposed = [];
  let lockedClicks = 0;
  let last = null;

  for (const ev of events) {
    if (ev.type !== "expose") continue;
    if (exposed.length < ROLL_SIZE) {
      exposed.push(ev);
      last = { kind: "exposed", frame: exposed.length, by: ev.by || "Ada" };
    } else {
      lockedClicks += 1;
      last = { kind: "locked", frame: ROLL_SIZE, by: ev.by || "Ada" };
    }
  }

  const nextBy = PHOTOGRAPHERS[exposed.length % PHOTOGRAPHERS.length];

  return {
    exposed,
    count: exposed.length,
    remaining: Math.max(0, ROLL_SIZE - exposed.length),
    full: exposed.length >= ROLL_SIZE,
    lockedClicks,
    nextBy,
    last,
  };
}

let frameSeq = 21;

export default {
  slug: "camera",
  title: "A camera with 24 exposures",
  line: "Three people share one 24-frame roll. Once the shutter fires, nobody can take a picture back.",
  use: "bend",
  kind: "simulation",
  list: "counter:camera",
  seed: seedCameraRoll,

  // Square thumbnail: horizontal film strip with sprocket holes, exposed frames, and one blue active frame.
  // Strictly currentColor and var(--blue) only.
  thumb() {
    let sprockets = "";
    for (let i = 0; i < 4; i++) {
      const x = 7 + i * 9;
      sprockets += tRect(x, 10, 4, 2.5, { rx: 0.6, fill: "currentColor", opacity: 0.55 });
      sprockets += tRect(x, 31.5, 4, 2.5, { rx: 0.6, fill: "currentColor", opacity: 0.55 });
    }
    return thumbSvg(
      tRect(4, 14, 36, 16, { rx: 2, stroke: "currentColor", sw: 1.4 }) +
        tRect(7, 17, 7, 10, { rx: 1, fill: "currentColor" }) +
        tRect(16, 17, 7, 10, { rx: 1, fill: "currentColor" }) +
        tRect(25, 17, 7, 10, { rx: 1, fill: "var(--blue)" }) +
        sprockets,
    );
  },

  controls(events) {
    const s = deriveCamera(events);
    return [
      {
        label: s.full ? "Shutter locked (roll finished)" : `Take exposure (${s.nextBy})`,
        primary: true,
        event: () => {
          frameSeq += 1;
          return {
            id: `frame-${frameSeq}`,
            type: "expose",
            by: s.nextBy,
          };
        },
      },
    ];
  },

  report(events) {
    const s = deriveCamera(events);
    if (events.length === 21) {
      return `Frame ${s.count} of ${ROLL_SIZE} exposed. ${s.remaining} frames left on the shared roll; no frame can be undone.`;
    }
    if (s.last?.kind === "locked") {
      return `Roll finished at ${ROLL_SIZE}/${ROLL_SIZE}. The shutter is locked until you load a new roll.`;
    }
    if (s.last?.kind === "exposed") {
      return `${s.last.by} exposed frame ${s.last.frame} of ${ROLL_SIZE}. ${s.remaining === 0 ? "The roll is finished." : `${s.remaining} ${s.remaining === 1 ? "frame" : "frames"} left.`}`;
    }
    return `Frame ${s.count} of ${ROLL_SIZE}.`;
  },

  rule() {
    return (
      `if (frame >= 24) return { ok: false, reason: "roll-finished" };\n` +
      `frame += 1;\n` +
      `await this.ctx.storage.put("frame", frame); // monotonic, no decrement`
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

    function renderFrame(events, progress, animated) {
      const s = deriveCamera(events);
      const p = clamp01(progress);
      const ep = easeOut(p);
      const isLocked = s.last?.kind === "locked";

      const cx = 280;
      const cy = 128;
      const R = 52;

      let out = "";

      // Three photographers at top-left linked to the camera spool (Durable Object)
      const peopleY = [88, 128, 168];
      PHOTOGRAPHERS.forEach((name, idx) => {
        const py = peopleY[idx];
        const isNext = !s.full && s.nextBy === name;
        out += sLine(108, py, cx - R - 10, cy + (idx - 1) * 18, {
          stroke: isNext ? "var(--blue)" : "var(--ring)",
          sw: isNext ? 1.5 : 1.15,
          opacity: isNext ? 1 : 0.65,
        });
        out += sCircle(96, py, 6.5, { fill: isNext ? "var(--blue)" : "var(--ink)" });
        out += sText(78, py + 4.5, name, {
          size: 13,
          weight: isNext ? 600 : 400,
          fill: isNext ? "var(--ink)" : "var(--mid)",
          anchor: "end",
        });
      });

      // Central take-up spool / lens circle (continuity with counter circle)
      out += sCircle(cx, cy, R, {
        fill: "var(--ink)",
        stroke: isLocked ? "var(--red)" : "var(--ink)",
        sw: isLocked ? 2.6 : 1.8,
      });

      // Shutter flash ring while exposing
      if (animated && p > 0 && p < 1) {
        out += sCircle(cx, cy, R + 5 + 14 * ep, {
          stroke: isLocked ? "var(--red)" : "var(--blue)",
          sw: 2,
          opacity: 1 - ep,
        });
      }

      // Aperture blades / inner ring
      out += sCircle(cx, cy, 34, { stroke: "var(--inv)", sw: 1, opacity: 0.28 });
      out += sText(cx, cy + 5, `${s.count}/${ROLL_SIZE}`, { size: 22, weight: 600, fill: "var(--inv)", mono: true });
      out += sNameplate(cx, cy + R + 24, "roll:24");

      // 24-frame film strip (2 rows of 12 frames) at y = 248 and y = 304
      const cols = 12;
      const cellW = 34;
      const cellH = 28;
      const gapX = 6;
      const rowW = cols * cellW + (cols - 1) * gapX;
      const startX = cx - rowW / 2;

      for (let i = 0; i < ROLL_SIZE; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const x = startX + col * (cellW + gapX);
        const y = 246 + row * 48;
        const ev = s.exposed[i];
        const isExposed = Boolean(ev);
        const isNewest = i === s.count - 1 && events.length > 21 && !isLocked;

        // Top & bottom sprocket ticks
        out += sRect(x + cellW / 2 - 4, y - 6, 8, 3, { rx: 1, fill: "var(--ring)", opacity: 0.5 });
        out += sRect(x + cellW / 2 - 4, y + cellH + 3, 8, 3, { rx: 1, fill: "var(--ring)", opacity: 0.5 });

        out += sRect(x, y, cellW, cellH, {
          rx: 3,
          fill: isNewest ? "var(--blue)" : isExposed ? "var(--ink)" : "var(--bg)",
          stroke: isNewest ? "var(--blue)" : isExposed ? "var(--ink)" : "var(--ring)",
          sw: 1.25,
        });

        out += sText(x + cellW / 2, y + 18, isExposed ? ev.by[0] : String(i + 1), {
          size: 11,
          weight: isExposed ? 600 : 400,
          fill: isNewest ? "var(--on-blue)" : isExposed ? "var(--inv)" : "var(--dim)",
          mono: true,
        });
      }

      // Bottom status line (y = 368)
      const footer = isLocked
        ? "Roll finished — shutter locked"
        : s.full
          ? "24 of 24 exposed — no frames left"
          : `${s.remaining} ${s.remaining === 1 ? "exposure" : "exposures"} left · next: ${s.nextBy}`;
      out += sText(cx, 368, footer, {
        size: 13.5,
        weight: 500,
        fill: isLocked ? "var(--red)" : "var(--mid)",
      });

      svg.innerHTML = out;
      svg.setAttribute("aria-label", `A camera with 24 exposures. ${s.count} of ${ROLL_SIZE} exposed. ${footer}.`);
    }

    return {
      show(events, newest) {
        if (destroyed) return;
        cancelAnim();
        if (!newest || reducedMotion) {
          renderFrame(events, 1, false);
          return;
        }
        const duration = 260;
        const start = clock.now();
        const step = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          renderFrame(events, t, t < 1);
          if (t < 1) rafId = clock.raf(step);
          else rafId = 0;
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

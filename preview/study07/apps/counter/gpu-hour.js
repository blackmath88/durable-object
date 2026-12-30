// Application 3: The last GPU hour (Use it, Local simulation)
// Own event list (`counter:gpu`). Finite 60-minute budget with idempotent job IDs.

import {
  STAGE_BOX,
  thumbSvg,
  tLine,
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

export const BUDGET_MIN = 60;
export const JOB_MIN = 10;

export function seedGpuHour() {
  return [
    { id: "job-01", type: "claim", minutes: 10, team: "eval" },
    { id: "job-02", type: "claim", minutes: 10, team: "eval" },
    { id: "job-03", type: "claim", minutes: 10, team: "train" },
    { id: "job-04", type: "claim", minutes: 10, team: "train" },
    { id: "job-05", type: "claim", minutes: 10, team: "serve" },
  ];
}

export function deriveGpuHour(events) {
  let used = 0;
  let refused = 0;
  const accepted = [];
  let last = null;

  for (const ev of events) {
    if (ev.type !== "claim") continue;
    const mins = ev.minutes ?? JOB_MIN;
    if (used + mins <= BUDGET_MIN) {
      used += mins;
      accepted.push(ev);
      last = { kind: "claimed", id: ev.id, minutes: mins, remaining: BUDGET_MIN - used };
    } else {
      refused += 1;
      last = { kind: "refused", id: ev.id, minutes: mins, remaining: BUDGET_MIN - used };
    }
  }

  return {
    used,
    budget: BUDGET_MIN,
    remaining: Math.max(0, BUDGET_MIN - used),
    accepted,
    refused,
    last,
  };
}

export default {
  slug: "gpu-hour",
  title: "The last GPU hour",
  line: "One 60-minute budget shared across a team. The final 10-minute job claims the stop; retries cannot double-charge.",
  use: "use",
  kind: "simulation",
  list: "counter:gpu",
  seed: seedGpuHour,

  // Square thumbnail: horizontal segmented meter bar with a blue remaining block and right stop-mark.
  // Strictly currentColor and var(--blue) only.
  thumb() {
    return thumbSvg(
      tRect(5, 16, 6, 12, { rx: 1.5, fill: "currentColor" }) +
        tRect(13, 16, 6, 12, { rx: 1.5, fill: "currentColor" }) +
        tRect(21, 16, 6, 12, { rx: 1.5, fill: "currentColor" }) +
        tRect(29, 16, 6, 12, { rx: 1.5, fill: "var(--blue)" }) +
        tLine(39, 12, 39, 32, { stroke: "currentColor", sw: 1.8 }),
    );
  },

  controls(events) {
    const s = deriveGpuHour(events);
    const lastClaim = s.accepted.at(-1);
    return [
      {
        label: `Claim ${JOB_MIN} min`,
        primary: true,
        event: () => {
          return {
            id: `job-${String(events.length + 1).padStart(2, "0")}`,
            type: "claim",
            minutes: JOB_MIN,
            team: "run",
          };
        },
      },
      {
        label: lastClaim ? `Retry ${lastClaim.id}` : "Retry last job",
        disabled: !lastClaim,
        event: () => (lastClaim ? { ...lastClaim } : null),
      },
    ];
  },

  report(events, ui) {
    const s = deriveGpuHour(events);
    if (ui?.lastDuplicateId) {
      return `Receipt ${ui.lastDuplicateId} was already recorded, so retrying it charged 0 min (${s.used}/${BUDGET_MIN} min used).`;
    }
    if (events.length === 5) {
      return `${s.used} of ${BUDGET_MIN} GPU minutes used. One ${JOB_MIN}-minute slot remains.`;
    }
    if (s.last?.kind === "claimed") {
      return `${s.last.id} claimed ${s.last.minutes} min (${s.used}/${BUDGET_MIN} min used, ${s.remaining} min left).`;
    }
    if (s.last?.kind === "refused") {
      return `Budget spent at ${s.used}/${BUDGET_MIN} min. ${s.last.id} was refused (${s.refused} turned away).`;
    }
    return `${s.used} of ${BUDGET_MIN} GPU minutes used.`;
  },

  rule() {
    return (
      `if (seen.has(jobId)) return { ok: true, duplicate: true };\n` +
      `if (used + mins > 60) return { ok: false };\n` +
      `used += mins; seen.add(jobId);`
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
      const s = deriveGpuHour(events);
      const p = clamp01(progress);
      const ep = easeOut(p);

      const cx = 280;
      const cy = 152;
      const R = 56;
      const isRefused = s.last?.kind === "refused" && !ui?.lastDuplicateId;

      let out = "";

      // Top caller -> Durable Object link
      out += sCircle(96, cy, 7.5, { fill: "var(--ink)" });
      out += sText(96, cy + 24, "Job runner", { size: 13, weight: 500, fill: "var(--mid)" });
      out += sLine(112, cy, cx - R - 10, cy, { stroke: "var(--ring)", sw: 1.35 });

      // Central meter Durable Object (continuity with counter circle)
      out += sCircle(cx, cy, R, {
        fill: "var(--ink)",
        stroke: isRefused ? "var(--red)" : "var(--ink)",
        sw: isRefused ? 2.6 : 1.8,
      });

      // Outer radial progress arc around circle (used / 60)
      const arcR = R + 8;
      const circ = 2 * Math.PI * arcR;
      const frac = Math.min(1, s.used / BUDGET_MIN);
      const dash = circ * frac;
      out += sCircle(cx, cy, arcR, { stroke: "var(--soft)", sw: 3.5 });
      out += `<circle cx="${cx}" cy="${cy}" r="${arcR}" fill="none" stroke="${s.remaining === 0 ? "var(--red)" : "var(--blue)"}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;

      out += sText(cx, cy + 4, `${s.remaining}`, { size: 28, weight: 600, fill: "var(--inv)", mono: true });
      out += sText(cx, cy + 24, "min left", { size: 12, weight: 400, fill: "var(--inv)", opacity: 0.8 });
      out += sNameplate(cx, cy + R + 28, "quota:gpu-1");

      // Travelling job packet during animation
      if (animated && p < 1) {
        const fromX = 112;
        const toX = isRefused ? cx - R - 26 : cx - R;
        const x = fromX + (toX - fromX) * ep;
        out += sCircle(x, cy, 7, { fill: isRefused ? "var(--red)" : "var(--blue)" });
      }

      // 6 ten-minute blocks along bottom (y = 296)
      const blockW = 62;
      const blockH = 26;
      const gap = 10;
      const totalW = 6 * blockW + 5 * gap;
      const startX = cx - totalW / 2;
      const barY = 292;
      const filledBlocks = Math.floor(s.used / JOB_MIN);

      for (let i = 0; i < 6; i++) {
        const x = startX + i * (blockW + gap);
        const claim = s.accepted[i];
        const isFilled = i < filledBlocks;
        const isNewest = isFilled && i === filledBlocks - 1 && !isRefused;
        out += sRect(x, barY, blockW, blockH, {
          rx: 5,
          fill: isNewest ? "var(--blue)" : isFilled ? "var(--ink)" : "var(--bg)",
          stroke: isNewest ? "var(--blue)" : isFilled ? "var(--ink)" : "var(--ring)",
          sw: 1.4,
        });
        out += sText(x + blockW / 2, barY + 17, claim ? claim.id : "10m", {
          size: 11.5,
          weight: 500,
          fill: isNewest ? "var(--on-blue)" : isFilled ? "var(--inv)" : "var(--dim)",
          mono: true,
        });
      }

      // Right-hand hard stop line at 60m
      const stopX = startX + totalW + 10;
      out += sLine(stopX, barY - 6, stopX, barY + blockH + 6, { stroke: "var(--ink)", sw: 2 });
      out += sText(stopX, barY - 12, "60m", { size: 11.5, weight: 500, fill: "var(--mid)", mono: true });

      // Status caption at bottom (y = 354)
      const caption = ui?.lastDuplicateId
        ? `Duplicate ${ui.lastDuplicateId} ignored — 0 min billed`
        : s.refused > 0
          ? `Budget exhausted · ${s.refused} ${s.refused === 1 ? "job" : "jobs"} refused`
          : `${s.used} / ${BUDGET_MIN} min claimed`;
      out += sText(cx, 354, caption, {
        size: 13.5,
        weight: 500,
        fill: isRefused ? "var(--red)" : ui?.lastDuplicateId ? "var(--blue)" : "var(--mid)",
      });

      svg.innerHTML = out;
      svg.setAttribute("aria-label", `The last GPU hour. ${s.used} of ${BUDGET_MIN} minutes used. ${caption}.`);
    }

    return {
      show(events, newest, ui = {}) {
        if (destroyed) return;
        cancelAnim();
        if (!newest || reducedMotion) {
          renderFrame(events, ui, 1, false);
          return;
        }
        const duration = 320;
        const start = clock.now();
        const step = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          renderFrame(events, ui, t, t < 1);
          if (t < 1) rafId = clock.raf(step);
          else rafId = 0;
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

// Application 1 for timers: Three trays (Use it, Local simulation)
// Three prints need different bath times, and one object has one alarm.
// A fourth that finishes first makes the single hand jump.
// After a late wake everything overdue comes out in order and the rest stays.
// Draw trays and one clock hand. No camera, no film, no red lamp.

import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
  tLine,
  tRect,
  sCircle,
  sLine,
  sRect,
  sText,
  clamp01,
  easeOut,
  defaultClock,
} from "../../draw.js";
import {
  THREE_TRAYS_LIST,
  THREE_TRAYS_RULE,
  seedThreeTrays,
  deriveThreeTrays,
} from "./model.js";

function clockAngle(seconds) {
  // Map 0..120s around a 360-degree dial starting at 12 o'clock (-90 deg)
  return ((seconds % 120) / 120) * Math.PI * 2 - Math.PI / 2;
}

export function drawThreeTrays(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const last = s.last;

  let out = "";

  // 1. Wall-mounted single-hand darkroom timer on the upper-left (cx=128, cy=104, r=58)
  const cx = 128;
  const cy = 104;
  const r = 56;
  // Square chamfered timer housing behind the circular face
  out += sRect(cx - 64, cy - 64, 128, 128, { rx: 10, fill: "var(--sub)", stroke: "var(--ink)", sw: 1.8 });
  out += sCircle(cx, cy, r, { fill: "var(--bg)", stroke: "var(--ink)", sw: 1.6 });

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const inner = i % 3 === 0 ? r - 11 : r - 7;
    out += sLine(
      cx + Math.cos(a) * inner,
      cy + Math.sin(a) * inner,
      cx + Math.cos(a) * (r - 2),
      cy + Math.sin(a) * (r - 2),
      { stroke: i % 3 === 0 ? "var(--ink)" : "var(--ring)", sw: i % 3 === 0 ? 1.8 : 1.1 },
    );
  }

  for (const row of s.trays) {
    const a = clockAngle(row.dueAt);
    const isEarliest = row.dueAt === s.alarmAt;
    out += sCircle(cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15), isEarliest ? 4 : 2.8, {
      fill: isEarliest ? "var(--blue)" : "var(--ink)",
    });
  }

  // Short current-time indicator
  const nowAngle = clockAngle(s.now);
  out += sLine(cx, cy, cx + Math.cos(nowAngle) * 20, cy + Math.sin(nowAngle) * 20, {
    stroke: "var(--ring)",
    sw: 2,
  });

  // Single alarm hand
  if (s.alarmAt !== null) {
    let handTarget = s.alarmAt;
    if (animated && p < 1 && last?.kind === "add-quick" && last.prevAlarm !== null) {
      handTarget = last.prevAlarm + (s.alarmAt - last.prevAlarm) * ep;
    }
    const ha = clockAngle(handTarget);
    out += sLine(cx, cy, cx + Math.cos(ha) * (r - 16), cy + Math.sin(ha) * (r - 16), {
      stroke: "var(--blue)",
      sw: 2.8,
    });
  }
  out += sCircle(cx, cy, 4.5, { fill: "var(--ink)" });

  // 2. Drying wire with clipped finished prints on the upper-right (no camera, no film, no red lamp)
  out += `<path d="M 228 66 Q 374 80 520 66" fill="none" stroke="var(--ink)" stroke-width="1.4"/>`;
  const hung = s.lifted.slice(0, 4);
  hung.forEach((row, idx) => {
    const hx = 266 + idx * 66;
    const hy = 72 + (idx === 1 || idx === 2 ? 3 : 0);
    const drop = animated && p < 1 && (last?.kind === "wake" || last?.kind === "late-wake")
      ? 24 * (1 - ep)
      : 0;
    // Wooden clothespin clip
    out += sRect(hx - 3, hy - 7, 6, 12, { rx: 1, fill: "var(--ink)" });
    // Hanging monochrome print
    out += sRect(hx - 20, hy + 5 + drop, 40, 50, { rx: 1.5, fill: "var(--bg)", stroke: "var(--ink)", sw: 1.5 });
    out += sRect(hx - 15, hy + 10 + drop, 30, 34, { rx: 1, fill: "var(--ink)" });
    out += `<path d="M ${hx - 13} ${hy + 38 + drop} L ${hx - 3} ${hy + 25 + drop} L ${hx + 5} ${hy + 33 + drop} L ${hx + 13} ${hy + 27 + drop} L ${hx + 13} ${hy + 42 + drop} L ${hx - 13} ${hy + 42 + drop} Z" fill="var(--inv)" opacity="0.8"/>`;
  });

  // 3. Long wet-bench ledge + four 3/4-perspective enamel developing trays
  out += sLine(28, 306, 532, 306, { stroke: "var(--ink)", sw: 1.6 });
  out += sLine(28, 311, 532, 311, { stroke: "var(--line)", sw: 1.2 });

  const trayXs = [36, 162, 288, 414];
  const trayY = 216;
  const trayW = 110;
  const trayH = 84;
  const bySlot = new Map(s.trays.map((t) => [t.tray, t]));

  for (let slot = 0; slot < 4; slot++) {
    const x = trayXs[slot];
    const item = bySlot.get(slot);
    const isEarliest = item && item.dueAt === s.alarmAt;
    const stroke = isEarliest ? "var(--blue)" : "var(--ink)";

    // 3/4 perspective enamel tray: wide rolled upper lip tapering to narrower base
    const topRim = `M ${x} ${trayY + 12} L ${x + 12} ${trayY} L ${x + trayW - 12} ${trayY} L ${x + trayW} ${trayY + 12} L ${x + trayW - 8} ${trayY + trayH} L ${x + 8} ${trayY + trayH} Z`;
    out += `<path d="${topRim}" fill="${item ? "var(--sub)" : "var(--bg)"}" stroke="${stroke}" stroke-width="${isEarliest ? 2 : 1.5}"${item ? "" : ' stroke-dasharray="4 3"'} stroke-linejoin="round"/>`;
    // Inner bath floor trapezoid
    const innerFloor = `M ${x + 13} ${trayY + 12} L ${x + trayW - 13} ${trayY + 12} L ${x + trayW - 16} ${trayY + trayH - 12} L ${x + 16} ${trayY + trayH - 12} Z`;
    out += `<path d="${innerFloor}" fill="none" stroke="var(--line)" stroke-width="1.1"/>`;

    if (item) {
      const liftY = animated && p < 1 && last?.kind === "add-quick" && last.row.id === item.id
        ? -18 * (1 - ep)
        : 0;
      // Submerged print sheet tilted gently inside the bath
      out += `<path d="M ${x + 24} ${trayY + 20 + liftY} L ${x + trayW - 22} ${trayY + 18 + liftY} L ${x + trayW - 26} ${trayY + 62 + liftY} L ${x + 20} ${trayY + 64 + liftY} Z" fill="var(--ink)"/>`;
      out += `<path d="M ${x + 28} ${trayY + 52 + liftY} L ${x + 48} ${trayY + 34 + liftY} L ${x + 64} ${trayY + 46 + liftY} L ${x + 80} ${trayY + 38 + liftY} L ${x + 82} ${trayY + 56 + liftY} L ${x + 26} ${trayY + 56 + liftY} Z" fill="var(--inv)" opacity="0.82"/>`;
      // Liquid meniscus wave across bath
      out += `<path d="M ${x + 16} ${trayY + 68} Q ${x + trayW * 0.35} ${trayY + 64} ${x + trayW * 0.55} ${trayY + 68} T ${x + trayW - 16} ${trayY + 68}" fill="none" stroke="${isEarliest ? "var(--blue)" : "var(--ring)"}" stroke-width="1.3"/>`;

      // Resting bamboo/steel print tongs poised on the rim of the earliest tray!
      if (isEarliest) {
        out += `<path d="M ${x + trayW - 14} ${trayY - 12} L ${x + trayW - 26} ${trayY + 18} M ${x + trayW - 8} ${trayY - 10} L ${x + trayW - 20} ${trayY + 20}" fill="none" stroke="var(--blue)" stroke-width="1.8" stroke-linecap="round"/>`;
      }
    }
  }

  // Labels (3 crisp short labels, all >= 13 units, non-overlapping)
  const dialLabel = s.alarmAt !== null ? `Alarm at ${s.alarmAt}s` : "No alarm set";
  out += sText(cx, 26, dialLabel, {
    size: 14,
    weight: 600,
    fill: s.alarmAt !== null ? "var(--blue)" : "var(--mid)",
    mono: true,
  });

  const liftedText = s.lifted.length > 0
    ? `Lifted in order: ${s.lifted.map((l) => l.name.replace("Print ", "")).join(" → ")}`
    : `${s.trays.length} ${s.trays.length === 1 ? "print" : "prints"} soaking · t=${s.now}s`;
  out += sText(280, 338, liftedText, {
    size: 14,
    weight: 550,
    fill: "var(--ink)",
  });

  const subText = s.trays.length > 0
    ? `Due: ${s.trays.slice().sort((a, b) => a.dueAt - b.dueAt).map((t) => `${t.name.replace("Print ", "")} ${t.dueAt}s`).join(" · ")}`
    : "All trays empty · set 3 prints";
  out += sText(280, 368, subText, {
    size: 13.5,
    weight: 500,
    fill: "var(--mid)",
  });

  const aria = `Three trays. ${dialLabel}. ${liftedText}. ${subText}.`;
  return { markup: out, aria };
}

export function threeTraysReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate request ${ui.lastDuplicateId} was already recorded and changed nothing.`;
  }
  const s = deriveThreeTrays(events);
  const last = s.last;
  if (!last) {
    return "Three prints sit in their baths with different finish times; the single alarm hand points to the earliest one (40s).";
  }
  if (last.kind === "add-quick") {
    if (last.jumped) {
      return `${last.row.name} needs only until ${last.row.dueAt}s, so the single alarm hand jumped earlier from ${last.prevAlarm}s to ${last.alarmAt}s.`;
    }
    return `${last.row.name} entered a tray for ${last.row.dueAt}s; the single alarm hand stays on ${last.alarmAt}s.`;
  }
  if (last.kind === "wake") {
    const names = last.lifted.map((p) => p.name).join(", ");
    const nextNote = last.alarmAt !== null ? `and re-armed for ${last.alarmAt}s.` : "and left the alarm idle.";
    return `The alarm woke on time, lifted ${names}, ${nextNote}`;
  }
  if (last.kind === "late-wake") {
    const names = last.lifted.map((p) => `${p.name} (${p.dueAt}s)`).join(", ");
    const restNote = last.remaining > 0 ? `${last.remaining} still soaking until ${last.alarmAt}s` : "none left soaking";
    return `A late wake (+${last.lateBy}s) lifted every overdue print in order (${names}), leaving ${restNote}; a late alarm must clear everything that is due.`;
  }
  if (last.kind === "refill") {
    return `Laid ${last.added.length} fresh prints in the trays and aimed the single alarm hand at ${last.alarmAt}s.`;
  }
  return "One alarm hand tracks the earliest print across all trays.";
}

export function threeTraysControls(events) {
  const s = deriveThreeTrays(events);
  const hasPrints = s.trays.length > 0;
  const full = s.trays.length >= 4;
  return [
    {
      label: "Add quick print",
      primary: hasPrints && s.trays.length === 3,
      disabled: full,
      event: () => ({ type: "add-quick" }),
    },
    {
      label: "Wake late (+45s)",
      primary: hasPrints && s.trays.length === 4,
      disabled: !hasPrints,
      event: () => ({ type: "wake", lateBy: 45 }),
    },
    {
      label: "Wake on time",
      primary: hasPrints && s.trays.length < 3,
      disabled: !hasPrints,
      event: () => ({ type: "wake", lateBy: 0 }),
    },
    {
      label: "Set 3 prints",
      primary: !hasPrints,
      disabled: s.trays.length >= 3,
      event: () => ({ type: "refill" }),
    },
  ];
}

export default {
  slug: "three-trays",
  title: "Three trays",
  line: "Three prints need different bath times, but the object has one clock hand. Drop a quicker print in and watch it jump.",
  use: "use",
  kind: "simulation",
  list: THREE_TRAYS_LIST,
  seed: seedThreeTrays,
  defaultUi: {},

  // Thumbnail: circular dial with blue hand above three shallow trays.
  thumb() {
    return thumbSvg(
      tCircle(22, 13, 9, { stroke: "currentColor", sw: 1.6 }) +
      tLine(22, 13, 27, 9, { stroke: "var(--blue)", sw: 2 }) +
      tRect(4, 28, 10, 8, { rx: 1.5, fill: "currentColor" }) +
      tRect(17, 28, 10, 8, { rx: 1.5, stroke: "currentColor", sw: 1.5 }) +
      tRect(30, 28, 10, 8, { rx: 1.5, fill: "currentColor" }),
    );
  },

  options: () => [],
  controls: (events) => threeTraysControls(events),
  report: (events, ui) => threeTraysReport(events, ui),
  rule: () => THREE_TRAYS_RULE,

  mount(stage, { reducedMotion = false, clock = defaultClock() } = {}) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", STAGE_BOX);
    svg.setAttribute("role", "img");
    svg.classList.add("app-stage-svg");
    stage.append(svg);

    let rafId = 0;
    let destroyed = false;

    function cancel() {
      if (rafId) {
        clock.cancelRaf(rafId);
        rafId = 0;
      }
    }

    function paint(state, progress, animated) {
      const { markup, aria } = drawThreeTrays(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveThreeTrays(events);
        if (!newest || reducedMotion || interrupted) {
          paint(state, 1, false);
          return;
        }
        const duration = 380;
        const start = clock.now();
        const tick = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          paint(state, t, t < 1);
          if (t < 1) rafId = clock.raf(tick);
          else rafId = 0;
        };
        paint(state, 0, true);
        rafId = clock.raf(tick);
      },
      destroy() {
        destroyed = true;
        cancel();
        svg.remove();
      },
    };
  },
};

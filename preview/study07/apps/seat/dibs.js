// Application 1 for seat: Dibs (Use it, Local simulation)
// A flea market lamp with a price tag. Whoever's claim is committed first has it for
// five minutes, the other hook comes away empty. When the time is over, the next claim
// finds it free: the check and the claim are one step, no matter whether an alarm has run.
// The visitor is both hands.

import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
  tLine,
  sCircle,
  sLine,
  sRect,
  sText,
  clamp01,
  easeOut,
  defaultClock,
} from "../../draw.js";
import {
  DIBS_LIST,
  DIBS_RULE,
  seedDibs,
  deriveDibs,
} from "./model.js";

function drawHook(side, { active, refused, offset }) {
  // Stylized reaching hook/arm from left or right toward the lamp stem
  const dir = side === "L" ? 1 : -1;
  const baseX = side === "L" ? 56 : 504;
  const y = 216;
  const reach = active ? 182 : refused ? 136 - offset * 18 : 112;
  const tipX = baseX + dir * reach;
  const color = refused ? "var(--red)" : active ? "var(--ink)" : "var(--ring)";
  const sw = active ? 3.2 : 2.2;

  let out = "";
  // Straight forearm reaching in
  out += sLine(baseX, y, tipX - dir * 16, y, { stroke: color, sw });
  // Curved hook / fingers curling around the stem
  const d = side === "L"
    ? `M ${tipX - 16} ${y} C ${tipX - 2} ${y - 16}, ${tipX + 12} ${y - 12}, ${tipX + 8} ${y + 2} C ${tipX + 4} ${y + 14}, ${tipX - 8} ${y + 14}, ${tipX - 14} ${y + 8}`
    : `M ${tipX + 16} ${y} C ${tipX + 2} ${y - 16}, ${tipX - 12} ${y - 12}, ${tipX - 8} ${y + 2} C ${tipX - 4} ${y + 14}, ${tipX + 8} ${y + 14}, ${tipX + 14} ${y + 8}`;
  out += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;

  // Wrist cuff marker
  out += sRect(side === "L" ? 38 : 504, y - 14, 18, 28, {
    rx: 3,
    fill: active ? "var(--ink)" : "var(--bg)",
    stroke: color,
    sw: 1.6,
  });

  if (refused) {
    // Crisp red refusal cross near the empty hook
    const cx = tipX + dir * 14;
    out += sLine(cx - 5, y - 22, cx + 5, y - 12, { stroke: "var(--red)", sw: 1.8 });
    out += sLine(cx + 5, y - 22, cx - 5, y - 12, { stroke: "var(--red)", sw: 1.8 });
  }
  return out;
}

export function drawDibs(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const last = s.last;

  const cx = 280;
  const held = Boolean(s.activeHold);
  const holder = s.activeHold?.holder ?? null;
  const stale = Boolean(s.staleTag);
  const refusedHand = last?.kind === "refuse"
    ? last.hand
    : last?.kind === "race"
      ? last.loser
      : null;

  let out = "";

  // Flea-market table surface line
  out += sLine(120, 314, 440, 314, { stroke: "var(--ring)", sw: 1.6 });

  // Reaching hands/hooks on Left and Right
  out += drawHook("L", {
    active: holder === "L",
    refused: refusedHand === "L",
    offset: animated && p < 1 ? 1 - ep : 0,
  });
  out += drawHook("R", {
    active: holder === "R",
    refused: refusedHand === "R",
    offset: animated && p < 1 ? 1 - ep : 0,
  });

  // Large flea-market table lamp in center (cx=280)
  // 1. Pleated conical lampshade
  const shadeFill = held ? "var(--ink)" : "var(--bg)";
  const shadeStroke = "var(--ink)";
  out += `<path d="M 228 84 L 332 84 L 358 172 L 202 172 Z" fill="${shadeFill}" stroke="${shadeStroke}" stroke-width="2" stroke-linejoin="round"/>`;
  // Pleat ribs on the shade
  const pleatStroke = held ? "var(--inv)" : "var(--line)";
  for (const [tx, bx] of [[248, 232], [268, 260], [292, 300], [312, 328]]) {
    out += sLine(tx, 86, bx, 170, { stroke: pleatStroke, sw: 1.1, opacity: held ? 0.35 : 1 });
  }
  // Finial knob on top
  out += sCircle(cx, 76, 5.5, { fill: "var(--ink)" });

  // 2. Turned lamp stem + weighted base
  out += sRect(cx - 8, 172, 16, 108, { rx: 3, fill: held ? "var(--ink)" : "var(--sub)", stroke: "var(--ink)", sw: 1.7 });
  out += sCircle(cx, 224, 14, { fill: held ? "var(--ink)" : "var(--bg)", stroke: "var(--ink)", sw: 1.7 });
  out += `<path d="M 234 314 Q 238 282 280 282 Q 322 282 326 314 Z" fill="${held ? "var(--ink)" : "var(--sub)"}" stroke="var(--ink)" stroke-width="1.8"/>`;

  // 3. Dangling string price tag hanging off right shade rim
  const tagX = 350;
  const tagY = 172;
  out += `<path d="M ${tagX} ${tagY} Q ${tagX + 14} ${tagY + 18} ${tagX + 8} ${tagY + 38}" fill="none" stroke="var(--ink)" stroke-width="1.3"/>`;
  const tx = tagX + 8;
  const ty = tagY + 38;
  const tagStroke = held ? "var(--blue)" : stale ? "var(--ring)" : "var(--ink)";
  out += `<path d="M ${tx - 24} ${ty + 10} L ${tx} ${ty} L ${tx + 24} ${ty + 10} L ${tx + 24} ${ty + 46} L ${tx - 24} ${ty + 46} Z" fill="var(--bg)" stroke="${tagStroke}" stroke-width="${held ? 1.9 : 1.5}"${stale ? ' stroke-dasharray="4 3"' : ""} stroke-linejoin="round"/>`;
  out += sCircle(tx, ty + 8, 2.2, { fill: tagStroke });

  const tagWord = held
    ? `${holder} · 5m`
    : stale
      ? "expired"
      : "free";
  out += sText(tx, ty + 34, tagWord, {
    size: 13,
    weight: 600,
    fill: held ? "var(--blue)" : stale ? "var(--mid)" : "var(--ink)",
    mono: true,
  });

  // Animated blue commit pulse on the stem when claimed
  if (animated && p < 1 && last && (last.kind === "claim" || last.kind === "expired-claim" || last.kind === "race")) {
    out += sCircle(cx, 224, 16 + 22 * ep, { stroke: "var(--blue)", sw: 2, opacity: 1 - p });
  }

  // Labels (5 total including tagWord, all >= 13 units, non-overlapping)
  out += sText(92, 184, "Left", { size: 14, weight: 600, fill: holder === "L" ? "var(--blue)" : "var(--ink)" });
  out += sText(468, 184, "Right", { size: 14, weight: 600, fill: holder === "R" ? "var(--blue)" : "var(--ink)" });

  const status = held
    ? `Held by ${holder === "L" ? "Left" : "Right"} until t=${s.activeHold.until}m`
    : stale
      ? `Hold expired at t=${s.now}m · no alarm ran`
      : `Lamp free at t=${s.now}m`;
  out += sText(cx, 344, status, {
    size: 14,
    weight: 550,
    fill: held ? "var(--ink)" : stale ? "var(--blue)" : "var(--ink)",
  });

  const foot = stale
    ? "Next claim checks and takes it in one step"
    : "Check and claim commit synchronously in one step";
  out += sText(cx, 372, foot, { size: 13.5, weight: 500, fill: "var(--mid)" });

  const aria = `Dibs. ${status}. Tag reads ${tagWord}. ${foot}.`;
  return { markup: out, aria };
}

export function dibsReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate claim ${ui.lastDuplicateId} was already processed and changed nothing.`;
  }
  const s = deriveDibs(events);
  const last = s.last;
  if (!last) {
    return "The flea-market lamp is free; grab it with either hand for a five-minute hold.";
  }
  const handName = (h) => (h === "L" ? "Left hand" : "Right hand");
  if (last.kind === "claim") {
    return `${handName(last.hand)} claimed the lamp for five minutes (until t=${last.until}m).`;
  }
  if (last.kind === "expired-claim") {
    return `${handName(last.hand)} checked and claimed the lamp in one step after ${handName(last.prevHolder)}'s hold expired, with no alarm needed; expiry is enforced on read-and-write, not by waiting for an alarm.`;
  }
  if (last.kind === "race") {
    return `Both hands grabbed at once: ${handName(last.hand)} committed first for five minutes, and ${handName(last.loser)} came away empty; one object serializes claims, so only one can win.`;
  }
  if (last.kind === "refuse") {
    if (last.sameHand) {
      return `${handName(last.hand)} already holds the lamp for ${last.remaining} more minutes.`;
    }
    return `${handName(last.hand)} came away empty because ${handName(last.holder)} still holds the lamp until t=${s.activeHold.until}m.`;
  }
  if (last.kind === "wait") {
    return `Five minutes passed (t=${last.now}m) and no cleanup alarm ran, yet the hold has expired and the very next claim will find the lamp free.`;
  }
  return "One flea-market lamp, five-minute holds.";
}

export function dibsControls(events) {
  const s = deriveDibs(events);
  const held = Boolean(s.activeHold);
  const holder = s.activeHold?.holder ?? null;
  return [
    {
      label: "Left hand grabs",
      primary: !held && !s.staleTag,
      disabled: false,
      event: () => ({ type: "claim", hand: "L" }),
    },
    {
      label: "Right hand grabs",
      primary: Boolean(s.staleTag) || holder === "L",
      disabled: false,
      event: () => ({ type: "claim", hand: "R" }),
    },
    {
      label: "Let 5 minutes pass",
      primary: held && s.refusals > 0,
      disabled: !held,
      event: () => ({ type: "wait" }),
    },
    {
      label: "Both grab at once",
      disabled: false,
      event: () => ({ type: "race", first: s.claims % 2 === 0 ? "L" : "R" }),
    },
  ];
}

export default {
  slug: "dibs",
  title: "Dibs",
  line: "A flea market lamp with a five-minute hold. Let the hold run out without an alarm and watch the next hand take it in one step.",
  use: "use",
  kind: "simulation",
  list: DIBS_LIST,
  seed: seedDibs,
  defaultUi: {},

  // Thumbnail: conical table lamp with dangling blue price tag and two small opposing hooks.
  thumb() {
    return thumbSvg(
      '<path d="M 15 9 L 29 9 L 33 21 L 11 21 Z" fill="currentColor"/>' +
      tLine(22, 21, 22, 34, { stroke: "currentColor", sw: 2.2 }) +
      tLine(14, 35, 30, 35, { stroke: "currentColor", sw: 2.2 }) +
      tLine(31, 21, 34, 27, { stroke: "var(--blue)", sw: 1.4 }) +
      tCircle(35, 30, 3.2, { fill: "var(--blue)" }) +
      '<path d="M 5 28 L 13 28 Q 16 28 16 25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    );
  },

  options: () => [],
  controls: (events) => dibsControls(events),
  report: (events, ui) => dibsReport(events, ui),
  rule: () => DIBS_RULE,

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
      const { markup, aria } = drawDibs(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveDibs(events);
        if (!newest || reducedMotion || interrupted) {
          paint(state, 1, false);
          return;
        }
        const duration = 360;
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

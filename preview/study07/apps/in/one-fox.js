// Application 1 for in: One fox, three times (Use it, Local simulation)
// At dawn wildlife cameras send events over a bad line and repeat them when no answer comes.
// The same fox arrives three times with the same event id and stands once in the logbook.
// Two shards collect, an alarm sends parcels of at most a hundred.
// A parcel whose receipt got lost is sent again, and the receiver knows it.
// Draw the fox and the logbook. The cameras stay out of the picture.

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
  clamp01,
  easeOut,
  smoothstep,
  defaultClock,
} from "../../draw.js";
import {
  ONE_FOX_LIST,
  ONE_FOX_RULE,
  MAX_BATCH,
  seedOneFox,
  deriveOneFox,
} from "./model.js";

function drawFox(x, y, arrivedCount) {
  const solid = arrivedCount > 0;
  const fill = solid ? "var(--ink)" : "var(--bg)";
  const stroke = "var(--ink)";
  let out = `<g transform="translate(${x} ${y})">`;

  // Subtle dawn horizon line under the fox
  out += sLine(-64, 52, 66, 52, { stroke: "var(--ring)", sw: 1.3 });

  // Echo outlines behind the fox when it has arrived 2 or 3 times over the bad line
  if (arrivedCount >= 2) {
    out += `<path d="M -38 52 L -32 14 L -14 4 L -2 -18 L 6 -36 L 14 -18 L 28 -16 L 44 -4 L 28 6 L 20 26 L 24 52" fill="none" stroke="var(--ring)" stroke-width="1.2" transform="translate(-12 -4)" opacity="0.55"/>`;
  }
  if (arrivedCount >= 3) {
    out += `<path d="M -38 52 L -32 14 L -14 4 L -2 -18 L 6 -36 L 14 -18 L 28 -16 L 44 -4 L 28 6 L 20 26 L 24 52" fill="none" stroke="var(--ring)" stroke-width="1.1" transform="translate(-22 -8)" opacity="0.35"/>`;
  }

  // Main standing fox silhouette (pointed ears, slender snout, bushy tail)
  const body =
    "M -56 38 Q -48 16 -28 24 L -18 14 L -8 6 L 0 -16 L 5 -34 L 12 -18 L 19 -32 L 22 -14 " +
    "L 44 -6 L 28 4 L 20 14 L 23 52 L 15 52 L 11 26 L -8 28 L -14 52 L -22 52 L -19 30 " +
    "Q -42 46 -56 38 Z";
  out += `<path d="${body}" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>`;

  // Crisp eye glint and tail tip when solid
  if (solid) {
    out += sCircle(18, -11, 1.8, { fill: "var(--inv)" });
    out += `<path d="M -54 37 Q -49 30 -42 33 L -45 40 Z" fill="var(--inv)"/>`;
  }

  out += `</g>`;
  return out;
}

function drawLogbook(cx, cy, s) {
  const w = 162;
  const h = 136;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  let out = "";

  // Open two-page field logbook with spine crease and cover edge
  out += sRect(x0 - 4, y0 - 3, w + 8, h + 8, { rx: 4, fill: "var(--ink)" });
  out += sRect(x0, y0, w / 2 - 1, h, { rx: 2, fill: "var(--bg)", stroke: "var(--ink)", sw: 1.2 });
  out += sRect(cx + 1, y0, w / 2 - 1, h, { rx: 2, fill: "var(--bg)", stroke: "var(--ink)", sw: 1.2 });
  out += sLine(cx, y0, cx, y0 + h, { stroke: "var(--ring)", sw: 1.5 });

  // Ruled ledger lines on both pages
  for (let i = 0; i < 6; i++) {
    const ly = y0 + 24 + i * 18;
    out += sLine(x0 + 10, ly, cx - 10, ly, { stroke: "var(--line)", sw: 1 });
    out += sLine(cx + 10, ly, x0 + w - 10, ly, { stroke: "var(--line)", sw: 1 });
  }

  // Left page: fox-14 stands ONCE when logged
  if (s.foxInLogbook) {
    out += sCircle(x0 + 18, y0 + 19, 3.5, { fill: "var(--blue)" });
    out += sText(x0 + 26, y0 + 23, "fox-14", {
      size: 13,
      weight: 600,
      fill: "var(--ink)",
      anchor: "start",
      mono: true,
    });
  }

  // Right page: ink tally strokes for logged dawn tracks
  const strokes = Math.min(18, Math.max(0, s.logbookCount - (s.foxInLogbook ? 1 : 0)));
  for (let i = 0; i < strokes; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const tx = cx + 14 + col * 15;
    const ty = y0 + 20 + row * 18;
    out += sLine(tx, ty - 5, tx + 8, ty - 5, { stroke: "var(--ink)", sw: 1.8 });
  }

  out += sText(cx, y0 + h + 26, s.logbookCount === 0 ? "Logbook empty" : `Logbook: ${s.logbookCount}`, {
    size: 13.5,
    weight: 550,
    fill: "var(--ink)",
  });
  return out;
}

function drawParcelTin(cx, cy, count, { armed, lost }) {
  // Tactile field dispatch tin with tied parcel lid & physical fill gauge (no circle-with-number)
  const w = 68;
  const h = 44;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const active = count > 0;
  const stroke = lost ? "var(--red)" : active ? "var(--ink)" : "var(--ring)";
  let out = "";

  // Tin body + lid overhang
  out += sRect(x0, y0 + 7, w, h - 7, { rx: 3, fill: active ? "var(--ink)" : "var(--bg)", stroke, sw: lost ? 2 : 1.5 });
  out += sRect(x0 - 3, y0, w + 6, 10, { rx: 2, fill: active ? "var(--ink)" : "var(--sub)", stroke, sw: 1.4 });
  // Twine strap tied around the parcel tin
  out += sLine(cx, y0, cx, y0 + h, { stroke: active ? "var(--inv)" : "var(--ring)", sw: 1.3, opacity: active ? 0.65 : 1 });

  // Physical fill-bar gauge across bottom of tin (scaled to 100-item parcel cap)
  if (active) {
    const pct = clamp01(count / MAX_BATCH);
    out += sLine(x0 + 6, y0 + h - 6, x0 + 6 + (w - 12) * pct, y0 + h - 6, {
      stroke: lost ? "var(--red)" : "var(--blue)",
      sw: 2.6,
    });
  }
  // Small alarm tag pinned on lid corner
  if (armed) {
    out += sCircle(x0 + w - 4, y0 + 2, 4.5, { fill: lost ? "var(--red)" : "var(--blue)" });
  }
  return out;
}

export function drawOneFox(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const sp = smoothstep(p);
  const last = s.last;

  const foxX = 112;
  const foxY = 178;
  const tinX = 278;
  const tinYs = [126, 232];
  const bookX = 446;
  const bookY = 182;

  let out = "";

  // Subtle dawn mist arc behind the fox
  out += `<path d="M 38 228 Q 112 214 196 228" fill="none" stroke="var(--line)" stroke-width="1.2"/>`;

  // Dotted paw-print trail from the fox to the two parcel tins, and twine links to the logbook
  for (let i = 0; i < 2; i++) {
    const sy = tinYs[i];
    out += `<path d="M ${foxX + 52} ${foxY + 8} Q 204 ${(foxY + sy) / 2} ${tinX - 40} ${sy}" fill="none" stroke="var(--ring)" stroke-width="1.3" stroke-dasharray="2 5"/>`;
    out += sLine(tinX + 40, sy, bookX - 90, bookY, {
      stroke: s.lostParcel?.shardId === i ? "var(--red)" : "var(--ring)",
      sw: 1.35,
      dash: s.lostParcel?.shardId === i ? "5 4" : "",
    });
  }
  out += sArrowHead(bookX - 92, bookY, 0, s.lostParcel ? "var(--red)" : "var(--ring)");

  // Fox silhouette on the left
  out += drawFox(foxX, foxY, s.foxArrivals);

  // Two field dispatch tins (shards) in the middle
  for (let i = 0; i < 2; i++) {
    out += drawParcelTin(tinX, tinYs[i], s.pending[i], {
      armed: s.alarms[i],
      lost: s.lostParcel?.shardId === i,
    });
  }

  // Open logbook on the right
  out += drawLogbook(bookX, bookY, s);

  // Animated travelling sighting or parcel
  if (animated && p < 1 && last) {
    if (last.kind === "fox") {
      const sy = tinYs[last.shardId];
      const mx = foxX + 52 + (tinX - 40 - (foxX + 52)) * sp;
      const my = foxY + (sy - foxY) * sp;
      out += sCircle(mx, my, 5, { fill: last.inserted ? "var(--blue)" : "var(--ring)" });
    } else if (last.kind === "flushed" || last.kind === "lost-receipt" || last.kind === "retry-ok") {
      const sy = tinYs[last.shardId];
      const mx = tinX + 40 + (bookX - 92 - (tinX + 40)) * sp;
      const my = sy + (bookY - sy) * sp;
      out += sRect(mx - 10, my - 6, 20, 12, { rx: 2, fill: "var(--blue)" });
      if (last.kind === "lost-receipt" && p > 0.55) {
        const rp = (p - 0.55) / 0.45;
        const rx = bookX - 92 - (bookX - 92 - (tinX + 40)) * rp * 0.5;
        out += sCircle(rx, my + 16, 4.5, { fill: "var(--red)", opacity: 1 - rp });
      }
    } else if (last.kind === "burst") {
      for (let i = 0; i < 2; i++) {
        out += sCircle(tinX, tinYs[i], 28 + 16 * ep, {
          stroke: "var(--blue)",
          sw: 1.8,
          opacity: 1 - p,
        });
      }
    }
  }

  // Short labels (total <= 5 including logbook labels, all >= 13 units, non-overlapping)
  const foxLabel = s.foxArrivals === 0 ? "Dawn fox" : `fox-14 ×${s.foxArrivals}`;
  out += sText(foxX, 276, foxLabel, {
    size: 13.5,
    weight: 550,
    fill: "var(--ink)",
    mono: s.foxArrivals > 0,
  });

  const shardLabel = `Waiting: ${s.pending[0]} + ${s.pending[1]}`;
  out += sText(tinX, 294, shardLabel, {
    size: 13.5,
    weight: 550,
    fill: "var(--mid)",
    mono: true,
  });

  const footer = s.lostParcel
    ? `Parcel ${s.lostParcel.parcelId} arrived, but its receipt was lost`
    : s.ignoredRepeats > 0
      ? `${s.ignoredRepeats} ${s.ignoredRepeats === 1 ? "repeat" : "repeats"} ignored · parcels of at most 100`
      : "Two collectors · parcels of at most 100";
  out += sText(280, 368, footer, { size: 13.5, weight: 500, fill: s.lostParcel ? "var(--red)" : "var(--mid)" });

  const aria = `One fox, three times. ${foxLabel}. ${shardLabel}. Logbook has ${s.logbookCount}. ${footer}.`;
  return { markup: out, aria };
}

export function oneFoxReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate request ${ui.lastDuplicateId} was already recorded and changed nothing.`;
  }
  const s = deriveOneFox(events);
  const last = s.last;
  if (!last) {
    return "Two collectors (shards) wait at dawn; send the same fox over the bad line to see it recorded once.";
  }
  if (last.kind === "fox") {
    if (last.inserted) {
      return `fox-14 reached collector ${last.shardId}, was stored, and set the alarm for the next parcel.`;
    }
    return `fox-14 arrived again (${last.arrival} times now); collector ${last.shardId} already has that id, so it still counts once.`;
  }
  if (last.kind === "burst") {
    return `A dawn burst added ${last.added} sightings unevenly, 105 to one collector and 15 to the other; a parcel carries at most ${MAX_BATCH}.`;
  }
  if (last.kind === "flushed") {
    const capNote = last.capped
      ? ` ${last.left} stay for the next alarm, because a parcel holds ${MAX_BATCH}.`
      : "";
    return `Collector ${last.shardId} sent parcel ${last.parcelId} with ${last.size} ${last.size === 1 ? "sighting" : "sightings"} to the logbook.${capNote}`;
  }
  if (last.kind === "lost-receipt") {
    return `Parcel ${last.parcelId} reached the logbook, but its receipt was lost; the collector must send it again, so the logbook has to recognise repeats.`;
  }
  if (last.kind === "retry-ok") {
    return `Collector ${last.shardId} sent parcel ${last.parcelId} again; the logbook knew ${last.size === 1 ? "its id" : `all ${last.size} ids`} and kept each sighting once. Without that check, the repeat would count twice.`;
  }
  return "Two collectors keep each sighting once and send parcels of at most 100.";
}

export function oneFoxControls(events) {
  const s = deriveOneFox(events);
  const canFlush = s.totalPending > 0 || Boolean(s.lostParcel);
  return [
    {
      label: s.foxArrivals < 3 ? `Send fox-14 (${s.foxArrivals}/3)` : "Send fox-14 again",
      primary: s.foxArrivals < 3,
      disabled: false,
      event: () => ({ type: "fox" }),
    },
    {
      label: s.lostParcel ? "Send it again" : "Send a parcel",
      primary: s.foxArrivals >= 3 && canFlush,
      disabled: !canFlush,
      event: () => ({ type: "flush", loseReceipt: false }),
    },
    {
      label: "Send, lose receipt",
      disabled: Boolean(s.lostParcel) || s.totalPending === 0,
      event: () => ({ type: "flush", loseReceipt: true }),
    },
    {
      label: "Dawn burst (+120)",
      primary: s.foxArrivals >= 3 && !canFlush,
      disabled: s.totalPending >= 220,
      event: () => ({ type: "burst" }),
    },
  ];
}

export default {
  slug: "one-fox",
  title: "One fox, three times",
  line: "The same fox arrives three times over a bad line and stands once in the logbook. A parcel holds a hundred.",
  use: "use",
  kind: "simulation",
  list: ONE_FOX_LIST,
  seed: seedOneFox,
  defaultUi: {},

  // Thumbnail: geometric fox silhouette on left, blue packet dot, open book pages on right.
  thumb() {
    return thumbSvg(
      '<path d="M 5 30 L 8 15 L 12 10 L 14 16 L 19 18 L 15 24 L 15 32 L 7 32 Z" fill="currentColor"/>' +
      tCircle(23, 21, 2.5, { fill: "var(--blue)" }) +
      '<path d="M 28 13 L 34 14 L 40 13 L 40 31 L 34 32 L 28 31 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      tLine(34, 14, 34, 32, { stroke: "currentColor", sw: 1.3 }),
    );
  },

  options: () => [],
  controls: (events) => oneFoxControls(events),
  report: (events, ui) => oneFoxReport(events, ui),
  rule: () => ONE_FOX_RULE,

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
      const { markup, aria } = drawOneFox(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveOneFox(events);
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

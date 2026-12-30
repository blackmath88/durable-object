// Application 2 for alarm: A picture of applause (Bend it, Local simulation)
// Twelve seats on a hall floor plan. Starting a clap opens a fixed 10-second exposure.
// A fixed cut-off decides what counts, not when the alarm rings: a late alarm lets nobody in.
// Prints "order of arrival". Never claims to show how sound travels. No camera.

import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
  sCircle,
  sLine,
  sRect,
  sText,
  clamp01,
  easeOut,
  defaultClock,
} from "../../draw.js";

export const APPLAUSE_LIST = "alarm:picture-of-applause";
export const EXPOSURE_WINDOW_S = 10;

// 12 seats in 3 curved hall rows (no camera, pure architectural floor plan)
export const SEATS = Object.freeze([
  // Front row (0..3)
  { id: 0, name: "Front left", x: 148, y: 122 },
  { id: 1, name: "Front center-left", x: 236, y: 110 },
  { id: 2, name: "Front center-right", x: 324, y: 110 },
  { id: 3, name: "Front right", x: 412, y: 122 },
  // Middle row (4..7)
  { id: 4, name: "Side left", x: 130, y: 194 },
  { id: 5, name: "Center", x: 230, y: 180 },
  { id: 6, name: "Center right", x: 330, y: 180 },
  { id: 7, name: "Side right", x: 430, y: 194 },
  // Back row (8..11)
  { id: 8, name: "Back left", x: 152, y: 266 },
  { id: 9, name: "Back center-left", x: 238, y: 254 },
  { id: 10, name: "Back center-right", x: 322, y: 254 },
  { id: 11, name: "Back right", x: 408, y: 266 },
]);

const START_CHOICES = Object.freeze([
  { seat: 0, label: "Front left" },
  { seat: 5, label: "Center" },
  { seat: 11, label: "Back right" },
]);

// Deterministic spread order from any starting seat by Euclidean distance, breaking ties by seat id.
function spreadOrder(startSeat) {
  const origin = SEATS[startSeat] ?? SEATS[0];
  return SEATS
    .map((s) => ({
      id: s.id,
      dist: Math.hypot(s.x - origin.x, s.y - origin.y),
    }))
    .sort((a, b) => (a.dist - b.dist) || (a.id - b.id))
    .map((entry) => entry.id);
}

export const seedApplause = () => [];

export function deriveApplause(events) {
  const seen = new Set();
  let now = 0;
  let exposureNo = 0;
  let phase = "idle"; // "idle" | "collecting" | "overdue" | "printed"
  let startSeat = null;
  let openedAt = null;
  let cutoffAt = null;
  let alarmAt = null;
  let order = [];
  let accepted = []; // [{ seat, at, rank }]
  let refused = []; // [{ seat, at }]
  let printedAt = null;
  let alarmWasLate = false;
  let last = null;

  function nextUnheardSeat() {
    const used = new Set([
      ...accepted.map((a) => a.seat),
      ...refused.map((r) => r.seat),
    ]);
    return order.find((id) => !used.has(id)) ?? null;
  }

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "start") {
      exposureNo += 1;
      now += 1;
      startSeat = SEATS[ev.seat] ? ev.seat : 0;
      openedAt = now;
      cutoffAt = now + EXPOSURE_WINDOW_S;
      alarmAt = cutoffAt;
      order = spreadOrder(startSeat);
      accepted = [{ seat: startSeat, at: now, rank: 1 }];
      refused = [];
      printedAt = null;
      alarmWasLate = false;
      phase = "collecting";
      last = { kind: "start", seat: startSeat, cutoffAt, index };
    } else if (ev.type === "wave" && phase === "collecting") {
      // Up to 3 seats tap within the fixed 10s window
      const added = [];
      for (let i = 0; i < 3; i++) {
        const seat = nextUnheardSeat();
        if (seat === null) break;
        const tapAt = Math.min(cutoffAt, now + 1);
        if (tapAt > cutoffAt) break;
        now = tapAt;
        accepted.push({ seat, at: now, rank: accepted.length + 1 });
        added.push(seat);
      }
      if (added.length > 0) {
        last = { kind: "wave", seats: added, total: accepted.length, index };
      }
    } else if (ev.type === "delay" && phase === "collecting") {
      // Clock moves past cutoff without the alarm firing yet; a late guest taps.
      now = cutoffAt + 2;
      phase = "overdue";
      const lateSeat = nextUnheardSeat();
      if (lateSeat === null) {
        last = { kind: "late-alarm", index }; // everybody was in time: nobody left to refuse
      } else {
        refused.push({ seat: lateSeat, at: now });
        last = { kind: "late-tap", seat: lateSeat, at: now, cutoffAt, index };
      }
    } else if (ev.type === "late-tap" && phase === "overdue") {
      const lateSeat = nextUnheardSeat();
      if (lateSeat === null) continue;
      now += 1;
      refused.push({ seat: lateSeat, at: now });
      last = { kind: "late-tap", seat: lateSeat, at: now, cutoffAt, index };
    } else if (ev.type === "alarm" && (phase === "collecting" || phase === "overdue")) {
      const late = phase === "overdue" || now > cutoffAt;
      now = late ? Math.max(now + 1, cutoffAt + 3) : cutoffAt;
      printedAt = now;
      alarmWasLate = late;
      alarmAt = null;
      phase = "printed";
      last = {
        kind: "print",
        late,
        count: accepted.length,
        refusedCount: refused.length,
        index,
      };
    }
  }

  return {
    now,
    exposureNo,
    phase,
    startSeat,
    openedAt,
    cutoffAt,
    alarmAt,
    accepted: accepted.map((a) => ({ ...a })),
    refused: refused.map((r) => ({ ...r })),
    printedAt,
    alarmWasLate,
    allHeard: accepted.length + refused.length >= SEATS.length,
    allTapped: accepted.length >= SEATS.length,
    last,
  };
}

function drawSeat(x, y, { status, rank, total, isStart, isNewest, ep }) {
  // Architectural seat plan: curved backrest arc + cushion rectangle
  const w = 32;
  const h = 24;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  let out = "";

  if (status === "accepted") {
    const scale = isNewest ? 0.85 + 0.15 * ep : 1;
    // Earlier arrivals are darker/heavier; later arrivals stay clearly dark with inner ring
    const innerR = Math.max(3, 9.5 - ((rank - 1) / Math.max(1, total)) * 5.5);
    out += `<g transform="translate(${x} ${y}) scale(${scale.toFixed(3)})">`;
    out += `<path d="M ${-w / 2} ${-h / 2 + 5} Q 0 ${-h / 2 - 5} ${w / 2} ${-h / 2 + 5} L ${w / 2} ${h / 2} L ${-w / 2} ${h / 2} Z" fill="var(--ink)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>`;
    out += sCircle(0, 2, innerR, { fill: "none", stroke: "var(--inv)", sw: 1.5, opacity: 0.9 });
    if (isStart) {
      out += sCircle(0, 2, 2.8, { fill: "var(--inv)" });
      out += sCircle(0, 0, 22, { fill: "none", stroke: "var(--blue)", sw: 1.4, opacity: 0.85 });
    }
    out += `</g>`;
  } else if (status === "refused") {
    out += `<path d="M ${x0} ${y0 + 5} Q ${x} ${y0 - 5} ${x0 + w} ${y0 + 5} L ${x0 + w} ${y0 + h} L ${x0} ${y0 + h} Z" fill="var(--bg)" stroke="var(--red)" stroke-width="1.8" stroke-linejoin="round"/>`;
    out += sLine(x - 6, y - 3, x + 6, y + 7, { stroke: "var(--red)", sw: 1.6 });
    out += sLine(x + 6, y - 3, x - 6, y + 7, { stroke: "var(--red)", sw: 1.6 });
  } else {
    out += `<path d="M ${x0} ${y0 + 5} Q ${x} ${y0 - 5} ${x0 + w} ${y0 + 5} L ${x0 + w} ${y0 + h} L ${x0} ${y0 + h} Z" fill="var(--bg)" stroke="var(--ring)" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  return out;
}

export function drawApplause(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const last = s.last;
  const acceptedMap = new Map(s.accepted.map((a) => [a.seat, a]));
  const refusedSet = new Set(s.refused.map((r) => r.seat));

  let out = "";

  // Printed exposure sheet frame (solid border when printed, dashed when open)
  const fx = 66;
  const fy = 44;
  const fw = 428;
  const fh = 294;
  out += sRect(fx, fy, fw, fh, {
    rx: 4,
    fill: s.phase === "printed" ? "var(--bg)" : "var(--sub)",
    stroke: s.phase === "printed" ? "var(--ink)" : s.phase === "overdue" ? "var(--red)" : "var(--ring)",
    sw: s.phase === "printed" ? 2.2 : 1.5,
    dash: s.phase === "printed" ? "" : "6 4",
  });

  // Subtle curved row guides on the hall floor plan
  out += `<path d="M 118 128 Q 280 96 442 128" fill="none" stroke="var(--line)" stroke-width="1.1"/>`;
  out += `<path d="M 102 200 Q 280 166 458 200" fill="none" stroke="var(--line)" stroke-width="1.1"/>`;
  out += `<path d="M 122 272 Q 280 240 438 272" fill="none" stroke="var(--line)" stroke-width="1.1"/>`;

  // Continuous thread connecting accepted seats in arrival order
  if (s.accepted.length > 1) {
    const pts = s.accepted.map((a) => SEATS[a.seat]);
    const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
    out += `<path d="${d}" fill="none" stroke="var(--blue)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>`;
  }

  // Draw all 12 seats
  const newestSeats = new Set(
    animated && p < 1
      ? last?.kind === "wave"
        ? last.seats
        : last?.kind === "start" || last?.kind === "late-tap"
          ? [last.seat]
          : []
      : [],
  );

  for (const seat of SEATS) {
    const acc = acceptedMap.get(seat.id);
    const status = acc ? "accepted" : refusedSet.has(seat.id) ? "refused" : "empty";
    out += drawSeat(seat.x, seat.y, {
      status,
      rank: acc?.rank ?? 0,
      total: s.accepted.length,
      isStart: s.startSeat === seat.id,
      isNewest: newestSeats.has(seat.id),
      ep,
    });
  }

  // Animated arrival pulse on newest seat(s)
  if (animated && p < 1 && last) {
    if (last.kind === "start" || last.kind === "wave") {
      const ids = last.kind === "start" ? [last.seat] : last.seats;
      for (const id of ids) {
        const pt = SEATS[id];
        out += sCircle(pt.x, pt.y, 16 + 18 * ep, {
          stroke: "var(--blue)",
          sw: 1.8,
          opacity: 1 - p,
        });
      }
    } else if (last.kind === "late-tap") {
      const pt = SEATS[last.seat];
      out += sCircle(pt.x, pt.y, 16 + 16 * ep, {
        stroke: "var(--red)",
        sw: 2,
        opacity: 1 - p,
      });
    } else if (last.kind === "print") {
      // Crisp exposure flash border settling
      out += sRect(fx + 4, fy + 4, fw - 8, fh - 8, {
        rx: 2,
        fill: "none",
        stroke: "var(--blue)",
        sw: 2.2,
        opacity: 1 - ep,
      });
    }
  }

  // Labels (4 short labels, all >= 13 units, non-overlapping)
  out += sText(280, 30, "order of arrival", {
    size: 14,
    weight: 600,
    fill: "var(--ink)",
    mono: true,
  });

  const statusText = s.phase === "idle"
    ? "Twelve seats · ready"
    : s.phase === "collecting"
      ? `${s.accepted.length} in window · 10s cut-off`
      : s.phase === "overdue"
        ? "Past 10s cut-off · alarm late"
        : `${s.accepted.length} printed${s.refused.length ? ` · ${s.refused.length} past cut-off` : ""}`;
  out += sText(280, 322, statusText, {
    size: 13.5,
    weight: 550,
    fill: s.phase === "overdue" ? "var(--red)" : "var(--ink)",
  });

  const noteText = s.phase === "printed" && s.alarmWasLate
    ? "Late alarm kept the 10s cut-off"
    : "Receipt order only, not sound travel";
  out += sText(280, 368, noteText, {
    size: 13.5,
    weight: 500,
    fill: "var(--mid)",
  });

  const aria = `A picture of applause, order of arrival. ${statusText}. ${noteText}.`;
  return { markup: out, aria };
}

export function applauseReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate tap ${ui.lastDuplicateId} was already recorded and changed nothing.`;
  }
  const s = deriveApplause(events);
  const last = s.last;
  if (!last) {
    return "Twelve seats are quiet; choose where the clap starts to open a fixed ten-second exposure.";
  }
  if (last.kind === "start") {
    return `Clap started at ${SEATS[last.seat].name}, opening a fixed ten-second cut-off and arming one alarm.`;
  }
  if (last.kind === "wave") {
    return `${last.seats.length} more ${last.seats.length === 1 ? "seat" : "seats"} tapped before the cut-off (${last.total} recorded in order of arrival).`;
  }
  if (last.kind === "late-alarm") {
    return "The ten seconds are over and the alarm is late, but all twelve seats were in time.";
  }
  if (last.kind === "late-tap") {
    return `${SEATS[last.seat].name} tapped after the ten-second cut-off and was refused, although the alarm has not rung yet: the cut-off time decides, not the alarm.`;
  }
  if (last.kind === "print") {
    if (last.late) {
      return `The late alarm printed ${last.count} ${last.count === 1 ? "seat" : "seats"} in order of arrival${last.refusedCount ? ` and kept out ${last.refusedCount} late ${last.refusedCount === 1 ? "tap" : "taps"}` : ""}; the exposure shows receipt order, not how sound travels.`;
    }
    return `The alarm printed ${last.count} ${last.count === 1 ? "seat" : "seats"} in order of arrival; it records receipt order, not how sound travels.`;
  }
  return "Twelve seats wait for applause.";
}

export function applauseControls(events, ui) {
  const s = deriveApplause(events);
  const startSeat = START_CHOICES.some((c) => c.seat === ui?.startSeat) ? ui.startSeat : 0;
  const seatLabel = START_CHOICES.find((c) => c.seat === startSeat)?.label ?? "Front left";

  if (s.phase === "idle" || s.phase === "printed") {
    return [
      {
        label: `Start clap (${seatLabel})`,
        primary: true,
        event: () => ({ type: "start", seat: startSeat }),
      },
      {
        label: "Hear more taps",
        disabled: true,
        event: () => ({ type: "wave" }),
      },
      {
        label: "Delay alarm (+3s)",
        disabled: true,
        event: () => ({ type: "delay" }),
      },
      {
        label: "Print exposure",
        disabled: true,
        event: () => ({ type: "alarm" }),
      },
    ];
  }

  if (s.phase === "collecting") {
    return [
      {
        label: "Hear more taps",
        primary: !s.allTapped,
        disabled: s.allTapped,
        event: () => ({ type: "wave" }),
      },
      {
        label: "Delay alarm (+3s)",
        primary: s.allTapped,
        disabled: false,
        event: () => ({ type: "delay" }),
      },
      {
        label: "Print at 10s",
        disabled: false,
        event: () => ({ type: "alarm" }),
      },
    ];
  }

  // phase === "overdue"
  return [
    {
      label: "Ring late alarm",
      primary: true,
      disabled: false,
      event: () => ({ type: "alarm" }),
    },
    {
      label: "Late guest taps",
      disabled: s.allHeard,
      event: () => ({ type: "late-tap" }),
    },
  ];
}

export const APPLAUSE_RULE = `if (cutoff === null) {
  cutoff = now + 10_000;
  await storage.setAlarm(cutoff);
}
if (now > cutoff) return "past cut-off"; // late alarm lets nobody in
taps.push({ seat, rank: taps.length + 1 }); // order of arrival
// in alarm(): print taps recorded at <= cutoff, then clear window`;

export default {
  slug: "picture-of-applause",
  title: "A picture of applause",
  line: "Twelve seats tap when they hear applause. A fixed ten-second cut-off decides who makes the print, even if the alarm is late.",
  use: "bend",
  kind: "simulation",
  list: APPLAUSE_LIST,
  seed: seedApplause,
  defaultUi: { startSeat: 0 },

  // Thumbnail: curved hall rows of seat dots with blue arrival ripple at origin.
  thumb() {
    return thumbSvg(
      tCircle(12, 16, 2.8, { fill: "var(--blue)" }) +
      tCircle(12, 16, 6.5, { stroke: "var(--blue)", sw: 1.3 }) +
      tCircle(23, 14, 2.6, { fill: "currentColor" }) +
      tCircle(34, 17, 2.4, { stroke: "currentColor", sw: 1.4 }) +
      tCircle(15, 28, 2.6, { fill: "currentColor" }) +
      tCircle(26, 27, 2.5, { fill: "currentColor" }) +
      tCircle(36, 29, 2.3, { stroke: "currentColor", sw: 1.4 }),
    );
  },

  options(ui) {
    const activeSeat = START_CHOICES.some((c) => c.seat === ui?.startSeat) ? ui.startSeat : 0;
    return START_CHOICES.map((c) => ({
      label: c.label,
      active: activeSeat === c.seat,
      patch: { startSeat: c.seat },
    }));
  },

  controls: (events, ui) => applauseControls(events, ui),
  report: (events, ui) => applauseReport(events, ui),
  rule: () => APPLAUSE_RULE,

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
      const { markup, aria } = drawApplause(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveApplause(events);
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
          if (t < 1) {
            rafId = clock.raf(tick);
          } else {
            rafId = 0;
          }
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

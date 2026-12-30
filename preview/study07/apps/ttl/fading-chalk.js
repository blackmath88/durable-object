import { sCircle, sLine, sRect, sText, tCircle, tLine, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RING, SOFT, SUB, mountTtl, path, pulse, replay, seed } from "./ttl.js";

export const CHALK_TTL = 2; // days before a hint expires
export const HOLDS = Object.freeze([
  { id: "start", label: "Jug", x: 118, y: 296, d: "M -22 6 Q -18 -14 0 -12 Q 20 -10 22 6 Q 6 12 -22 6 Z" },
  { id: "pinch", label: "Pinch", x: 204, y: 244, d: "M -14 -12 L 12 -16 L 16 10 L -10 14 Z" },
  { id: "sloper", label: "Sloper", x: 292, y: 192, d: "M -24 4 Q -10 -18 14 -14 Q 26 -6 20 8 Q -2 12 -24 4 Z" },
  { id: "crimp", label: "Crimp", x: 374, y: 144, d: "M -18 -6 L 18 -8 L 16 6 L -16 8 Z" },
  { id: "top", label: "Top", x: 448, y: 92, d: "M -22 4 Q 0 -16 22 4 L 16 12 L -16 12 Z" },
]);

export function deriveFadingChalk(events) {
  return replay(events, {
    day: 1,
    // Stored rows (can hold expired rows if the alarm comes late!)
    stored: { start: 1, pinch: 1, sloper: 0, crimp: 0, top: 1 },
    alarmPending: true,
    lastReadHidden: 0,
    last: null,
  }, (s, event) => {
    if (event.type === "day") {
      s.day += 1;
      const expiredNow = HOLDS.filter((h) => s.stored[h.id] != null && s.day - s.stored[h.id] >= CHALK_TTL).length;
      if (expiredNow > 0) s.alarmPending = true;
      return { kind: "day", day: s.day, expiredNow };
    }
    if (event.type === "brush") {
      if (!HOLDS.some((h) => h.id === event.hold)) return;
      s.stored = { ...s.stored, [event.hold]: s.day };
      s.alarmPending = true;
      return { kind: "brush", hold: event.hold, day: s.day };
    }
    if (event.type === "read") {
      // Reading hides expired hints immediately even if the alarm is late, and NEVER renews TTL.
      const hidden = HOLDS.filter((h) => s.stored[h.id] != null && s.day - s.stored[h.id] >= CHALK_TTL).length;
      const visible = HOLDS.filter((h) => s.stored[h.id] != null && s.day - s.stored[h.id] < CHALK_TTL).length;
      s.lastReadHidden = hidden;
      return { kind: "read", visible, hidden, day: s.day };
    }
    if (event.type === "alarm") {
      const next = {};
      let swept = 0;
      for (const h of HOLDS) {
        const t = s.stored[h.id];
        if (t == null) continue;
        if (s.day - t >= CHALK_TTL) {
          swept += 1;
        } else {
          next[h.id] = t;
        }
      }
      s.stored = next;
      s.alarmPending = Object.keys(next).length > 0;
      return { kind: "alarm", swept, day: s.day };
    }
  });
}

export function fadingChalkView(events, ui) {
  const s = deriveFadingChalk(events);
  const holds = HOLDS.map((h) => {
    const touchedAt = s.stored[h.id];
    const age = touchedAt == null ? Infinity : s.day - touchedAt;
    const expired = age >= CHALK_TTL;
    const staleRow = touchedAt != null && expired;
    const visible = touchedAt != null && !expired;
    return { ...h, touchedAt, age, expired, staleRow, visible };
  });

  const visibleCount = holds.filter((h) => h.visible).length;
  const staleCount = holds.filter((h) => h.staleRow).length;
  // Next hold to brush: pick the oldest/expired hold so every brush visibly helps the route.
  const nextBrush = [...holds].sort((a, b) => b.age - a.age)[0];
  const last = s.last;

  let report = `Day ${s.day}: ${visibleCount} of 5 holds show recently touched chalk; untouched marks fade after ${CHALK_TTL} days.`;
  if (ui?.lastDuplicateId) {
    report = `Wall message ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "day") {
    report = staleCount > 0
      ? `Day ${s.day}: ${staleCount} expired ${staleCount === 1 ? "hint is" : "hints are"} already hidden on read even though the cleanup alarm has not rung yet.`
      : `Day ${s.day}: ${visibleCount} of 5 holds still show recently touched chalk.`;
  } else if (last?.kind === "brush") {
    const h = HOLDS.find((item) => item.id === last.hold);
    report = `Brushed ${h?.label ?? last.hold} on Day ${s.day}: marked recently touched for ${CHALK_TTL} more days; it says nothing about how safe the hold is.`;
  } else if (last?.kind === "read") {
    report = `Read the wall on Day ${s.day}: ${last.visible} marks shown, ${last.hidden} expired and hidden. Reading does not renew a mark.`;
  } else if (last?.kind === "alarm") {
    report = last.swept > 0
      ? `Late alarm ran on Day ${s.day} and deleted ${last.swept} expired ${last.swept === 1 ? "row" : "rows"} from storage; reads were already hiding them.`
      : `Alarm ran on Day ${s.day}: nothing was overdue to delete.`;
  }

  const controls = [
    {
      label: "Let a day pass",
      primary: visibleCount > 0,
      disabled: false,
      event: () => ({ type: "day" }),
    },
    {
      label: `Brush ${nextBrush.label}`,
      primary: visibleCount === 0,
      disabled: false,
      event: () => ({ type: "brush", hold: nextBrush.id }),
    },
    {
      label: "Read the wall",
      primary: false,
      disabled: false,
      event: () => ({ type: "read" }),
    },
    {
      label: "Ring late alarm",
      primary: false,
      disabled: !s.alarmPending,
      event: () => ({ type: "alarm" }),
    },
  ];

  return { ...s, holds, visibleCount, staleCount, nextBrush, report, controls };
}

export const rule = () => `const TTL = 2; // days
function readHints(stored, now) {
  // Expired hints are hidden when read, even if the alarm is late.
  // Reading alone never renews touchedAt.
  return Object.entries(stored)
    .filter(([, touchedAt]) => now - touchedAt < TTL)
    .map(([id]) => id);
}`;

export function drawFadingChalk(s) {
  // Angled plywood climbing wall panel with subtle panel seam lines
  const wall = path("M 56 350 L 96 42 L 504 42 L 464 350 Z", {
    fill: SUB,
    stroke: INK,
    sw: 2,
  }) + sLine(84, 196, 484, 196, { stroke: RING, sw: 1.1, opacity: 0.7 })
    + sLine(286, 42, 266, 350, { stroke: RING, sw: 1.1, opacity: 0.7 });

  // Faint diagonal route guide connecting currently visible holds
  const routeLines = s.holds.slice(0, -1).map((h, i) => {
    const next = s.holds[i + 1];
    const lit = h.visible && next.visible;
    return sLine(h.x, h.y, next.x, next.y, {
      stroke: lit ? BLUE : RING,
      sw: lit ? 1.7 : 1.1,
      dash: lit ? "" : "3 5",
      opacity: lit ? 0.9 : 0.45,
    });
  }).join("");

  // Draw each climbing hold + its chalk tick mark (bright if age 0, fainter if age 1, hidden if expired)
  const holdsMarkup = s.holds.map((h) => {
    const fresh = h.visible && h.age === 0;
    const fading = h.visible && h.age === 1;
    // Chalk halo & tick bar only when visible (expired hints are hidden on read!)
    const chalk = fresh
      ? sCircle(h.x, h.y, 26, { fill: "none", stroke: BLUE, sw: 2, opacity: 0.9 })
        + sLine(h.x - 10, h.y + 18, h.x + 10, h.y + 18, { stroke: BLUE, sw: 2.6 })
      : fading
        ? sCircle(h.x, h.y, 24, { fill: "none", stroke: RING, sw: 1.5, dash: "4 4", opacity: 0.85 })
          + sLine(h.x - 7, h.y + 18, h.x + 7, h.y + 18, { stroke: MID, sw: 1.6 })
        : "";
    const shape = `<g transform="translate(${h.x} ${h.y})">`
      + path(h.d, {
        fill: fresh ? INK : fading ? MID : BG,
        stroke: fresh ? INK : fading ? INK : RING,
        sw: fresh ? 1.9 : 1.5,
        dash: h.visible ? "" : "3 3",
      })
      + sCircle(0, 0, 2.2, { fill: h.visible ? INV : RING })
      + "</g>";
    return chalk + shape;
  }).join("");

  const topTag = sText(152, 74, `Day ${s.day}`, { size: 15, weight: 650, fill: INK, mono: true });
  const hintTag = sText(
    396,
    318,
    s.visibleCount > 0 ? `${s.visibleCount} recently touched` : "Route faded",
    { size: 14, weight: 600, fill: s.visibleCount > 0 ? BLUE : DIM },
  );
  const footer = sText(
    280,
    378,
    s.staleCount > 0
      ? `${s.staleCount} overdue in storage · hidden on read`
      : "wall:north · reading never renews",
    { size: 13.5, weight: 500, fill: MID, mono: true },
  );

  const markup = wall + routeLines + holdsMarkup + topTag + hintTag + footer;
  const label = `Climbing wall on Day ${s.day} with ${s.visibleCount} of 5 holds recently touched and ${s.staleCount} expired hints hidden on read. ${s.report}`;
  return { markup, label };
}

function chalkMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "brush") {
    const h = HOLDS.find((item) => item.id === last.hold);
    return h ? { ms: 400, draw: (p) => pulse(h.x, h.y, 18, p, BLUE) } : null;
  }
  if (last.kind === "read") {
    return {
      ms: 420,
      draw: (p) => s.holds.filter((h) => h.visible).map((h) => pulse(h.x, h.y, 14, p, BLUE)).join(""),
    };
  }
  if (last.kind === "alarm") {
    return { ms: 380, draw: (p) => pulse(280, 196, 46, p, RING) };
  }
  return null;
}

export default {
  slug: "fading-chalk",
  title: "The fading chalk",
  line: "Brush holds on a climbing wall to keep chalk marks fresh. Expired hints vanish on read even if the alarm is late.",
  use: "bend",
  kind: "simulation",
  list: "ttl:fading-chalk",
  seed,
  controls: (events, ui) => fadingChalkView(events, ui).controls,
  report: (events, ui) => fadingChalkView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    '<path d="M6 38L12 6h26l-6 32z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
    tCircle(16, 29, 3.2, { fill: "var(--blue)" }) +
    tCircle(23, 21, 3.2, { fill: "var(--blue)" }) +
    tCircle(30, 13, 3.2, { stroke: "currentColor", sw: 1.5 }) +
    tLine(18, 27, 21, 23, { stroke: "var(--blue)", sw: 1.4 }),
  ),
  mount: (stage, settings) => mountTtl(stage, settings, fadingChalkView, drawFadingChalk, chalkMotion),
};

import { sCircle, sLine, sRect, sText, tCircle, tLine, tRect, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RED, RING, SOFT, SUB, mountTest, packet, path, pulse, replay, seed } from "./test.js";

const STEP_DAYS = 180;
const TWO_YEARS = 720;

export function deriveTwoYears(events) {
  return replay(events, {
    day: 1,
    closings: 0,
    evictions: 0,
    lampSaved: false,
    lampIntact: true,
    tally: 12,
    alarmPending: true,
    runCount: 1,
    last: null,
  }, (s, event) => {
    if (event.type === "age") {
      s.day += STEP_DAYS;
      s.evictions += 1;
      s.tally += 48;
      // Eviction wipes anything never saved to storage; closing alarm rings by hand.
      const lostLamp = !s.lampSaved && s.lampIntact;
      if (!s.lampSaved) s.lampIntact = false;
      if (s.alarmPending) s.closings += 1;
      s.alarmPending = true;
      return { kind: "age", day: s.day, lostLamp, survived: s.lampSaved };
    }
    if (event.type === "repair") {
      s.lampSaved = !s.lampSaved;
      s.lampIntact = true;
      return { kind: "repair", saved: s.lampSaved };
    }
    if (event.type === "alarm") {
      s.closings += 1;
      s.alarmPending = true;
      return { kind: "alarm", closings: s.closings, day: s.day };
    }
    if (event.type === "restart") {
      s.day = 1;
      s.closings = 0;
      s.evictions = 0;
      s.tally = 12;
      s.lampIntact = true;
      s.alarmPending = true;
      s.runCount += 1;
      return { kind: "restart", lampSaved: s.lampSaved, runCount: s.runCount };
    }
  });
}

export function twoYearsView(events, ui) {
  const s = deriveTwoYears(events);
  const reachedTwoYears = s.day >= TWO_YEARS;
  const last = s.last;

  let report = "Day 1 of rehearsal: the tally is stored, the lamp setting lives only in memory, and the test clock waits.";
  if (ui?.lastDuplicateId) {
    report = `Rehearsal command ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "age") {
    if (last.lostLamp) {
      report = `Test clock moved to Day ${last.day}, evicted the object, and rang closing: the unsaved lamp setting vanished, the stored tally stayed. Rehearsal, not field data.`;
    } else if (last.survived) {
      report = `Test clock moved to Day ${last.day}, evicted the object, and rang closing: the repaired lamp survived in storage. Rehearsal, not field data.`;
    } else {
      report = `Test clock moved to Day ${last.day}: eviction kept the lamp blank until it is saved to storage. Rehearsal, not field data.`;
    }
  } else if (last?.kind === "repair") {
    report = last.saved
      ? "Lamp setting is now saved to storage; restart at Day 1 and age it again to confirm it survives eviction."
      : "Lamp setting moved back to memory only; the next eviction will wipe it.";
  } else if (last?.kind === "alarm") {
    report = `Test rang the closing alarm by hand (${last.closings} total) while the test clock stayed on Day ${last.day}; ringing an alarm does not move the clock.`;
  } else if (last?.kind === "restart") {
    report = last.lampSaved
      ? `Rehearsal ${last.runCount} starts at Day 1 with the lamp repair in place; age it two years to watch it hold.`
      : `Rehearsal ${last.runCount} starts at Day 1 with the lamp still only in memory.`;
  }

  const controls = [
    {
      label: reachedTwoYears ? "Age another 6 months" : "Age 6 months",
      primary: !reachedTwoYears && (s.lampIntact || s.lampSaved),
      disabled: false,
      event: () => ({ type: "age" }),
    },
    {
      label: s.lampSaved ? "Move lamp back to RAM" : "Save lamp to storage",
      primary: !s.lampIntact && !s.lampSaved,
      disabled: false,
      event: () => ({ type: "repair" }),
    },
    {
      label: "Ring closing alarm",
      primary: false,
      disabled: false,
      event: () => ({ type: "alarm" }),
    },
    {
      label: "Restart at Day 1",
      primary: reachedTwoYears && s.lampSaved,
      disabled: false,
      event: () => ({ type: "restart" }),
    },
  ];

  return { ...s, reachedTwoYears, report, controls };
}

export const rule = () => `// Test harness: eviction as idle nights, manual alarm as closing time.
async function ageOnce(stub, testClock) {
  testClock.advanceDays(180);
  await evictDurableObject(stub);       // wipes anything never saved
  await runDurableObjectAlarm(stub);    // rings closing; date is test-controlled
}`;

export function drawTwoYears(s) {
  const cx = 280;
  // Controlled test clock (top wall calendar / dial)
  const clockBox = sRect(190, 26, 180, 44, { rx: 6, fill: BG, stroke: INK, sw: 1.6 })
    + sLine(228, 26, 228, 70, { stroke: RING, sw: 1.2 })
    + sCircle(209, 48, 10, { stroke: INK, sw: 1.5 })
    + sLine(209, 48, 209, 41, { stroke: INK, sw: 1.4 })
    + sLine(209, 48, 215, 48, { stroke: BLUE, sw: 1.5 })
    + sText(302, 53, `Day ${s.day}`, { size: 16, weight: 650, fill: INK, mono: true });

  // Exhibition vitrine on a plinth — the object itself ages with patina ticks and stacked closing marks
  const ageMarks = Math.min(8, Math.floor((s.day - 1) / 90));
  const patina = Array.from({ length: ageMarks }, (_, i) => {
    const x = 148 + i * 38;
    return sLine(x, 326, x + 7, 336, { stroke: RING, sw: 1.35 });
  }).join("");

  const plinth = sRect(128, 304, 304, 42, { rx: 3, fill: SOFT, stroke: INK, sw: 1.8 })
    + patina;

  // Glass vitrine dome & steel frame
  const vitrine = path("M 142 304 L 142 118 Q 142 96 164 96 L 396 96 Q 418 96 418 118 L 418 304 Z", {
    fill: BG,
    stroke: INK,
    sw: 2,
  }) + path("M 156 116 L 156 290", { stroke: RING, sw: 1.1, dash: "4 6" });

  // Part 1 (left inside vitrine): Stored visitor tally drum (always solid, survives eviction)
  const tallyDraw = sRect(166, 174, 70, 96, { rx: 4, fill: INK, stroke: INK, sw: 1.6 })
    + sRect(176, 190, 50, 26, { rx: 2, fill: INV })
    + sText(201, 208, String(s.tally), { size: 14, weight: 650, fill: INK, mono: true })
    + sText(201, 250, "Tally", { size: 13.5, weight: 600, fill: INV });

  // Part 2 (center inside vitrine): Exhibit lamp (bright when intact, dark/broken when evicted unsaved, anchored in blue when saved)
  const lampStroke = s.lampSaved ? BLUE : s.lampIntact ? INK : RED;
  const lampGlow = s.lampIntact
    ? sLine(280, 128, 280, 114, { stroke: lampStroke, sw: 1.6 })
      + sLine(258, 138, 248, 128, { stroke: lampStroke, sw: 1.5 })
      + sLine(302, 138, 312, 128, { stroke: lampStroke, sw: 1.5 })
    : sLine(268, 154, 292, 178, { stroke: RED, sw: 1.7 })
      + sLine(292, 154, 268, 178, { stroke: RED, sw: 1.7 });
  const lampDraw = lampGlow
    + sCircle(280, 166, 22, {
      fill: s.lampIntact ? (s.lampSaved ? BLUE : INK) : BG,
      stroke: lampStroke,
      sw: 1.8,
      dash: s.lampIntact ? "" : "4 3",
    })
    + sLine(280, 188, 280, 264, { stroke: INK, sw: 2 })
    + sRect(256, 264, 48, 12, { rx: 2, fill: s.lampSaved ? BLUE : SUB, stroke: lampStroke, sw: 1.4 })
    + sText(280, 292, s.lampSaved ? "Lamp saved" : s.lampIntact ? "Lamp RAM" : "Lamp lost", {
      size: 13.5,
      weight: 600,
      fill: lampStroke,
    });

  // Part 3 (right inside vitrine): Closing bell / alarm tally
  const bellDraw = path("M 340 222 Q 340 176 368 176 Q 396 176 396 222 Z", {
    fill: SOFT,
    stroke: INK,
    sw: 1.8,
  }) + sLine(334, 222, 402, 222, { stroke: INK, sw: 2 })
    + sCircle(368, 228, 4.5, { fill: INK })
    + sText(368, 254, `${s.closings} closed`, { size: 13.5, weight: 600, fill: MID });

  const footer = sText(cx, 376, "Rehearsal · exhibit:clock", {
    size: 13.5,
    weight: 500,
    fill: MID,
    mono: true,
  });

  const markup = clockBox + vitrine + plinth + tallyDraw + lampDraw + bellDraw + footer;
  const label = `Exhibition vitrine at rehearsal Day ${s.day} (${s.closings} closings, lamp ${s.lampSaved ? "saved to storage" : s.lampIntact ? "in memory only" : "lost after eviction"}). ${s.report}`;
  return { markup, label };
}

function twoYearsMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "age") {
    return {
      ms: 480,
      draw: (p) => packet([280, 70], [280, 166], p, last.lostLamp ? RED : BLUE) + pulse(368, 200, 18, p, BLUE),
    };
  }
  if (last.kind === "repair") {
    return { ms: 380, draw: (p) => pulse(280, 166, 22, p, BLUE) };
  }
  if (last.kind === "alarm") {
    return { ms: 400, draw: (p) => pulse(368, 200, 20, p, BLUE) };
  }
  if (last.kind === "restart") {
    return { ms: 380, draw: (p) => pulse(280, 48, 16, p, BLUE) };
  }
  return null;
}

export default {
  slug: "two-years",
  title: "Two years in one afternoon",
  line: "Age an exhibition before opening day with evictions as idle nights and closing alarms rung by hand.",
  use: "use",
  kind: "simulation",
  list: "test:two-years",
  seed,
  controls: (events, ui) => twoYearsView(events, ui).controls,
  report: (events, ui) => twoYearsView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    tRect(8, 28, 28, 8, { rx: 1.5, fill: "currentColor" }) +
    '<path d="M11 28V15a11 11 0 0 1 22 0v13" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
    tCircle(22, 16, 4.5, { fill: "var(--blue)" }) +
    tLine(22, 5, 22, 8, { stroke: "currentColor", sw: 1.6 }) +
    tLine(33, 9, 36, 6, { stroke: "var(--blue)", sw: 1.6 }),
  ),
  mount: (stage, settings) => mountTest(stage, settings, twoYearsView, drawTwoYears, twoYearsMotion),
};

import { sCircle, sLine, sRect, sText, tCircle, tLine, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RED, RING, SOFT, SUB, mountTest, path, pulse, replay, seed } from "./test.js";

export const STEPS = Object.freeze([
  { id: "cloth", label: "Cloth", step: 1 },
  { id: "plate", label: "Plate", step: 2 },
  { id: "glass", label: "Glass", step: 3 },
  { id: "fork", label: "Fork", step: 4 },
  { id: "candle", label: "Candle", step: 5 },
]);

// Deterministic replay of the exact same 5-step sequence with one eviction injected after `cutAfter`.
// Cloth is saved at step 1; Plate & Glass live in memory; Fork (step 4) saves Fork and flushes Plate,
// leaving Glass in memory; Candle (step 5) stays in memory. Every cut position exposes a distinct truth.
export function runTableSequence(cutAfter) {
  let mem = [];
  const storage = new Set();
  for (const item of STEPS) {
    mem.push(item.id);
    if (item.id === "cloth") storage.add("cloth");
    if (item.id === "fork") {
      storage.add("fork");
      if (mem.includes("plate")) storage.add("plate");
    }
    if (item.step === cutAfter) {
      // Evict Durable Object: in-memory buffer vanishes, reconstructed instance reloads storage.
      mem = [...storage];
    }
  }
  const present = new Set(mem);
  const missing = STEPS.map((s) => s.id).filter((id) => !present.has(id));
  return { present: [...present], missing };
}

export function deriveCutThePower(events) {
  return replay(events, {
    cutAfter: 1,
    replays: 0,
    last: null,
  }, (s, event) => {
    if (event.type === "cut") {
      const next = Math.max(1, Math.min(5, Number(event.after) || 1));
      s.cutAfter = next;
      s.replays += 1;
      const result = runTableSequence(next);
      return { kind: "cut", after: next, missing: result.missing };
    }
  });
}

export function cutThePowerView(events, ui) {
  const s = deriveCutThePower(events);
  const outcome = runTableSequence(s.cutAfter);
  const stepInfo = STEPS[s.cutAfter - 1];
  const nextStep = s.cutAfter < 5 ? s.cutAfter + 1 : 1;
  const prevStep = s.cutAfter > 1 ? s.cutAfter - 1 : 5;

  let report = "Both tables run the same five steps on the same clock; move the power cut to see what lived only in memory.";
  if (ui?.lastDuplicateId) {
    report = `Cut command ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (s.last?.kind === "cut") {
    if (outcome.missing.length === 0) {
      report = `Cut after step ${s.cutAfter} (${stepInfo.label}): both tables match because everything laid so far was already in storage.`;
    } else {
      const names = outcome.missing.map((id) => STEPS.find((st) => st.id === id)?.label ?? id).join(" and ");
      report = `Cut after step ${s.cutAfter} (${stepInfo.label}): ${names} vanished compared with the uninterrupted table because ${outcome.missing.length === 1 ? "it lived" : "they lived"} only in memory at that step.`;
    }
  }

  const controls = [
    {
      label: `Cut after step ${nextStep} (${STEPS[nextStep - 1].label})`,
      primary: true,
      disabled: false,
      event: () => ({ type: "cut", after: nextStep }),
    },
    {
      label: `Cut earlier (step ${prevStep})`,
      primary: false,
      disabled: false,
      event: () => ({ type: "cut", after: prevStep }),
    },
  ];

  return { ...s, outcome, stepInfo, report, controls };
}

export const rule = () => `// Exact same 5 steps, exact same clock; only the eviction point moves.
async function replayWithCut(cutAfter) {
  let mem = [];
  const storage = new Set();
  for (const [i, item] of ["cloth", "plate", "glass", "fork", "candle"].entries()) {
    mem.push(item);
    if (item === "cloth") storage.add("cloth");
    if (item === "fork") { storage.add("fork"); if (mem.includes("plate")) storage.add("plate"); }
    if (i + 1 === cutAfter) mem = [...storage]; // evictDurableObject(stub)
  }
  return mem;
}`;

function drawTable(x, y, presentSet, isReference) {
  const w = 186;
  const h = 204;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const has = (id) => presentSet.has(id);

  // Tabletop
  let out = sRect(x, y, w, h, { rx: 10, fill: SUB, stroke: INK, sw: 1.8 });

  // 1. Cloth (inner linen runner)
  if (has("cloth")) {
    out += sRect(x + 14, y + 14, w - 28, h - 28, { rx: 5, fill: BG, stroke: RING, sw: 1.3 });
  } else {
    out += sRect(x + 14, y + 14, w - 28, h - 28, { rx: 5, fill: "none", stroke: RED, sw: 1.4, dash: "4 4" });
  }

  // 2. Plate (large center circle with inner rim)
  if (has("plate")) {
    out += sCircle(cx, cy + 12, 42, { fill: BG, stroke: INK, sw: 2 })
      + sCircle(cx, cy + 12, 29, { fill: "none", stroke: RING, sw: 1.2 });
  } else {
    out += sCircle(cx, cy + 12, 42, { fill: "none", stroke: RED, sw: 1.8, dash: "5 4" });
  }

  // 3. Glass (top-right rim & reflection)
  const gx = cx + 48;
  const gy = y + 48;
  if (has("glass")) {
    out += sCircle(gx, gy, 15, { fill: BG, stroke: INK, sw: 1.8 })
      + sCircle(gx, gy, 10, { fill: SOFT, stroke: RING, sw: 1 });
  } else {
    out += sCircle(gx, gy, 15, { fill: "none", stroke: RED, sw: 1.7, dash: "4 3" });
  }

  // 4. Fork (left of plate, 3 tines)
  const fx = x + 36;
  const fy = cy + 12;
  if (has("fork")) {
    out += sLine(fx, fy - 12, fx, fy + 38, { stroke: INK, sw: 2.2 })
      + path(`M${fx - 6} ${fy - 34} L${fx - 6} ${fy - 14} Q${fx} ${fy - 8} ${fx + 6} ${fy - 14} L${fx + 6} ${fy - 34} M${fx} ${fy - 34} L${fx} ${fy - 12}`, {
        stroke: INK,
        sw: 1.6,
      });
  } else {
    out += sLine(fx, fy - 34, fx, fy + 38, { stroke: RED, sw: 1.7, dash: "4 3" });
  }

  // 5. Candle (top-left holder + flame)
  const kx = x + 46;
  const ky = y + 48;
  if (has("candle")) {
    out += sCircle(kx, ky, 13, { fill: INK, stroke: INK, sw: 1.5 })
      + sCircle(kx, ky, 5, { fill: isReference ? INV : BLUE });
  } else {
    out += sCircle(kx, ky, 13, { fill: "none", stroke: RED, sw: 1.7, dash: "4 3" });
  }

  return out;
}

export function drawCutThePower(s) {
  const allSet = new Set(STEPS.map((st) => st.id));
  const cutSet = new Set(s.outcome.present);

  const leftTable = drawTable(46, 68, allSet, true)
    + sText(139, 50, "Uninterrupted", { size: 14, weight: 600, fill: MID });

  const rightTable = drawTable(328, 68, cutSet, false)
    + sText(421, 50, `Cut after ${s.stepInfo.label}`, { size: 14, weight: 600, fill: s.outcome.missing.length ? RED : INK });

  // Center subtle divider
  const divider = sLine(280, 74, 280, 266, { stroke: RING, sw: 1.2, dash: "4 4" });

  // 5-step timeline strip at y=318 with a sharp red cut bar after `s.cutAfter`
  const xs = [120, 200, 280, 360, 440];
  let strip = sLine(120, 318, 440, 318, { stroke: RING, sw: 1.6 });
  STEPS.forEach((st, i) => {
    const px = xs[i];
    const lost = s.outcome.missing.includes(st.id);
    strip += sCircle(px, 318, 8, {
      fill: lost ? BG : INK,
      stroke: lost ? RED : INK,
      sw: 1.8,
      dash: lost ? "3 2" : "",
    });
  });
  // Cut mark sits just after step `cutAfter`
  const cutX = s.cutAfter < 5 ? xs[s.cutAfter - 1] + 40 : 464;
  strip += sLine(cutX, 298, cutX, 338, { stroke: RED, sw: 2.2 })
    + path(`M${cutX - 6} 296 L${cutX} 303 L${cutX + 6} 296`, { stroke: RED, sw: 1.6 });

  const footText = s.outcome.missing.length === 0
    ? "0 differences · same 5 steps"
    : `${s.outcome.missing.length} missing in red · same 5 steps`;
  const footer = sText(280, 374, footText, {
    size: 13.5,
    weight: 550,
    fill: s.outcome.missing.length ? RED : BLUE,
    mono: true,
  });

  const markup = leftTable + rightTable + divider + strip + footer;
  const label = `Two laid tables side by side: uninterrupted take versus eviction after step ${s.cutAfter} (${s.stepInfo.label}), ${s.outcome.missing.length} items missing. ${s.report}`;
  return { markup, label };
}

function cutMotion(s) {
  const xs = [120, 200, 280, 360, 440];
  const cutX = s.cutAfter < 5 ? xs[s.cutAfter - 1] + 40 : 464;
  return {
    ms: 380,
    draw: (p) => pulse(cutX, 318, 12, p, RED) + pulse(421, 170, 56, p, s.outcome.missing.length ? RED : BLUE),
  };
}

export default {
  slug: "cut-the-power",
  title: "Cut the power anywhere",
  line: "Lay a table in five steps, move one eviction between any two steps, and compare against the unbroken take.",
  use: "bend",
  kind: "simulation",
  list: "test:cut-the-power",
  seed,
  controls: (events, ui) => cutThePowerView(events, ui).controls,
  report: (events, ui) => cutThePowerView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    tCircle(13, 22, 7.5, { stroke: "currentColor", sw: 1.6 }) +
    tCircle(31, 22, 7.5, { stroke: "var(--blue)", sw: 1.6 }) +
    tLine(22, 6, 22, 38, { stroke: "var(--blue)", sw: 1.7 }) +
    tLine(6, 13, 6, 31, { stroke: "currentColor", sw: 1.4 }),
  ),
  mount: (stage, settings) => mountTest(stage, settings, cutThePowerView, drawCutThePower, cutMotion),
};

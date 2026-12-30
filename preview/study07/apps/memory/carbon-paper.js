import { sCircle, sLine, sRect, sText, tLine, tRect, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RING, SOFT, SUB, mountMemory, packet, path, pulse, replay, seed } from "./memory.js";

// Six strokes that together form a nocturnal coast (headland, lighthouse, beam, boat, sails, moon),
// and become a different complete scene when half vanish after eviction.
export const STROKES = Object.freeze([
  { id: "coast", label: "Coast & sea" },
  { id: "tower", label: "Lighthouse" },
  { id: "beam", label: "Light beam" },
  { id: "hull", label: "Boat hull" },
  { id: "sails", label: "Sails" },
  { id: "moon", label: "Moon" },
]);

export function deriveCarbonPaper(events) {
  return replay(events, {
    mem: [],
    stored: [],
    evictions: 0,
    last: null,
  }, (s, event) => {
    if (event.type === "draw") {
      if (!STROKES.some((st) => st.id === event.slot)) return;
      const pen = event.pen === "storage" ? "storage" : "memory";
      if (!s.mem.includes(event.slot)) s.mem = [...s.mem, event.slot];
      if (pen === "storage" && !s.stored.includes(event.slot)) {
        s.stored = [...s.stored, event.slot];
      }
      return { kind: "draw", slot: event.slot, pen };
    }
    if (event.type === "evict") {
      const lost = s.mem.filter((id) => !s.stored.includes(id));
      s.mem = [...s.stored];
      s.evictions += 1;
      return { kind: "evict", lost, kept: s.stored.length };
    }
    if (event.type === "clear") {
      s.mem = [];
      s.stored = [];
      return { kind: "clear" };
    }
  });
}

export function carbonPaperView(events, ui) {
  const s = deriveCarbonPaper(events);
  const nextSlot = STROKES.find((st) => !s.mem.includes(st.id)) ?? null;
  const hasUnsaved = s.mem.some((id) => !s.stored.includes(id));
  const last = s.last;

  let report = "A blank sheet waits under two identical pens: one writes only to memory, the other also to storage.";
  if (ui?.lastDuplicateId) {
    report = `Stroke message ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "draw") {
    const label = STROKES.find((st) => st.id === last.slot)?.label ?? last.slot;
    report = last.pen === "storage"
      ? `${label} drawn with the storage pen; both pens look the same on the sheet while the object stays awake.`
      : `${label} drawn with the memory pen; it looks the same on the sheet, but nothing was written to storage.`;
  } else if (last?.kind === "evict") {
    if (last.lost.length > 0) {
      report = `Evicted and reopened under the same name: ${last.lost.length} memory-only ${last.lost.length === 1 ? "stroke" : "strokes"} vanished, leaving ${last.kept} stored.`;
    } else if (last.kept > 0) {
      report = `Evicted and reopened under the same name: all ${last.kept} stored ${last.kept === 1 ? "stroke" : "strokes"} came back.`;
    } else {
      report = "Evicted and reopened under the same name: nothing was in storage, so the sheet came back blank.";
    }
  } else if (last?.kind === "clear") {
    report = "A fresh sheet: memory and storage are both empty.";
  }

  const controls = [
    {
      label: nextSlot ? `Memory pen: ${nextSlot.label}` : "Sheet complete",
      primary: Boolean(nextSlot) && !hasUnsaved,
      disabled: !nextSlot,
      event: () => nextSlot && ({ type: "draw", slot: nextSlot.id, pen: "memory" }),
    },
    {
      label: nextSlot ? `Storage pen: ${nextSlot.label}` : "All strokes drawn",
      primary: false,
      disabled: !nextSlot,
      event: () => nextSlot && ({ type: "draw", slot: nextSlot.id, pen: "storage" }),
    },
    {
      label: "Evict and reopen",
      primary: hasUnsaved || !nextSlot,
      disabled: false,
      event: () => ({ type: "evict" }),
    },
  ];
  if (s.mem.length > 0 || s.stored.length > 0) {
    controls.push({
      label: "Fresh sheet",
      primary: false,
      disabled: false,
      event: () => ({ type: "clear" }),
    });
  }

  return { ...s, nextSlot, hasUnsaved, report, controls };
}

export const rule = () => `memStrokes = [];
async draw(slot, save) {
  if (!this.memStrokes.includes(slot)) this.memStrokes.push(slot);
  if (save) {
    const saved = (await this.ctx.storage.get("strokes")) ?? [];
    if (!saved.includes(slot)) await this.ctx.storage.put("strokes", [...saved, slot]);
  }
}
// After eviction, reopen under the same name:
async reopen() {
  this.memStrokes = (await this.ctx.storage.get("strokes")) ?? [];
}`;

// Identical black ink strokes on the sheet — neither pen reveals itself until eviction.
function drawArtworkStroke(id) {
  if (id === "coast") {
    return path("M 118 278 Q 162 246 218 264 L 246 278", { fill: SOFT, stroke: INK, sw: 2 })
      + path("M 118 278 L 442 278", { stroke: INK, sw: 1.7 })
      + path("M 150 294 Q 186 286 222 294 T 294 294 T 366 294 T 426 294", { stroke: INK, sw: 1.4 })
      + path("M 184 309 Q 220 303 256 309 T 330 309 T 396 309", { stroke: INK, sw: 1.25 });
  }
  if (id === "tower") {
    return path("M 164 256 L 172 154 L 194 154 L 202 256 Z", { fill: BG, stroke: INK, sw: 2 })
      + sRect(170, 134, 26, 20, { rx: 1, fill: INK, stroke: INK, sw: 1.6 })
      + path("M 167 134 L 183 118 L 199 134 Z", { fill: INK, stroke: INK, sw: 1.5 })
      + sLine(171, 186, 195, 186, { stroke: INK, sw: 1.6 })
      + sLine(169, 218, 197, 218, { stroke: INK, sw: 1.6 })
      + sRect(178, 139, 10, 10, { rx: 1, fill: INV });
  }
  if (id === "beam") {
    return path("M 196 141 L 432 104", { stroke: INK, sw: 1.5, dash: "7 5" })
      + path("M 196 147 L 432 162", { stroke: INK, sw: 1.5, dash: "7 5" })
      + path("M 196 144 L 388 133", { stroke: INK, sw: 1.2, opacity: 0.65 });
  }
  if (id === "hull") {
    return path("M 284 276 Q 332 292 384 276 L 392 262 L 278 262 Z", { fill: INK, stroke: INK, sw: 1.8 })
      + sLine(334, 262, 334, 152, { stroke: INK, sw: 2.2 })
      + sLine(294, 250, 378, 250, { stroke: INK, sw: 1.5 });
  }
  if (id === "sails") {
    return path("M 334 156 Q 368 202 378 248 L 334 248 Z", { fill: BG, stroke: INK, sw: 1.9 })
      + path("M 330 168 Q 302 208 292 248 L 330 248 Z", { fill: SOFT, stroke: INK, sw: 1.8 })
      + path("M 334 152 L 352 146 L 334 142", { fill: INK, stroke: INK, sw: 1.2 });
  }
  if (id === "moon") {
    return path("M 392 102 A 16 16 0 1 0 408 126 A 12 12 0 1 1 392 102 Z", { fill: INK, stroke: INK, sw: 1.5 })
      + path("M 256 122 Q 264 114 272 122 Q 280 114 288 122", { stroke: INK, sw: 1.5 })
      + path("M 294 106 Q 300 100 306 106 Q 312 100 318 106", { stroke: INK, sw: 1.35 });
  }
  return "";
}

function drawPen(x, y, label, active) {
  const body = path(`M${x - 42} ${y} L${x + 18} ${y} L${x + 30} ${y + 5} L${x + 18} ${y + 10} L${x - 42} ${y + 10} Z`, {
    fill: active ? INK : BG,
    stroke: active ? INK : RING,
    sw: 1.5,
  }) + sLine(x + 25, y + 5, x + 31, y + 5, { stroke: active ? BLUE : INK, sw: 1.6 });
  const cap = sText(x - 10, y - 8, label, {
    size: 13.5,
    weight: active ? 600 : 500,
    fill: active ? INK : MID,
  });
  return body + cap;
}

export function drawCarbonPaper(s) {
  // Two identical-looking pens resting above the drafting sheet
  const memActive = s.last?.kind === "draw" && s.last.pen === "memory";
  const stoActive = s.last?.kind === "draw" && s.last.pen === "storage";
  const pens = drawPen(166, 36, "Memory pen", memActive)
    + drawPen(404, 36, "Storage pen", stoActive);

  // Underlying carbon sheet peek (offset slightly behind the main sheet)
  const carbonUnder = sRect(102, 74, 366, 260, { rx: 3, fill: SOFT, stroke: RING, sw: 1.2 });
  // Main paper sheet with folded top-right corner
  const paper = path("M 94 68 L 436 68 L 460 92 L 460 326 L 94 326 Z", {
    fill: BG,
    stroke: INK,
    sw: 1.8,
  }) + path("M 436 68 L 436 92 L 460 92", { fill: SUB, stroke: INK, sw: 1.3 });

  const strokes = s.mem.map(drawArtworkStroke).join("");

  const emptyHint = s.mem.length === 0
    ? sText(277, 200, s.last?.kind === "evict" ? "Blank after eviction" : "Empty sheet", {
        size: 15,
        weight: 500,
        fill: DIM,
      })
    : "";

  // Quiet status line below the sheet
  const foot = s.last?.kind === "evict"
    ? `Reopened sheet:draft · ${s.mem.length} of ${STROKES.length} survived`
    : `sheet:draft · ${s.mem.length} of ${STROKES.length} on sheet`;
  const footer = sText(280, 368, foot, {
    size: 13.5,
    weight: 500,
    fill: s.last?.kind === "evict" ? BLUE : MID,
    mono: true,
  });

  const markup = pens + carbonUnder + paper + strokes + emptyHint + footer;
  const label = `Carbon paper drafting sheet (${s.mem.length} strokes visible, ${s.stored.length} in storage). ${s.report}`;
  return { markup, label };
}

function carbonMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "draw") {
    const start = last.pen === "storage" ? [404, 46] : [166, 46];
    return { ms: 380, draw: (p) => packet(start, [277, 198], p, BLUE) };
  }
  if (last.kind === "evict") {
    return {
      ms: 480,
      draw: (p) => sRect(94, 68, 366, 258, {
        rx: 2,
        fill: BG,
        stroke: BLUE,
        sw: 1.6,
        opacity: (1 - p) * 0.75,
      }) + pulse(277, 198, 30, p, BLUE),
    };
  }
  return null;
}

export default {
  slug: "carbon-paper",
  title: "Carbon paper",
  line: "Two identical pens draw on one sheet, one to memory and one to storage. Evict the object to see what was copied.",
  use: "bend",
  kind: "simulation",
  list: "memory:carbon-paper",
  seed,
  controls: (events, ui) => carbonPaperView(events, ui).controls,
  report: (events, ui) => carbonPaperView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    tRect(11, 11, 24, 26, { rx: 1.5, fill: "none", stroke: "currentColor", sw: 1.4, opacity: 0.45 }) +
    tRect(7, 7, 24, 26, { rx: 1.5, fill: "none", stroke: "currentColor", sw: 1.7 }) +
    '<path d="M12 24l6-8 5 6 4-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    tLine(12, 28, 26, 28, { stroke: "var(--blue)", sw: 1.8 }),
  ),
  mount: (stage, settings) => mountMemory(stage, settings, carbonPaperView, drawCarbonPaper, carbonMotion),
};

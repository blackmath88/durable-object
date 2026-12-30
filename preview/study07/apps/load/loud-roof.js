import { replay } from "../session/session.js";
import { press } from "../view-simulation.js";
import { handoff, placement } from "./handoff.js";
import { sCircle, sRect, sText, thumbSvg } from "../../draw.js";
import { BG, BLUE, INK, INV, MID, RING, SOFT, SUB, packet, path, pulse } from "../session/session.js";
import { simulation } from "../view-simulation.js";

export function roofView(events) {
  const s = replay(events, {
    ...placement("street", ["first reading"]), phase: "quiet", hot: 0, queue: 0, quietDone: 0, transfers: 0,
  }, (state, e) => {
    const s = state;
    if (e.type === "flood" && s.phase === "quiet") {
      s.hot = 6;
      s.queue = 2;
      s.phase = "waiting";
      return { kind: "waiting" };
    }
    if (e.type === "fence" && s.phase === "waiting") {
      // Stop accepting new writes, then drain the accepted batch before taking a copy.
      handoff(s, "close", "annex");
      for (let n = 0; n < s.hot; n++) s.data.push(`reading ${s.data.length + 1}`);
      s.hot = 0;
      s.phase = "sealed";
      return { kind: "sealed" };
    }
    if (e.type === "move" && s.phase === "sealed") {
      handoff(s, "copy");
      handoff(s, "publish");
      s.phase = "apart";
      s.quietDone += s.queue;
      s.queue = 0;
      s.transfers++;
      return { kind: "apart" };
    }
    if (e.type === "write" && s.phase === "apart" && s.writer === "annex") {
      // An old street address can still reach the current writer via the forwarding note.
      if (s.forwards.street !== s.writer) return;
      s.data.push(`reading ${s.data.length + 1}`);
      return { kind: "forwarded" };
    }
    if (e.type === "return" && s.phase === "apart") {
      handoff(s, "close", "street");
      s.phase = "returning";
      return { kind: "returning" };
    }
    if (e.type === "return-copy" && s.phase === "returning") {
      handoff(s, "copy");
      handoff(s, "publish");
      s.phase = "quiet";
      return { kind: "quiet" };
    }
  });
  const reports = {
    waiting: "Six readings from the loud roof are ahead of two neighbours’ readings on the same object, so the neighbours have to wait.",
    sealed: "The street object shut the loud roof’s write gate and finished its accepted readings, but the new object cannot write before the copy.",
    apart: "The readings moved before the annex opened for writes, so the neighbours are clear; an old map may still send readings to the street first.",
    forwarded: "The old street address forwarded the reading to the annex, because only the annex can write it now.",
    returning: "The annex shut its write gate so the readings can go back without giving the roof two writers.",
    quiet: "The street can write again because it received the annex’s readings before reopening.",
  };
  const primary = ({
    quiet: press("Make one roof loud", "flood", false, true),
    waiting: press("Close and drain old writes", "fence", false, true),
    sealed: press("Copy to its own object", "move", false, true),
    apart: press("Send to the old address", "write", false, true),
    returning: press("Copy back to the street", "return-copy", false, true),
  })[s.phase];
  return { ...s, report: reports[s.last?.kind] ?? "Three quiet roofs share one object because none needs a room of its own yet.",
    controls: [primary, ...(s.phase === "apart" ? [press("Close the annex for a move back", "return")] : [])],
  };
}

function house(x, y, loud, type) {
  const front = type === 1 ? SUB : SOFT;
  const shell = path("M12 38l54 18v48L12 87z", { fill: front, stroke: INK })
    + path("M66 56l55-29v46l-55 31z", { fill: SUB, stroke: INK })
    + path("M4 40L42 11 98 0 128 27 67 62z", { fill: INK })
    + path("M42 11l25 51m-58-24 57 19 56-31", { stroke: MID })
    + path("M74 17l24-12 16 15-24 14z", { fill: MID, stroke: INV, sw: 1 })
    + path("M82 13l16 16m-8-20 16 15m-24 1 24-13", { stroke: INV, sw: 0.9 });
  const facade =
    type === 0 ? path("M22 62l12 4v27l-12-5z M44 66l12 4v11l-12-4z", { fill: INK }) :
    type === 1 ? path("M25 67l24 7v9l-24-7z M81 67l27-14v23L81 90z", { fill: INK }) :
      path("M22 63l29 9v8l-29-9z M79 62l11-6v10l-11 6zm17-9 12-6v9l-12 7z", { fill: INK });
  const shadow = path("M66 104l55-31 31 12-50 29z", { fill: SOFT, stroke: RING, sw: 0.7 });
  const noise = loud ? path("M93 0l-2-15m20 13 8-17m7 25 15-6m-7 21 14 1", { stroke: INK, sw: 2.6 }) : "";
  return `<g transform="translate(${x} ${y})">${shadow}${shell}${facade}${noise}</g>`;
}

function drawRoof(s) {
  const apart = s.phase === "apart";
  const sealed = s.writer === null;
  const annex = apart || s.phase === "returning";
  const sun = sCircle(457, 57, 21, { stroke: MID, fill: BG })
    + path("M457 28v-8m0 66v8m-29-37h-8m66 0h8m-58-21-6-6m48 48 6 6m-48-6-6 6m48-48 6-6", { stroke: RING });
  const street = path("M31 246L201 125l315 82-107 65-264 5z", { fill: SUB, stroke: MID })
    + path("M31 246l114 31 264-5 107-65v18l-105 64-267 5-113-31z", { fill: SOFT, stroke: MID })
    + path("M38 252l106 31m266-4 99-60m-338 65h44m116-1h43", { stroke: RING })
    + house(199, 86, s.phase !== "quiet", 1) + house(373, 130, false, 2) + house(46, 155, false, 0);
  const ducts = path("M112 258v22q0 17 42 23 M440 234v31q0 38-161 38", { stroke: MID })
    + path(apart ? "M265 189v57q0 40 170 62"
      : sealed ? "M265 189v58m-7 0h14" : "M265 189v58q0 22-57 53", { stroke: INK });
  const service = path("M119 321l25-22h137l24 22v31H119z", { fill: INK })
    + path("M126 321h172m-157 23h146", { stroke: MID })
    + sText(212, 339, "Street object", { fill: INV, size: 16 })
    + path("M392 323l21-18h77l21 18v32H392z", { fill: annex ? INK : BG, stroke: INK })
    + path("M399 323h105", { stroke: annex ? MID : RING })
    + sText(451, 342, "Annex", { fill: annex ? INV : INK, size: 15 });
  const queue = s.queue ? sCircle(128, 293, 4, { fill: BLUE }) + sCircle(365, 295, 4, { fill: BLUE }) : "";
  const readings = Array.from({ length: s.hot }, (_, i) => sRect(167 + 16 * i, 309, 9, 6, { fill: INV, rx: 1 })).join("");
  return { markup: `<g data-writer="${s.writer ?? "none"}" data-waiting="${s.queue}">` + sun + street + ducts + service + queue + readings
    + sText(212, 379, s.queue ? "Two neighbours wait" : "Neighbours clear", { size: 15 })
    + "</g>", label: s.report };
}

function roofMotion(s) {
  switch (s.last.kind) {
    case "waiting": return { ms: 590, draw: (p) => packet([265, 189], [212, 311], p) };
    case "sealed": return { ms: 430, draw: (p) => pulse(265, 247, 9, p, MID) };
    case "apart": case "forwarded": return { ms: 620, draw: (p) => packet([302, 328], [397, 328], p) };
    case "quiet": return { ms: 620, draw: (p) => packet([397, 328], [302, 328], p) };
    case "returning": return { ms: 430, draw: (p) => pulse(450, 323, 17, p, MID) };
  }
}

export default simulation({
  slug: "loud-roof", title: "The loud roof", use: "use", list: "load:loud-roof",
  line: "A sunny street has three inverters and one roof with an awful lot to say.",
  view: roofView, draw: drawRoof, motion: roofMotion, 
  rule: () => `// One writer at a time: close, copy, open, and only then forward.
await street.close(roof);                  // refuse new writes, finish accepted ones
const readings = await street.export(roof);
await annex.import(roof, readings);
await annex.open(roof);                    // only now may the annex write
await street.forward(roof, "annex");       // an old address still arrives`,
  thumb: () => thumbSvg(path("M4 27l9-10 9 10 8-10 10 10v9H4zm13-15 5-6 6 6", { stroke: "currentColor", sw: 1.7 })
    + '<polygon points="15,28 22,22 28,28 22,31" fill="currentColor"/><line x1="20" y1="13" x2="24" y2="13" stroke="var(--blue)" stroke-width="2"/>'),
});

import { sCircle, sRect, sText } from "../../draw.js";
import { BG, BLUE, INK, MID, RING, SOFT, path, press, reduce, ripple, simulation } from "../simulation.js";
import { deliver } from "./kv.js";

const time = (edition) => `18:${String((edition * 7) % 60).padStart(2, "0")}`;
const differs = (s) => time(s.copies[0]) !== time(s.copies[1]);

export function derivePrintDelay(events) {
  return reduce(events, { edition: 0, copies: [0, 0], frozen: false }, (s, type) => {
    if (type === "change" && !s.frozen) { s.edition++; return {}; }
    if (type === "deliver" && !s.frozen && s.copies.some((c) => c !== s.edition)) {
      const reader = s.copies[0] !== s.edition ? 0 : 1;
      s.copies = deliver(s.copies, reader, s.edition);
      return { reader };
    }
    if (type === "freeze" && !s.frozen && differs(s)) { s.frozen = true; return {}; }
    if (type === "thaw" && s.frozen) { s.frozen = false; return {}; }
  });
}

function describe(s) {
  const [a, b] = s.copies.map(time);
  if (s.frozen) return `The print holds ${a} against ${b} because you froze the mismatch; this delay is simulated, not measured.`;
  if (s.last?.kind === "change") return `The departure moved to ${time(s.edition)}, but the two readers still see ${a} and ${b} because neither got the new edition.`;
  if (s.last?.kind === "deliver") return `Reader ${s.last.reader + 1} caught up, so the print ${a === b ? `registers at ${a}` : `shimmers between ${a} and ${b}`}; the delay is simulated.`;
  if (s.last?.kind === "thaw") return "The print can change again because you released the freeze.";
  return "The timetable prints cleanly because both readers have the same edition.";
}

function draw(s) {
  const [a, b] = s.copies.map(time), mismatch = a !== b;
  const lines = "M0 0v12m4-12v12m4-12v12";
  const markup = `<defs><pattern id="delay-slant-a" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(39)"><path d="${lines}" stroke="${INK}" stroke-width="1.25"/></pattern><pattern id="delay-slant-b" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(47)"><path d="${lines}" stroke="${MID}" stroke-width="1.1"/></pattern></defs>`
    + path("M112 48l343 9-5 268-343-9z", { fill: SOFT, stroke: RING })
    + path("M97 56h350v272H97z", { fill: BG, stroke: INK })
    + sCircle(112, 71, 2.8, { fill: MID }) + sCircle(432, 71, 2.8, { fill: MID })
    + sText(272, 105, "Last departures", { size: 23, weight: 620 })
    + path("M126 121h292m-292 57h292m-292 72h292m-292 53h292", { stroke: RING })
    + sText(149, 154, "Master copy", { size: 16, anchor: "start" }) + sText(363, 154, time(s.edition), { size: 16 })
    + sText(149, 221, "Last ferry", { size: 17, anchor: "start" })
    + `<path data-mismatch="${mismatch}" d="M279 189h126v48H279z" fill="url(#delay-slant-a)"/>`
    + (mismatch ? '<path d="M279 189h126v48H279z" fill="url(#delay-slant-b)"/>' : "")
    + sRect(284, 203, 116, 23, { fill: BG, rx: 0 })
    + sText(342, 220, mismatch ? `${a} / ${b}` : a, { size: 15, weight: 650 })
    + sText(272, 283, s.frozen ? "Held · simulated delay" : "Simulated delay", { size: 14, fill: MID })
    + (s.frozen ? path("M89 183h19m-19 0v57h19m329-57h19v57h-19", { stroke: INK, sw: 4 }) : "");
  return { markup, label: `Overprinted ferry timetable showing ${a} and ${b}. ${s.report}` };
}

export default simulation({
  example: "kv", slug: "print-the-delay", title: "Print the delay", use: "bend",
  line: "The last ferry leaves once; the ink can't quite agree when.",
  derive: derivePrintDelay, describe, draw,
  motion(s) {
    if (s.last.kind === "deliver") return {
      ms: 430, draw: (p) => path(`M${279 + 126 * p} 190v46`, { stroke: BLUE, sw: 1.5 }),
    };
    if (s.last.kind === "change") return ripple(363, 148, 18);
  },
  buttons(s) {
    if (s.frozen) return [press("Release the print", "thaw")];
    const lag = s.copies.findIndex((c) => c !== s.edition);
    const catchUp = press(`Catch up reader ${lag + 1}`, "deliver");
    if (differs(s)) return [press("Freeze the mismatch", "freeze"), catchUp, press("Move the departure", "change")];
    if (lag !== -1) return [catchUp, press("Move the departure", "change")];
    return [press("Move the departure", "change")];
  },
  rule: () => `// copies and published contain the printed departure times.
copies[reader] = published;
return copies[0] !== copies[1]; // overprint only the differing entry`,
  thumb: '<polygon points="9,4 36,8 34,40 6,36" fill="none" stroke="currentColor" stroke-width="2"/><polyline points="11,27 18,16 22,30 28,17 33,25" fill="none" stroke="var(--blue)" stroke-width="2"/>',
});

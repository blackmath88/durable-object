import { sCircle, sText } from "../../draw.js";
import { BG, INK, INV, MID, RING, SOFT, path, press, reduce, ripple, simulation } from "../simulation.js";
import { beyond } from "./stream.js";

const letter = ("Dear whoever waters the basil, I left the window open a finger’s width. " +
  "The rain knows which side of the sill it belongs on. The cat has a different theory. " +
  "Please leave the chipped cup where it is. It catches the light at four, " +
  "and for a minute the room looks as though someone has just put down " +
  "something they meant to tell you. I thought I would write it here.").split(" ");
export const words = (a, b) => Array.from({ length: b - a }, (_, i) => letter[(a + i) % letter.length]);
const start = () => ({ delivered: 0, produced: 0, torn: false });

export function derivePostcard(events) {
  return reduce(events, start(), (s, type, e) => {
    if (type === "restart" && s.torn) { Object.assign(s, start()); return {}; }
    if (s.torn) return;
    if (type === "print" && (e.count === 1 || e.count === 6)) {
      s.delivered += e.count;
      s.produced = s.delivered + 2 + s.delivered % 3;
      return {};
    }
    if (type === "tear" && s.delivered > 0) { s.torn = true; return {}; }
  });
}

const fullStop = (word) => word.replace(/[.,!?;:]$/, "") + ".";

function describe(s) {
  if (s.torn) {
    const tail = words(Math.max(0, s.delivered - 3), s.delivered);
    tail[tail.length - 1] = fullStop(tail.at(-1));
    const count = beyond(s.produced, s.delivered);
    return `You made “${tail.join(" ")}” the ending by tearing the paper; the ${count} already composed words are not part of it.`;
  }
  if (s.delivered) return `The printer has reached “${words(s.delivered - 1, s.delivered)[0]}” with no ending planned, so you can tear here or let it go on.`;
  return "The paper is blank because you have not asked the printer for the first words.";
}

function wrap(input) {
  const rows = [];
  for (const word of input) {
    if (rows.length === 0 || (rows.at(-1) + " " + word).length > 32) rows.push(word);
    else rows[rows.length - 1] += " " + word;
  }
  return rows.slice(-4);
}

function draw(s) {
  const visible = words(Math.max(0, s.delivered - 30), s.delivered);
  if (s.torn) visible[visible.length - 1] = fullStop(visible.at(-1));
  const rows = wrap(visible);
  const surplus = s.torn ? words(s.delivered, s.produced).join(" ") : "";
  const tear = "l-13 5-15-7-13 7-14-6-13 7-16-6-17 5-15-5-13 6-16-4-16 6-16-8-17 5-15-5-13 7-16-6-15 5-15-6-15 8-15-6-16 4";
  const paper = s.torn
    ? `M116 132h328v157${tear}z`
    : "M116 132h328v172q0 54 45 45c-69 19-194 19-326 9q-47-4-47-54z";
  const fragment = s.torn
    ? path(`M444 310${tear}v27c102 22 235 24 328 0z`, { fill: SOFT, stroke: RING }) : "";
  const markup = '<g transform="rotate(-7 280 210)">'
    + path("M101 132q-25-3-25-29V79q0-24 27-27h331q26 0 35 21l17 45-25 34H97z", { fill: INK })
    + path("M100 121h340m5-53v36l14 18m14-7-15 19", { stroke: INV, sw: 1.3 })
    + sCircle(101, 83, 4, { fill: SOFT })
    + fragment
    + path(paper, { fill: BG, stroke: INK, sw: 1.5 })
    + (s.torn ? "" : path("M444 304q1 51 45 45c-16 5-29 8-56 12q-19-7-27-28z", { fill: SOFT, stroke: RING }))
    + sText(280, 91, "Postcard printer", { size: 19, fill: INV, weight: 550 })
    + rows.map((row, i) => sText(139, 173 + i * 29, row, { size: 16, anchor: "start" })).join("")
    + (surplus ? sText(139, 336, surplus, { size: 14, anchor: "start", fill: MID, opacity: .60 }) : "")
    + (s.delivered ? "" : path("M140 160v18", { stroke: MID })) + "</g>";
  return { markup, label: `A ribbon of paper ${s.torn ? `torn after “${visible.at(-1)}”, with “${surplus}” faint beyond the edge` : "emerging from a printer"}. ${s.report}` };
}

export default simulation({
  example: "stream", slug: "infinite-postcard", title: "The infinite postcard", use: "bend",
  line: "The printer has no idea which word you are going to leave it on.",
  derive: derivePostcard, describe, draw,
  motion(s) {
    if (s.last.kind === "tear") return { ms: 340, draw(p) {
      return '<g transform="rotate(-7 280 210)">' + path(`M${116 + 328 * p} 289v8`, { stroke: MID, sw: 2 }) + "</g>";
    } };
    if (s.last.kind === "print") return ripple(87, 106, 4);
  },
  thumb: '<path d="M13 5h20v19l-4 3-4-3-4 3-4-3-4 3z M13 5q-7 0-7 7h7" fill="none" stroke="currentColor" stroke-width="2"/><line x1="17" y1="13" x2="29" y2="13" stroke="currentColor"/><line x1="17" y1="18" x2="25" y2="18" stroke="currentColor"/><polyline points="13,33 21,32 28,35 33,32" fill="none" stroke="var(--blue)" stroke-width="2"/>',
  buttons(s) {
    const more = press(s.delivered ? "Print six more words" : "Print six words", "print", false, { count: 6 });
    const one = press(s.delivered ? "Print one more word" : "Print one word", "print", false, { count: 1 });
    if (s.torn) return [press("Feed a new roll", "restart")];
    return s.delivered ? [press("Tear the paper here", "tear"), one, more] : [more, one];
  },
  rule: () => `// Tearing cancels the reader; keep what it already received.
return { ending: words(0, delivered), surplus: words(delivered, produced) };
// The exhibit puts a full stop on the cut word, not on surplus text.`,
});

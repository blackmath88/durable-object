import { sCircle, sRect, sText } from "../../draw.js";
import { BG, INK, INV, MID, RING, SOFT, flight, path, press, reduce, simulation } from "../simulation.js";
import { callHandle, initHandle } from "./meta.js";

const dictionary = [
  ["Is this my mark?", "Wait for the bell.", "The bag is a prop.", "Try looking surprised.", "Nobody saw that.", "Same time tomorrow?"],
  ["Is this my alibi?", "That bell is the alarm.", "The bag is the point.", "Try looking employed.", "The camera saw that.", "Different country tomorrow."],
];
const names = ["Rehearsal", "Heist"];
const caption = (handle, cue) => callHandle(handle, cue, (dialect, number) => dictionary[dialect][number]);

export function deriveDub(events) {
  return reduce(events, { cue: -1, handles: [initHandle(0), initHandle(1)] }, (s, type, e) => {
    if (type === "next") { s.cue = (s.cue + 1) % 6; return {}; }
    if (type === "swap" && (e.handle === 0 || e.handle === 1)) {
      s.handles = s.handles.map((h, i) => i === e.handle ? initHandle(1 - h.context) : h);
      return { handle: e.handle };
    }
  });
}

function describe(s) {
  if (!s.last) return "The two projectors are ready because each handle has its own subtitle dictionary.";
  if (s.last.kind === "swap") return `Handle ${s.last.handle + 1} now uses the ${names[s.handles[s.last.handle].context].toLowerCase()} dictionary because you replaced its context; the film and cue did not change.`;
  const [a, b] = s.handles.map((h) => caption(h, s.cue));
  return `Cue ${s.cue + 1} reads “${a}” and “${b}” because each handle looks it up in its own dictionary.`;
}

// A single shot list goes through both projectors, with the same blocking and props.
const marks = [
  [52, 133, 0, "M54 133l25 9m15-9-24 8"], [73, 133, 0, "M145 42h19m-15-6h11"],
  [88, 135, 1, "M111 111h26l7 23h-39z M115 112q0-12 9-12t9 12"],
  [112, 134, 1, "M139 84l10-7m-6 15 13-1"],
  [133, 130, 1, "M41 32h19v10H41z M60 34l11-6v15l-11-3z"],
  [155, 124, 1, "M185 60v64m0-63-31 16v48h31"],
];

function shot(cue) {
  const [x, ground, carrying, detail] = marks[cue];
  return sRect(8, 24, 222, 141, { fill: SOFT, rx: 0 })
    + path("M8 135l68-35h91l63 28v37H8z", { fill: RING })
    + path("M166 115V52h32v66z", { fill: MID })
    + path("M171 111V60h20v51z", { fill: SOFT })
    + path("M31 25v70l23-21V25zm167 0v59l31 19V25z", { fill: MID })
    + path("M16 150l63-33h100l40 21", { stroke: MID })
    + path(detail, { stroke: INK, sw: 1.8 })
    + sCircle(x, ground - 54, 7, { fill: INK })
    + path(`M${x - 6} ${ground - 46}h12l5 23-5 3 6 19h-7l-6-16-5 16h-7l6-21-5-3z`, { fill: INK })
    + (carrying ? path(`M${x + 9} ${ground - 29}l6 8h13l2 15h-17l2-15`, { fill: INK, stroke: INK }) : "");
}

function frame(s, index) {
  const x = index ? 289 : 33, handle = s.handles[index];
  const captionLine = s.cue < 0 ? "" : caption(handle, s.cue);
  const holes = Array.from({ length: 10 }, (_, i) =>
    sRect(8 + i * 22, 8, 11, 6, { fill: BG, rx: 1 }) + sRect(8 + i * 22, 212, 11, 6, { fill: BG, rx: 1 })).join("");
  return `<g transform="translate(${x} 77)" data-frame="${s.cue + 1}" data-dictionary="${handle.context}">`
    + sRect(0, 0, 238, 226, { fill: INK, rx: 2 })
    + holes
    + (s.cue < 0 ? sRect(8, 24, 222, 141, { fill: BG, rx: 0 }) + path("M111 94h16m-8-8v16", { stroke: RING }) : shot(s.cue))
    + sText(119, 190, captionLine || "Waiting for a cue", { size: 14, fill: INV, weight: 600 })
    + sText(119, 250, s.cue < 0 ? names[handle.context] : `${names[handle.context]} · cue ${s.cue + 1}`, { size: 14 })
    + "</g>";
}

function draw(s) {
  const reading = s.cue < 0 ? "" : s.handles.map((h) => caption(h, s.cue)).join(" / ");
  return { markup: frame(s, 0) + frame(s, 1), label: `Two prints of the same film frame. ${reading} ${s.report}` };
}

export default simulation({
  example: "meta", slug: "dub-the-film", title: "Dub the same film twice", use: "bend",
  line: "In one screening the bag is a prop; in the other it is the point.",
  derive: deriveDub, describe, draw,
  motion(s) {
    if (s.last.kind === "swap") {
      const x = s.last.handle ? 408 : 152;
      return flight([x, 313], [x, 239]);
    }
    return { ms: 320, draw(p) {
      const y = 100 + 114 * p;
      return path(`M42 ${y}h220m36 0h220`, { stroke: RING, sw: 1.4 });
    } };
  },
  thumb: '<g transform="rotate(-12 22 22)"><rect x="5" y="12" width="34" height="22" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 18h34M5 28h34m-22-10v10m10-10v10m-15-16v6m8-6v6m8-6v6m7-6v6M12 28v6m8-6v6m8-6v6m7-6v6" stroke="currentColor"/><polygon points="19,19 24,22.5 19,26" fill="var(--blue)"/></g>',
  buttons: () => [press("Play next cue", "next"), press("Swap the left dictionary", "swap", false, { handle: 0 }), press("Swap the right dictionary", "swap", false, { handle: 1 })],
  rule: () => `// ctx.id.name is enough for the object’s own name, when available.
// One object name cannot tell two handles which dictionary to use.
return dictionary[handle.context][cue];`,
});

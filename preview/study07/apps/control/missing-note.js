import { sCircle, sRect, sText } from "../../draw.js";
import { BG, INK, INV, MID, RING, SOFT, flight, path, press, reduce, ripple, simulation } from "../simulation.js";
import { lagging, receive } from "./control.js";
import { bandAudio, scoreNotes } from "./band-audio.js";

export const phrase = Object.freeze([55, 59, 76, 62]);
export const struck = 2;
export const hasNote = (version, beat) => version % 2 === 0 || beat !== struck;

export function deriveMissingNote(events) {
  return reduce(events, { version: 0, copies: [0, 0, 0, 0] }, (s, type) => {
    if (type === "edit" && lagging(s.copies, s.version) < 0) {
      s.copies = receive(s.copies, 0, ++s.version);
      return { reader: 0 };
    }
    if (type === "pass") {
      const reader = lagging(s.copies, s.version);
      if (reader < 0) return;
      s.copies = receive(s.copies, reader, s.version);
      return { reader };
    }
    if (type === "play") return {};
  });
}

function describe(s) {
  const sounding = s.copies.filter((v) => hasNote(v, struck)).length;
  const sound = sounding === 1 ? "sounds" : "sound";
  if (!s.last) return "All four players sound the high note because it is in every copy of the score.";
  if (s.last.kind === "edit") return s.version % 2
    ? "The first player leaves a hole on beat three because it got the crossed-out score; the other three still have the note."
    : "The first player puts the high note back because it got the restored score; the other three still leave a hole.";
  if (s.last.kind === "pass") return `Player ${s.last.reader + 1} got edition ${s.version + 1}, and ${sounding} of four still ${sound} beat three because copies change one at a time here.`;
  return `${sounding} of four ${sound} the high note on beat three because each plays the edition on its stand.`;
}

const players = [
  // Each object is cut from a different silhouette, at roughly the scale of its score.
  ["M3 42q-10-9 2-17 8-5 12 1l17-20 4 3-16 21q6 9-5 15Q9 50 3 42z", "M4 41 36 8m-29 22 17 2"],
  ["M0 22h23l15-9v20l-15-8h-4v8h9v4H13V25H0z", "M11 22v-6m6 6v-8m6 8v-6"],
  ["M5 43l-4-3L26 5l5 4-18 28 1 5-5 6z", "M8 39 28 10m-9 15h4m-9 7h4"],
  ["M1 22l37-7 6 15-38 9z M8 35v11h3V35m25-6v12h3V29", "M8 23l4 14m2-16 4 14m2-15 4 13m2-14 4 13m2-14 4 13"],
];
const perches = [[57, 187], [181, 227], [306, 218], [432, 166]];

function score(x, y, v, index) {
  const [body, detail] = players[index];
  const active = hasNote(v, struck);
  const staff = [13, 19, 25].map((dy) => path(`M4 ${dy}h86`, { stroke: RING, sw: .8 })).join("");
  const notes = [14, 33, 54, 75].map((cx, i) => {
    const cy = [24, 21, 10, 19][i];
    if (i === struck && !active) return path(`M${cx - 6} 6l12 10m0-10-12 10`, { stroke: MID, sw: 2.2 });
    return sCircle(cx, cy, i === struck ? 5 : 3.4, { fill: INK })
      + path(`M${cx + 3} ${cy}v${i === struck ? 16 : -9}`, { stroke: INK });
  }).join("");
  return `<g transform="translate(${x} ${y})" data-player="${index + 1}" data-high="${active}" data-edition="${v + 1}">`
    + path("M7 56h78l-8 9H14z M46 61v65m0-3-19 10m19-10 19 10", { stroke: INK, sw: 2 })
    + path("M0 0h93v55H0z", { fill: BG, stroke: INK })
    + staff + notes + sText(47, 45, `Edition ${v + 1}`, { size: 13 })
    + `<g transform="translate(24 76)">` + path(body, { fill: INK }) + path(detail, { stroke: INV, sw: .8 }) + "</g></g>";
}

function draw(s) {
  const crossed = s.version % 2;
  const stand = path("M206 64l151-13 13 78-152 13z", { fill: INK })
    + path("M218 72l128-11 10 54-130 11z", { fill: SOFT })
    + path("M238 95l93-8m-91 18 93-8", { stroke: RING })
    + sCircle(282, 89, 11, { fill: crossed ? SOFT : INK, stroke: INK, sw: 2 })
    + path("M291 89V68", { stroke: INK, sw: 3 })
    + (crossed ? path("M266 105l31-31m-30 2 34 29", { stroke: INK, sw: 4 }) : "")
    + path("M286 136v31m0-4-23 13m23-13 23 13", { stroke: INK, sw: 2 });
  const markup = stand + path("M31 328q238 64 503-8M58 350q220 56 449-4", { stroke: RING })
    + perches.map(([x, y], i) => score(x, y, s.copies[i], i)).join("");
  return { markup, label: `Four instruments with separate scores; the conductor’s high note is ${crossed ? "struck out" : "in the score"}. ${s.report}` };
}

export default simulation({
  example: "control", slug: "missing-note", title: "Conduct by taking notes away", use: "bend",
  line: "The loudest instruction in this score is an empty beat.",
  derive: deriveMissingNote, describe, draw,
  audio: (window) => bandAudio(window, (s) => scoreNotes(s.copies, phrase, struck, hasNote)),
  motion(s) {
    if (s.last.kind === "edit" || s.last.kind === "pass") {
      const [x, y] = perches[s.last.reader];
      return flight([282, 106], [x + 54, y + 10]);
    }
    return ripple(282, 90, 12);
  },
  thumb: '<path d="M7 29q0-5 8-7l6-1V6l13-2v5l-9 2v15q0 8-9 10-9 2-9-7z" fill="currentColor"/><line x1="5" y1="39" x2="39" y2="12" stroke="var(--blue)" stroke-width="3"/>',
  buttons(s) {
    return [
      lagging(s.copies, s.version) < 0
        ? press(s.version % 2 ? "Put back the high note" : "Cross out the high note", "edit")
        : press("Pass the score to one player", "pass"),
      press("Hear that loop again", "play"),
    ];
  },
  rule: () => `// On this beat, each player consults only its own score.
return version % 2 === 0 || beat !== 2;`,
});

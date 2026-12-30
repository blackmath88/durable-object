import { replay } from "../session/session.js";
import { press } from "../view-simulation.js";
import { dispatch } from "./dispatch.js";
import { sCircle, sLine, sRect, sText, thumbSvg } from "../../draw.js";
import { BG, INK, INV, MID, RED, RING, SOFT, SUB, packet, path, pulse } from "../session/session.js";
import { simulation } from "../view-simulation.js";

const makers = [
  { name: "Venn", allowance: 3, pitch: 164.81, program: ["note", "note"] },
  { name: "Oru", allowance: 2, pitch: 246.94, program: ["work", "work", "work", "note"] },
  { name: "Silt", allowance: 4, pitch: 220, program: ["work", "note"] },
];

export function cartridgeView(events) {
  const s = replay(events, { faulty: true, run: null }, (s, e) => {
    if (e.type === "play") {
      s.run = makers.map(({ pitch, program, allowance }, i) => {
        const code = i === 1 && !s.faulty ? ["note"] : program;
        const readOwn = () => ({ pitch });
        return dispatch(code, allowance, readOwn);
      });
      return { kind: "play" };
    }
    if (e.type === "swap") {
      s.faulty = !s.faulty;
      s.run = null;
      return { kind: "swap" };
    }
  });
  const stopped = Boolean(s.run?.[1].stopped);
  let report = "The pocket synth has three cartridges, each with a separate settings handle and a small allowance.";
  if (s.last?.kind === "swap") report = s.faulty
    ? "Oru’s faulty cartridge is back in the slot, waiting for another turn."
    : "Oru’s spare is in the slot with the same allowance and only its own settings handle.";
  if (s.last?.kind === "play") report = stopped
    ? "Oru went over its allowance and the host played on; the cartridges cannot read each other’s settings because they lack the handles, not because of the allowance."
    : "All three played within their allowances, but each still had only its own settings handle.";
  return { ...s, stopped, makers: makers.map((m) => ({ ...m, program: [...m.program] })), report, controls: [press("Play the cartridges", "play", false, true),
    press(s.faulty ? "Fit Oru’s spare" : "Put the faulty cartridge back", "swap")] };
}

const slots = [[116, 117], [231, 96], [346, 75]];
function drawCartridges(s) {
  const shell = path("M85 220l376-69 27 33-5 109-340 83-47-21-26-99z", { fill: MID, stroke: INK, sw: 2 })
    + path("M85 213l377-70 22 30-7 111-335 79-47-23-23-92z", { fill: INK, stroke: INK, sw: 2 })
    + path("M83 253l52 24 338-79m-377 145 45 21 329-76", { stroke: MID, sw: 1.5 });
  const carts = s.makers.map((maker, i) => {
    const [x, base] = slots[i], rejected = i === 1 && s.stopped, y = base - (rejected ? 38 : 0);
    const body = [
      "M0 18l11-12 73-6 13 13v72L0 101z",
      s.faulty ? "M0 22L17 4l51-4 3 12 10-7 14 9v71L0 101z" : "M0 22L17 4l65-4 13 14v71L0 101z",
      "M0 24L21 6l60-6 15 13v72L0 101z",
    ][i];
    const jack = `<g transform="translate(${x - 5} ${base + 85})">`
      + path("M0 13l104-17v17L0 30z", { fill: BG, stroke: RING, sw: 1.4 })
      + path("M10 19l17-3m10-2 17-3m10-2 17-3m10-2 6-1", { stroke: MID, sw: 1.8 }) + "</g>";
    const contact = path("M10 84l75-13m-67 13v8m13-10v8m13-10v8m13-11v8m13-10v8m13-10v8", { stroke: MID });
    const mark = i === 0 ? path("M19 26l12-2m-12-3 17-3", { stroke: MID, sw: 1.7 })
      : i === 2 ? path("M18 29l8-10 8 7 8-10", { stroke: MID, sw: 1.6 })
        : s.faulty ? path("M67 1l4 14-7 8 12 4", { stroke: rejected ? RED : INK, sw: 2 })
          : path("M20 24l17-3", { stroke: MID, sw: 1.7 });
    return jack + `<g transform="translate(${x} ${y})">`
      + path(body, { fill: i === 2 ? SOFT : SUB, stroke: rejected ? RED : INK, sw: 1.8 })
      + contact + mark + sText(47, 49, maker.name, { size: 17 }) + sText(47, 67, `${maker.allowance} ops`, { size: 13 })
      + "</g>"
      + (rejected ? path(`M${x + 82} ${base + 75}l14 12m-1-15-13 18`, { stroke: RED, sw: 2.2 }) : "");
  }).join("");
  const scope = s.run ? path(s.stopped ? "M10 17h12l8-10 11 21 9-11h13m11 0h6l7-7 8 13 8-6h10"
    : "M10 17h12l8-10 11 21 9-11h11l8-9 9 18 8-9 8-7 8 13 7-6h4", { stroke: INK, sw: 1.8 })
    : sLine(10, 17, 114, 17, { stroke: RING });
  const screen = '<g transform="translate(144 228) rotate(-13)">'
    + sRect(0, 0, 124, 34, { rx: 4, fill: BG, stroke: MID }) + scope + "</g>";
  const keys = '<g transform="translate(143 287) rotate(-13)">'
    + Array.from({ length: 11 }, (_, i) => sRect(22 * i, 0, 21, 54, { rx: 1, fill: INV })).join("")
    + [0, 1, 3, 4, 5, 7, 8, 10].map((i) => sRect(16 + 22 * i, 0, 11, 32, { fill: INK, rx: 0 })).join("") + "</g>";
  const grille = sCircle(422, 242, 36, { stroke: MID })
    + path("M398 236l41-9m-45 18 53-12m-50 21 51-12m-43 19 39-9", { stroke: INV, sw: 1.7 })
    + sCircle(445, 279, 3, { fill: s.run ? INV : MID });
  return { markup: `<g data-ejected="${s.stopped}" data-voices="${s.run?.filter((x) => !x.stopped).length ?? 0}">`
    + shell + carts + screen + grille + keys + "</g>", label: s.report };
}

function cartridgeMotion(s) {
  if (s.last.kind === "swap") return { ms: 460, draw: (p) => packet([278, 156], [278, 191], p) };
  if (s.last.kind === "play") return { ms: 690, draw(p) {
    const i = Math.min(2, Math.floor(p * 3)), t = p * 3 - i;
    const [x, y] = slots[i];
    return i === 1 && s.stopped ? pulse(x + 81, y + 79, 10, t, RED) : packet([x + 46, y + 107], [422, 242], t);
  } };
}

export default simulation({
  slug: "sound-cartridges", title: "Other people's cartridges", use: "use", list: "tenants:sound-cartridges",
  line: "A pocket synth plays three makers’ cartridges, including one with a cracked corner.",
  view: cartridgeView, draw: drawCartridges, motion: cartridgeMotion, rule: () => dispatch.toString(),
  audio(s, speaker) {
    speaker.silence();
    if (s.last.kind !== "play") return;
    for (const [i, take] of s.run.entries()) {
      for (const [j, pitch] of take.notes.entries()) {
        speaker.tone(pitch, i * 0.21 + j * 0.095, 0.21, 0.047, 0.022, i === 2 ? "sine" : "triangle");
      }
    }
  },
  thumb: () => thumbSvg('<g transform="rotate(-23 22 22)"><path d="M11 8h20l5 5v23H8V11z M12 29h20" fill="none" stroke="currentColor" stroke-width="1.8"/>'
    + '<rect x="14" y="13" width="16" height="9" fill="currentColor"/><path d="M15 31v4m5-4v4m5-4v4m5-4v4" stroke="var(--blue)" stroke-width="1.5"/></g>'),
});

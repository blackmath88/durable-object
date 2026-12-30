import { replay } from "../session/session.js";
import { press } from "../view-simulation.js";
import { inside } from "./dispatch.js";
import { sCircle, sLine, sRect, sText, thumbSvg } from "../../draw.js";
import { BG, BLUE, INK, INV, MID, RED, RING, SOFT, SUB, packet, path, pulse } from "../session/session.js";
import { simulation } from "../view-simulation.js";

const W = 220, H = 74;
const artists = ["Fenn", "Tovi", "Neri", "Voss"];
const spares = ["Fenn’s spare", "Tovi’s spare", "Neri’s spare", "Voss’s spare"];
const opening = [97, 123];

// Each dispatch gets a copy of the preceding seam, and nothing else from the poster.
export function strip(index, edge, alternate = false, rogue = false) {
  const [a, b] = edge;
  const jitter = alternate ? 14 : 0;
  const c = [64, 58, 83, 87][index] + Math.round((a - 65) * 0.3) + jitter;
  const d = [159, 169, 141, 146][index] + Math.round((b - 150) * 0.3) - jitter;
  const corners = [
    [[a - 18, 19], [a - 27, 38], [a - 10, 58], [b + 10, 58], [b + 27, 38], [b + 18, 19]],
    [[a - 29, 13], [a - 35, 38], [a - 17, 58], [b + 17, 58], [b + 35, 38], [b + 29, 13]],
    [[a + 9, 23], [a + 19, 41], [a + 3, 60], [b - 3, 60], [b - 20, 42], [b - 13, 23]],
    [[a - 14, 24], [a - 6, 43], [a - 29, 65], [b + 29, 65], [b + 9, 43], [b + 15, 24]],
  ][index];
  const [p, q, r, u, v, w] = corners;
  const points = [[a, 0], rogue ? [-18, 18] : p, q, r, [c, H], [d, H], u, v, w, [b, 0]];
  return { points, edge: [c, d], index, alternate };
}

function revise(prior, variants, start, rogue = false) {
  const result = prior.slice(0, start);
  for (let i = start; i < artists.length; i++) {
    const edge = [...(i === 0 ? opening : result[i - 1].edge)];
    const proposed = strip(i, edge, variants[i], rogue && i === start);
    if (!inside(proposed.points, W, H)) return null;
    result.push(proposed);
  }
  return result;
}

export function corpseView(events) {
  const s = replay(events, { strips: [], variants: [false, false, false, false], selected: 1 }, (s, e) => {
    if (e.type === "unroll" && !s.strips.length) {
      s.strips = revise([], s.variants, 0);
      return { kind: "unroll" };
    }
    if (!s.strips.length) return;
    if (e.type === "choose") {
      s.selected = (s.selected + 1) % artists.length;
      return { kind: "choose" };
    }
    if (e.type === "swap" || e.type === "rogue") {
      const variants = [...s.variants];
      variants[s.selected] = !variants[s.selected];
      const candidate = revise(s.strips, variants, s.selected, e.type === "rogue");
      if (!candidate) return { kind: "refused" };
      s.strips = candidate;
      s.variants = variants;
      return { kind: "swapped" };
    }
  });
  const maker = s.variants[s.selected] ? spares[s.selected] : artists[s.selected];
  const reports = {
    unroll: "Four guests drew one figure because each got just the lower edge of the strip above, not the whole poster.",
    choose: `Strip ${s.selected + 1} is selected, so the next invitation starts with ${maker}’s place.`,
    swapped: s.selected === 3 ? "The bottom strip changed and the rest stayed, because none of the earlier artists sees below its own strip." :
      `Strip ${s.selected + 1} changed along with everything below it, because each artist receives only the seam above.`,
    refused: "The host refused a strip that broke its frame, so the last accepted poster is still intact.",
  };
  return { ...s, maker, report: reports[s.last?.kind] ?? "The poster is still rolled because the four guests have not been asked to draw.",
    controls: s.strips.length ? [press(`Swap the artist on strip ${s.selected + 1}`, "swap", false, true),
      press("Select the next strip", "choose"), press("Invite a rule-breaker", "rogue")] :
      [press("Unroll the poster", "unroll", false, true)],
  };
}

function printStrip(p, index) {
  const [[a], , , , [c], [d], , , , [b]] = p.points;
  const rim = [INK, MID, INK, INK][index], lift = p.alternate ? 8 : 0;
  const at = (u, t) => (a * (1 - u) + b * u) * (1 - t) + (c * (1 - u) + d * u) * t;
  let marks;
  if (index === 0) { // cut-paper eyes in a dark head
    marks = sCircle(at(0.26, 0.47), 32 + lift, 8, { fill: INV })
      + sCircle(at(0.73, 0.47), 32 - lift, 5, { fill: INV })
      + path(`M${at(0.35, 0.72)} 51q13 10 28-4`, { stroke: INV, sw: 1.6 });
  } else if (index === 1) { // woodcut across the jacket
    marks = Array.from({ length: 10 }, (_, i) => {
      const x = at(i / 10, 0.52);
      return path(`M${x - 3} 52l${p.alternate ? 16 : 9} -25`, { stroke: INV, sw: 1.1 + (i % 3) * 0.5 });
    }).join("");
  } else if (index === 2) { // two quick sweeps of the pen
    marks = path(`M${at(0.23, 0.2)} 14q-7 33 ${at(0.17, 0.9) - at(0.23, 0.2)} 51
      M${at(0.79, 0.2)} 12q9 31 ${at(0.76, 0.9) - at(0.79, 0.2)} 53`,
    { stroke: INK, sw: p.alternate ? 2 : 3.2 })
      + path(`M${at(0.44, 0.14)} 10q8 20 -3 40m11-28 4 25`, { stroke: MID, sw: 1.4 });
  } else { // heel blocks and pin-pricked soles
    marks = path(`M${at(0.35, 0.25)} 14l-2 34m${at(0.73, 0.25) - at(0.35, 0.25)} -34 3 34`, { stroke: INV, sw: 3 })
      + [0.09, 0.19, 0.27, 0.35, 0.65, 0.74, 0.84, 0.93].map((u, i) =>
        sCircle(at(u, 0.8), 63 - (i % 2) * 3, p.alternate ? 1.35 : 2, { fill: INV })).join("");
  }
  const coords = p.points.map((xy) => xy.join(" ")).join(" ");
  return `<svg x="169" y="${53 + H * index}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="hidden" data-strip="${index}">`
    + sRect(0, 0, W, H, { rx: 0, fill: index % 2 ? SOFT : SUB })
    + `<polygon points="${coords}" fill="${index === 2 ? BG : rim}" stroke="${rim}" stroke-width="1.6"/>`
    + marks + sLine(0, 0, W, 0, { stroke: RING }) + "</svg>";
}

function drawCorpse(s) {
  if (!s.strips.length) {
    const rolled = path("M160 184l230-43 16 70-225 59z", { fill: SUB, stroke: INK, sw: 2 })
      + path("M178 256l221-58m-230 43 225-54m-218 47 217-57", { stroke: RING })
      + '<ellipse cx="176" cy="226" rx="27" ry="45" transform="rotate(-17 176 226)" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>'
      + path("M180 255c-28-7-31-59-11-55 16 5 20 33 12 39-9 6-14-14-11-22", { stroke: MID })
      + path("M274 163l22 79m-17-80 22 78", { stroke: INK, sw: 1.4 });
    return { markup: rolled, label: s.report };
  }
  const refused = s.last?.kind === "refused";
  const y = 53 + H * s.selected;
  const poster = sRect(161, 41, 236, 320, { fill: BG, stroke: INK, rx: 0 })
    + sLine(154, 43, 404, 43, { stroke: INK, sw: 4 })
    + sLine(154, 359, 404, 359, { stroke: INK, sw: 4 })
    + s.strips.map(printStrip).join("");
  const selected = path(`M403 ${y + 5}h7v64h-7`, { stroke: refused ? RED : MID, sw: 2 })
    + (refused ? path(`M431 ${y + 30}l12 12m0-12-12 12`, { stroke: RED, sw: 2.2 }) : "");
  const names = artists.map((name, i) => sText(145, 53 + H * i + 41,
    s.variants[i] ? spares[i] : name, { anchor: "end", size: 14, fill: MID })).join("");
  return { markup: `<g data-refused="${refused}">` + poster + selected + names + "</g>", label: s.report };
}

function posterMotion(s) {
  const y = 53 + H * s.selected;
  if (s.last.kind === "refused") return { ms: 390, draw: (p) => pulse(437, y + 36, 8, p, RED) };
  if (s.last.kind === "unroll") return { ms: 650, draw(p) {
    const line = 53 + 296 * p;
    return sRect(169, line, 220, 349 - line, { fill: SUB, rx: 0 })
      + sLine(168, line, 390, line, { stroke: INK, sw: 3 });
  } };
  if (s.last.kind === "swapped") return { ms: 570, draw: (p) => packet([392, y + 1], [392, 349], p) };
}

export default simulation({
  slug: "exquisite-corpse", title: "Exquisite corpse", use: "bend", list: "tenants:exquisite-corpse",
  line: "Four guests make one figure without being allowed to see the whole sheet.",
  view: corpseView, draw: drawCorpse, motion: posterMotion,
  rule: () => inside.toString() + "\n\n// Pass a copy of the preceding seam; reject before replacing the sheet.\nconst proposed = strip(i, [...edge], alternate, rogue);\nif (!inside(proposed.points, 220, 74)) return null;",
  thumb: () => thumbSvg(path("M10 4h24v36H10z M10 13h24m-24 9h24m-24 9h24", { stroke: "currentColor", sw: 1.4 })
    + path("M19 6h6l3 5-3 3 6 7-4 3-2 6 5 7H14l6-7-3-6-4-3 6-7-3-3z", { fill: "currentColor" })
    + '<polyline points="33,15 37,15 37,21 33,21" fill="none" stroke="var(--blue)" stroke-width="1.4"/><circle cx="23" cy="10" r="1" fill="none"/>'),
});

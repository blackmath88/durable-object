import { sCircle, sRect, sText } from "../../draw.js";
import { BG, INK, INV, MID, RED, RING, SOFT, flight, path, press, reduce, ripple, simulation } from "../simulation.js";
import { beyond } from "./stream.js";

const start = (run) => ({ run, delivered: 0, produced: 1 + run % 2, fault: 2 + run % 2, stopped: null });
const stopAfter = (page, fault) => page === fault;

export function derivePress(events) {
  return reduce(events, start(0), (s, type) => {
    if (type === "restart" && s.stopped) { Object.assign(s, start(s.run + 1)); return {}; }
    if (s.stopped) return;
    if (type === "cancel") { s.stopped = "early"; return {}; }
    if (type === "read") {
      s.delivered++;
      s.produced += s.delivered % 2 ? 2 : 1;
      if (stopAfter(s.delivered, s.fault)) s.stopped = "broken";
      return {};
    }
  });
}

function describe(s) {
  const surplus = beyond(s.produced, s.delivered);
  const sheets = `${surplus} ${surplus === 1 ? "sheet was" : "sheets were"} already past the rollers`;
  if (s.stopped === "early") return `The reader cancelled early, but ${sheets}; cancellation cannot unprint them.`;
  if (s.stopped === "broken") return `The reader cancelled at broken page ${s.delivered}, but ${sheets}; that count belongs to this run.`;
  if (s.last?.kind === "read") return `Page ${s.delivered} passed, so the reader can ask for another while ${surplus} ${surplus === 1 ? "sheet waits" : "sheets wait"} past the rollers.`;
  return `The reader is waiting for page 1 while ${surplus} ${surplus === 1 ? "sheet waits" : "sheets wait"} past the rollers.`;
}

const lines = "M0 0h44m-44 7h52m-52 7h40";

function draw(s) {
  const surplus = beyond(s.produced, s.delivered);
  const pile = Array.from({ length: surplus }, (_, j) => {
    const x = 251 + j * 16, y = 206 + j * 15;
    return `<g data-surplus-sheet="" transform="translate(${x} ${y})">`
      + path("M0 0h94l27 21H27z", { fill: BG, stroke: INK })
      + path("M22 6h45m-38 5h49m-42 5h44", { stroke: RING, sw: 1 }) + "</g>";
  }).join("");
  const broken = s.stopped === "broken";
  const sheet = !s.delivered ? "" : path("M392 80h104l17 16v98H392z", { fill: BG, stroke: broken ? RED : MID, sw: 1.6 })
    + path("M496 80v16h17", { stroke: broken ? RED : MID })
    + sText(451, 110, `Page ${s.delivered}`, { size: 16 })
    + `<g transform="translate(417 130)">` + path(lines, { stroke: RING }) + "</g>"
    + (broken ? path("M425 125l39 34m-36 0 35-33", { stroke: RED, sw: 3 }) : path("M444 164l6 6 13-14", { stroke: INK, sw: 2 }));
  const arm = path("M49 288h183l42 19H60z M67 307v41h22v-41m146 0v41h21v-41", { fill: INK })
    + path("M78 287V124l34-29h91l24 30v162h-41V135h-70v152z", { fill: INK })
    + path("M106 204h120l43 20H142z", { fill: SOFT, stroke: MID })
    + path("M100 149h98q17 0 17 17t-17 17h-98z M100 189h98q16 0 16 15t-16 15h-98z", { fill: MID, stroke: INK, sw: 2 })
    + [166, 204].map((y) => sCircle(100, y, 16, { fill: SOFT, stroke: INK, sw: 2 })
      + sCircle(100, y, 5, { fill: INK })).join("")
    + path("M84 166H65l-17-20h-8", { stroke: INK, sw: 4 })
    + sCircle(38, 146, 6, { fill: INK })
    + sText(151, 119, s.stopped ? "Press stopped" : "Proof press", { size: 14, fill: INV });
  return {
    markup: path("M254 218h139l50 69H306z M321 288v41m109-41v41", { fill: SOFT, stroke: MID, sw: 2 })
      + arm + pile + sheet + sRect(274, 326, 202, 27, { fill: SOFT, rx: 0 })
      + sText(375, 344, `${surplus} past the rollers`, { size: 15 }),
    label: `A proof press and its output tray. ${s.report}`,
  };
}

export default simulation({
  example: "stream", slug: "first-broken-page", title: "The first broken page", use: "use",
  line: "A stopped press still has warm paper in its tray.",
  derive: derivePress, describe, draw,
  motion(s) {
    if (s.stopped) return flight([388, 181], [220, 203], s.stopped === "broken" ? RED : undefined);
    if (s.last.kind === "read") return flight([217, 204], [391, 177]);
    return ripple(100, 166, 14);
  },
  thumb: '<path d="M5 35h34M10 33V11h23v21M10 11l4-6h14l5 6" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="22" cy="17" rx="8" ry="3" fill="currentColor"/><ellipse cx="22" cy="24" rx="8" ry="3" fill="currentColor"/><path d="M25 25h10l6 7H30z" fill="var(--blue)"/>',
  buttons: (s) => s.stopped
    ? [press("Start another proof", "restart")]
    : [press(s.delivered ? "Read the next page" : "Read the first page", "read"), press("Stop reading early", "cancel")],
  rule: () => `// Cancel at the first fault or when the reader stops early.
if (early || page === fault) return produced - page; // already past the rollers
return null; // read another page`,
});

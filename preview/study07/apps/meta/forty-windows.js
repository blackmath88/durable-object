import { sRect } from "../../draw.js";
import { BG, BLUE, INK, MID, RED, RING, SOFT, SUB, flight, path, press, reduce, ripple, simulation } from "../simulation.js";
import { callHandle, initHandle } from "./meta.js";

const pair = [13, 26];
const enroll = (assigned, claimed) => claimed === assigned ? initHandle(claimed) : null;
const change = (a, i, v) => a.map((old, j) => i === j ? v : old);

export function deriveWindows(events) {
  const places = Array.from({ length: 40 }, (_, i) => i);
  return reduce(events, { places, handles: places.map(initHandle), readings: places.map((i) => (i * 3 + Math.floor(i / 8)) % 5), phone: pair[0] }, (s, type, e) => {
    const phone = s.phone, assigned = s.places[phone];
    if (type === "swap") {
      const [a, b] = pair;
      s.places = change(change(s.places, a, s.places[b]), b, s.places[a]);
      s.handles = change(change(s.handles, a, null), b, null);
      return { window: s.places[phone] };
    }
    if (type === "restart" && s.handles[phone]) {
      s.handles = change(s.handles, phone, null);
      return { window: assigned };
    }
    if (type === "other") {
      s.phone = phone === pair[0] ? pair[1] : pair[0];
      return { window: s.places[s.phone] };
    }
    if (type === "enroll" && !s.handles[phone]) {
      const handle = enroll(assigned, e.claimed);
      if (handle) s.handles = change(s.handles, phone, handle);
      return { ok: Boolean(handle), window: assigned };
    }
    if (type === "read" && Number.isInteger(e.shade) && e.shade >= 0 && e.shade < 5) {
      return callHandle(s.handles[phone], e.shade, (window, shade) => {
        s.readings = change(s.readings, window, shade);
        return { window, ok: true };
      }) ?? { window: assigned, ok: false };
    }
  });
}

function describe(s) {
  const a = s.last;
  if (!a) return "The house accepts a shade from each phone because each already has a handle for its window.";
  if (a.kind === "swap") return "The two moved phones lost their old handles, so neither can change a shade until enrolled in its new window.";
  if (a.kind === "restart") return `Window ${a.window + 1} keeps its last shade, but its phone lost the handle on restart.`;
  if (a.kind === "other") return `Window ${a.window + 1} is in focus because you selected the other phone.`;
  if (a.kind === "enroll") return a.ok
    ? `Window ${a.window + 1} has a new handle because the enrolment matched; it is not saved with the phone’s reading.`
    : `The wrong window was refused before any handle or shade changed, because the phone is assigned to window ${a.window + 1}.`;
  return a.ok
    ? `Window ${a.window + 1} changed shade because the handle supplied the window and the phone sent only a reading.`
    : `Window ${a.window + 1} kept its shade because a reading without an enrolled handle does not count.`;
}

export function windowPosition(i) { return [78 + (i % 8) * 52, 94 + Math.floor(i / 8) * 48]; }

function draw(s) {
  const focused = s.places[s.phone];
  const missing = new Set(s.places.filter((_, phone) => !s.handles[phone]));
  const refused = s.last?.ok === false;
  const shades = s.readings.map((reading, i) => {
    const [x, y] = windowPosition(i);
    const depth = 3 + reading * 3.5;
    return `<g transform="translate(${x} ${y})" data-window="${i + 1}" data-shade="${reading}" data-handle="${!missing.has(i)}">`
      + path("M0 29V10a16 10 0 0 1 32 0v19z", { fill: BG, stroke: i === focused && refused ? RED : INK, sw: i === focused ? 2.8 : 1 })
      + sRect(4, 10, 24, depth, { rx: 0, fill: [SOFT, RING, MID, MID, INK][reading] })
      + path("M-3 31h38", { stroke: INK, sw: i === focused ? 2.8 : 1.1 })
      + (missing.has(i) ? path("M7 5h18", { stroke: i === focused && refused ? RED : MID, sw: 1.2, }) : "")
      + "</g>";
  }).join("");
  const masonry = [87, 135, 183, 231, 279, 331].map((y) => path(`M64 ${y}h433`, { stroke: RING, sw: .8 })).join("");
  const markup = path("M57 355V83h445v272z", { fill: SUB, stroke: INK, sw: 2 })
    + path("M45 83l30-31h412l29 31z M90 52V39h31v13m316 0V39h26v13", { fill: INK })
    + path("M53 88h455M44 357h471M63 345h434", { stroke: INK, sw: 2 })
    + masonry + shades
    + path("M254 354v-13a26 12 0 0 1 52 0v13z", { fill: INK })
    + path("M280 332v21", { stroke: SOFT });
  return { markup, label: `A five-storey facade with forty window shades. Window ${focused + 1} is selected. ${s.report}` };
}

export default simulation({
  example: "meta", slug: "forty-windows", title: "Forty windows", use: "use",
  line: "The house keeps its shades when the phones forget where they are.",
  derive: deriveWindows, describe, draw,
  motion(s) {
    const [x, y] = windowPosition(s.last.window);
    if (s.last.ok === false) return ripple(x + 16, y + 14, 12, RED);
    if (s.last.kind === "read" || s.last.kind === "enroll") return flight([x + 16, y + 31], [x + 16, y + 11], BLUE);
    if (s.last.kind === "restart" || s.last.kind === "swap") return ripple(x + 16, y + 14, 15);
  },
  thumb: '<path d="M3 14 8 7h28l5 7z" fill="currentColor"/><rect x="6" y="15" width="32" height="23" fill="none" stroke="currentColor"/><g fill="currentColor"><rect x="11" y="19" width="4" height="5"/><rect x="20" y="19" width="4" height="5"/><rect x="29" y="19" width="4" height="5"/><rect x="11" y="28" width="4" height="5"/><rect x="29" y="28" width="4" height="5"/></g><rect x="20" y="28" width="4" height="5" fill="var(--blue)"/>',
  buttons(s) {
    const assigned = s.places[s.phone];
    const read = press("Send a shade reading", "read", false, { shade: (s.readings[assigned] + 1) % 5 });
    const swap = press("Swap the two phones", "swap");
    const restart = press("Restart this phone", "restart");
    const other = press("Select the other phone", "other");
    const right = press("Enrol in the right window", "enroll", false, { claimed: assigned });
    const wrong = press("Try the wrong window", "enroll", false, { claimed: s.places[s.phone === pair[0] ? pair[1] : pair[0]] });
    if (!s.handles[s.phone]) {
      if (s.last.kind === "swap" || s.last.kind === "restart") return [read, wrong, right, other];
      return [s.last.kind === "read" ? wrong : right, ...(s.last.kind === "read" ? [right] : [wrong]), read, other];
    }
    return !s.last ? [swap, restart, read, other] : [read, restart, swap, other];
  },
  rule: () => `// Enrol first; reject the wrong window before issuing a handle.
if (claimed !== assigned) return null;
return { context: claimed }; // call the handle with a shade, not a window`,
});

import { sCircle, sText } from "../../draw.js";
import { BG, BLUE, INK, INV, MID, RED, RING, SOFT, flight, packet, path, press, reduce, ripple, simulation } from "../simulation.js";
import { lagging, receive } from "./control.js";

const target = 1;
const limit = (version) => version % 2 ? 12 : 20;
const policy = (version) => version % 2 ? "Evening" : "Daylight";
const decideUnlock = (online, reported) => !online ? "offline" : reported ? "refused" : "unlocked";

export function deriveEvening(events) {
  return reduce(events, { version: 0, copies: [0, 0, 0, 0], riding: true, online: true, reported: false, checks: 0 }, (s, type) => {
    if (type === "publish") {
      s.copies = receive(s.copies, 0, ++s.version);
      return {};
    }
    if (type === "refresh") {
      const reader = s.copies.findIndex((v, i) => v !== s.version && (i !== target || s.online));
      if (reader < 0) return;
      s.copies = receive(s.copies, reader, s.version);
      return { reader };
    }
    if (type === "report") { s.reported = !s.reported; return {}; }
    if (type === "link") { s.online = !s.online; return {}; }
    if (type === "park" && s.riding) { s.riding = false; return {}; }
    if (type === "unlock" && !s.riding) {
      const result = decideUnlock(s.online, s.reported);
      if (s.online) s.checks++;
      s.riding = result === "unlocked";
      return { result };
    }
  });
}

function describe(s) {
  switch (s.last?.kind) {
    case "publish": return `The office published ${policy(s.version).toLowerCase()} limits once, so the lead bike rides at ${limit(s.version)} km/h while other copies can stay old.`;
    case "refresh": return `Bike ${s.last.reader + 1} now uses ${limit(s.version)} km/h and ${s.version % 2 ? "dim" : "full"} lights because it read the published copy.`;
    case "report": return s.reported
      ? `The office marked bike 2 stolen, but ${s.riding ? "it keeps riding" : "it stays parked"} because the flag is checked directly only at the next connected unlock.`
      : "Bike 2’s report was cleared at the office, but the bike will only check at an unlock.";
    case "link": return s.online
      ? "Bike 2 can reach the office again, but it does not ask about theft until an unlock."
      : "Bike 2 uses its own 8 km/h limit and steady light because it is offline, and it cannot unlock there.";
    case "park": return "Bike 2 is parked, so the next unlock can test the office flag.";
    case "unlock": return {
      offline: "Bike 2 stayed locked because it is offline and could not ask the office.",
      refused: "Bike 2 stayed locked because the office says it is reported stolen, even if its riding rule is old.",
      unlocked: "Bike 2 unlocked because the connected check found no theft report; the ride itself still uses its local rule.",
    }[s.last.result];
    default: return "All four bikes ride on the daylight copy because that is the last rule they read.";
  }
}

function buttons(s) {
  const publish = press(`Publish ${policy(s.version + 1).toLowerCase()} rule`, "publish");
  const report = press(s.reported ? "Clear bike 2’s report" : "Report bike 2 stolen", "report");
  const ride = press(s.riding ? "Park bike 2" : "Try to unlock bike 2", s.riding ? "park" : "unlock");
  const link = press(s.online ? "Cut bike 2’s connection" : "Reconnect bike 2", "link");
  const refresh = press("Refresh one riding copy", "refresh");
  const canRefresh = lagging(s.copies.map((v, i) => i === target && !s.online ? s.version : v), s.version) >= 0;
  if (!s.last) return [publish, report, ride, link];
  if (s.last.kind === "publish" && !s.reported) return [report, ride, canRefresh ? refresh : publish, link];
  if (s.reported || !s.online || !s.riding) return [ride, link, report, canRefresh && s.last.kind !== "refresh" ? refresh : publish];
  return [publish, report, ride, canRefresh ? refresh : link];
}

const bikes = [[121, 260, 1.18], [333, 294, 1.40], [260, 177, .86], [421, 211, .98]];

function bicycle(s, i) {
  const [x, y, scale] = bikes[i];
  const offline = i === target && !s.online;
  const parked = i === target && !s.riding;
  const denied = parked && s.last?.kind === "unlock";
  const dim = offline || s.copies[i] % 2 !== 0;
  const speed = offline ? 8 : limit(s.copies[i]);
  const metal = parked ? MID : INK;
  const beam = parked ? "" : path(dim ? "M30-33l33-6v15z" : "M30-33l54-15v32z", { fill: SOFT, stroke: RING, sw: .6 });
  const wheel = (cx) => sCircle(cx, 0, 17, { fill: BG, stroke: metal, sw: 2 })
    + path(`M${cx - 15} 0h30m-15-15v30`, { stroke: RING, sw: .75 })
    + sCircle(cx, 0, 2.4, { fill: metal });
  const rider = parked ? "" : path("M-12-29q1-18 17-28l8 13 14 7-3 5-18-5-8-7-4 14 14 10-7 21h-7l5-18z", { fill: INK })
    + sCircle(10, -63, 7, { fill: INK });
  const lock = parked ? path("M45-17h11v10H45z M47-17v-4a3.5 3.5 0 0 1 7 0v4", { stroke: denied ? RED : MID, sw: 1.5 }) : "";
  const caption = parked ? (offline ? `${i + 1} · offline` : `${i + 1} · locked`) : `${i + 1} · ${speed} km/h`;
  return `<g transform="translate(${x} ${y}) scale(${scale})" data-bike="${i + 1}" data-speed="${speed}" data-parked="${parked}">`
    + beam + wheel(-29) + wheel(35) + path("M-29 0l17-28L0 0h-29m17-28h37L0 0m35 0L23-36h13M-18-30h12", { stroke: metal, sw: 2.7 })
    + rider + lock + "</g>" + sText(x, y + 32, caption, { size: 13, fill: denied ? RED : MID });
}

function draw(s) {
  const markup = path("M30 283q138 29 234-46t264-44M40 315q126 27 230-34t252-62M36 363q136 17 258-30t231-36", { stroke: RING })
    + path("M51 187V94l19-16h82l12 16v93z M48 94l22-21h82l16 21z", { fill: INK })
    + path("M62 145h36v42H62z M111 145h39v28h-39z", { fill: SOFT })
    + path("M87 145v42m46-42v28", { stroke: INK })
    + sText(107, 125, `${policy(s.version)} rule`, { size: 14, fill: INV })
    + (s.reported ? path("M120 159h20m-10-10v20", { stroke: INK, sw: 2 }) : "")
    + path("M186 145h34v27h-34z M203 172v37", { fill: BG, stroke: MID, sw: 1.35 })
    + path("M192 153h22m-22 5h16m-16 5h19", { stroke: MID, sw: 1 })
    + [2, 3, 0, 1].map((i) => bicycle(s, i)).join("");
  return { markup, label: `Four bicycles pass the office with different local light and speed settings. ${s.report}` };
}

export default simulation({
  example: "control", slug: "evening-mode", title: "Evening mode", use: "use",
  line: "A stolen bike can finish a ride but not start the next one.",
  derive: deriveEvening, describe, draw, buttons,
  motion(s) {
    if (s.last.kind === "publish") {
      return { ms: 518, draw: (p) => p < .43
        ? packet([155, 130], [203, 158], p / .43)
        : packet([203, 158], [121, 229], (p - .43) / .57) };
    }
    if (s.last.kind === "refresh") {
      const [x, y] = bikes[s.last.reader];
      return flight([203, 158], [x, y - 31]);
    }
    if (s.last.kind === "unlock") {
      if (s.last.result === "offline") return ripple(404, 272, 9, RED);
      return flight([149, 150], [386, 253], s.last.result === "refused" ? RED : BLUE);
    }
    if (s.last.kind === "report") return ripple(131, 158, 9);
  },
  thumb: '<circle cx="10" cy="30" r="7" fill="none" stroke="currentColor"/><circle cx="33" cy="30" r="7" fill="none" stroke="currentColor"/><path d="M10 30l7-12 5 12zm7-12h11l-6 12 11 0-5-16h6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M29 15l11-3v6z" fill="var(--blue)"/>',
  rule: () => `// Rides use a cached rule or the bike’s offline limits.
if (!online) return "offline";  // do not unlock
return reported ? "refused" : "unlocked"; // office answer at unlock only`,
});

import { clamp01, smoothstep, sCircle, sLine, sRect, sText } from "../../draw.js";
import { people } from "./bus.js";

const ink = "var(--ink)", bg = "var(--bg)", inv = "var(--inv)";
const mid = "var(--mid)", ring = "var(--ring)", blue = "var(--blue)", red = "var(--red)";
const text = (x, y, value, fill = mid, size = 14) => sText(x, y, value, { size, fill });
const line = (x, y, a, b, stroke = ring, sw = 1.4) => sLine(x, y, a, b, { stroke, sw });
const circle = (x, y, r, fill, stroke = "none", sw = 1.6) => sCircle(x, y, r, { fill, stroke, sw });
const path = (points, stroke = ring, width = 1.4) =>
  `<path d="M ${points[0].join(" ")} C ${points.slice(1).map((p) => p.join(" ")).join(", ")}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
const xOf = (actor) => [78, 212, 348, 482][people.indexOf(actor)];
const busIn = [[118, 145], [153, 124], [197, 124], [230, 145]];
const busOut = [[330, 145], [360, 124], [391, 124], [422, 145]];
const busDial = [[280, 222], [247, 215], [247, 199], [270, 192]];
const wire = (actor, role) => {
  const x = xOf(actor), socket = role === "keys" ? 173 : 387;
  return [[x, 130], [x, 215], [socket, 151], [socket, 230]];
};
const reply = (role) => {
  const x = role === "keys" ? 173 : 387;
  return [[x, 230], [x + (280 - x) * 0.6, 235], [280, 214], [280, 240]];
};

function keysIcon(x, y, live, held) {
  const shell = sRect(x - 22, y - 32, 44, 64, { rx: 7, fill: live ? ink : bg, stroke: ink, sw: 1.8 });
  return shell + line(x - 5, y - 23, x + 5, y - 23, live ? inv : ring) +
    [-12, 0, 12].map((dx) => sRect(x + dx - 4.5, y - 12, 9, 27,
      { rx: 1.2, fill: live ? inv : "none", stroke: live ? "none" : ring })).join("") +
    (held && live ? line(x - 3, y + 9, x + 3, y + 9, ink, 2.4) : "") +
    line(x - 7, y + 23, x + 7, y + 23, live ? inv : ring);
}
function speakerIcon(x, y, live) {
  const shell = sRect(x - 26, y - 34, 52, 68, { rx: 6, fill: live ? ink : bg, stroke: ink, sw: 1.8 });
  const detail = live ? inv : ring;
  return shell + circle(x, y - 17, 5, "none", detail) +
    circle(x, y + 9, 15, "none", detail) + circle(x, y + 9, 5, detail);
}
function dialIcon(x, y, live, level) {
  const angle = (-135 + level * 2.7 - 90) * Math.PI / 180;
  const detail = live ? inv : mid;
  return circle(x, y, 26, live ? ink : bg, ink, 1.8) +
    circle(x, y, 15, "none", detail, 1.2) +
    line(x, y, x + 12 * Math.cos(angle), y + 12 * Math.sin(angle), detail, 2.5);
}
function note(x, y, fill = blue) {
  return `<g data-note="" aria-hidden="true">${circle(x - 2, y + 3, 4.3, fill)}
    ${line(x + 2, y + 2, x + 2, y - 10, fill, 2)}
    ${path([[x + 2, y - 10], [x + 5, y - 9], [x + 7, y - 9], [x + 8, y - 6]], fill, 2)}</g>`;
}
function cross(x, y) {
  return line(x - 4, y - 4, x + 4, y + 4, red, 2) + line(x - 4, y + 4, x + 4, y - 4, red, 2);
}
function fourSteps(x, y, on) {
  return [6, 11, 8, 11].map((h, i) => line(x - 18 + i * 12, y + 5, x - 18 + i * 12, y + 5 - h,
    on ? ink : ring, 3)).join("");
}
const noteSent = (a) => ["hold", "release", "phrase"].includes(a?.kind);
const notePlayed = (a) => ["hold", "phrase"].includes(a?.kind);

export function drawNightBus(s, ui, moving = false) {
  const { keys, filter, speaker } = s.jobs;
  const active = Object.keys(s.live).length > 0;
  const refused = s.last?.kind === "refused";
  return path(busIn, keys ? ring : bg) + path(busOut, speaker ? ring : bg) + (filter ? path(busDial) : "") +
    text(95, 55, keys ? `${keys.actor} · keys` : "Keys phone", ink, 17) +
    text(95, 78, !keys ? "No keys connected" : s.dark === keys.actor ? "Phone went dark" : s.held ? "Key held" : "No key held") +
    keysIcon(95, 145, Boolean(keys && keys.actor !== s.dark), s.held) +
    text(95, 195, s.saved.pitch === 60 ? "Saved key: middle C" : `Saved key: ${s.saved.pitch}`) +
    circle(280, 145, 50, active ? ink : bg, ink, 1.8) +
    text(280, 141, "One object", active ? inv : ink, 16) +
    text(280, 163, "One order", active ? inv : mid) +
    text(450, 55, "Speaker", ink, 17) +
    text(450, 78, !speaker ? "Silent · disconnected" : ui?.muted ? "Sound muted" : "Its own clock",
      speaker ? mid : red) +
    speakerIcon(450, 145, Boolean(speaker)) + fourSteps(450, 196, Boolean(speaker)) +
    text(450, 218, speaker ? "Four-step loop" : "Loop stopped") +
    dialIcon(280, 249, Boolean(filter), s.saved.filter) +
    text(322, 245, filter ? `${filter.actor} · dial` : "Dial unplugged", ink, 16).replace('text-anchor="middle"', 'text-anchor="start"') +
    text(322, 268, `Filter saved at ${s.saved.filter}%`).replace('text-anchor="middle"', 'text-anchor="start"') +
    (s.dark && !refused ? text(124, 220, `Permission ${s.pendingClose.permission} ${
      keys?.permission === s.pendingClose.permission ? "still valid" : "has ended"}`, ink) +
      text(124, 242, s.held && keys?.actor === s.dark ? "Note held until notice" : "Close notice not seen") :
      refused ? text(124, 220, s.last.event.permission == null ? "Old connection refused" :
        `Permission ${s.last.event.permission} refused`, red) :
        s.last?.kind === "join" && s.last.event.role === "keys" ? text(124, 220, `New permission ${keys.permission}`) : "") +
    (moving ? "" : refused ? cross(216, 145) : notePlayed(s.last) && speaker ? note(404, 145) : "") +
    text(280, 316, "One order does not mean one moment.", ink, 15) +
    text(280, 344, "An open ordinary WebSocket keeps the object in memory.") +
    text(280, 370, "Connections are memory; saved settings are storage.");
}

function person(s, actor) {
  const x = xOf(actor), live = s.live[actor] && s.dark !== actor;
  return circle(x, 78, 7, live ? ink : bg, ink, 1.5) +
    `<path d="M ${x - 11} 102 Q ${x - 11} 90 ${x} 90 Q ${x + 11} 90 ${x + 11} 102 Z" fill="${live ? ink : bg}" stroke="${ink}" stroke-width="1.5"/>` +
    text(x, 121, actor, live ? ink : mid, 16) +
    circle(x, 130, 2.4, bg, live ? ink : ring, 1.3);
}
function cable(actor, role) {
  const w = wire(actor, role), [x, y] = w[3];
  return path(w, bg, 8) + path(w, ink, 4) + line(x, y - 7, x, y + 7, ink, 7);
}
export function drawPatch(s, ui, moving = false) {
  const { keys, filter, speaker } = s.jobs;
  const a = s.last;
  const links = people.filter((actor) => s.live[actor]).map((actor) => {
    const x = xOf(actor);
    return path([[x, 69], [x, 37], [280 + (x - 280) * 0.26, 33], [280, 33]]);
  }).join("");
  return links + circle(280, 34, 15, Object.keys(s.live).length ? ink : bg, ink) + text(280, 61, "One object") +
    (speaker && keys ? path(reply("keys")) : "") +
    (speaker && filter ? path(reply("filter")) : "") +
    (filter ? cable(filter.actor, "filter") : "") + (keys ? cable(keys.actor, "keys") : "") +
    people.map((actor) => person(s, actor)).join("") +
    keysIcon(173, 268, Boolean(keys), s.held) +
    speakerIcon(280, 273, Boolean(speaker)) +
    dialIcon(387, 268, Boolean(filter), s.saved.filter) +
    circle(173, 230, 4, keys ? ink : bg, ink) + circle(387, 230, 4, filter ? ink : bg, ink) +
    text(173, 324, keys ? "Keys to speaker" : "Keys unplugged", ink, 16) +
    text(280, 324, speaker ? "Speaker" : "Silent", speaker ? ink : red, 16) +
    text(387, 313, filter ? "Filter dial" : "Dial unplugged", ink, 16) +
    text(387, 334, `Saved at ${s.saved.filter}%`) +
    (moving ? "" : a?.kind === "unplugged" ? note(xOf(a.actor), 146) :
      a?.kind === "refused" ? cross(xOf(a.actor), 146) :
      notePlayed(a) && keys ? note(155, 213) : "") +
    text(280, 368, !speaker ? "Silent: the speaker is disconnected." :
      ui?.muted ? "Sound muted; the speaker still has its own clock." : "The cables choose who plays; only the speaker keeps the beat.",
      speaker ? mid : red);
}

function emit(points, t, shape) {
  const u = smoothstep(clamp01(t));
  const m = 1 - u;
  const weights = [m ** 3, 3 * m * m * u, 3 * m * u * u, u ** 3];
  const [x, y] = [0, 1].map((axis) => points.reduce((v, p, i) => v + p[axis] * weights[i], 0));
  return shape(x, y);
}
const dot = (x, y) => circle(x, y, 4.3, blue);
function across(first, second, t, shape) {
  return t < 0.49 ? emit(first, t / 0.49, shape) :
    second && t > 0.55 ? emit(second, (t - 0.55) / 0.45, shape) : "";
}
function pulse(x, y, r, t, color = blue) {
  return sCircle(x, y, r + t * 9, { fill: "none", stroke: color, sw: 1.8, opacity: 1 - t });
}
export function moveNightBus(s, t) {
  const a = s.last;
  const { role } = a.event;
  if (noteSent(a)) return across(busIn, s.silent ? null : busOut, t, notePlayed(a) ? note : dot);
  if (a.kind === "turn") return t < 0.75 ? emit(busDial, t / 0.75, dot) : pulse(280, 145, 52, (t - 0.75) / 0.25);
  if (a.kind === "refused") return emit([[118, 145], [153, 124], [184, 124], [212, 145]], t * 1.22,
    t < 0.75 ? note : (x, y) => note(x, y, red));
  if (a.kind === "join") return pulse(role === "speaker" ? 450 : 95, 145, 38, t);
  if (a.kind === "return") return pulse(280, 145, 52, t);
  if (a.kind === "close" || a.kind === "dark") {
    return pulse(role === "speaker" ? 450 : 95, 145, 37, t, ring);
  }
  if (a.kind === "plug" || a.kind === "pull")
    return pulse(role === "filter" ? 280 : 95, role === "filter" ? 249 : 145, 34, t, ring);
  if (a.kind === "unplugged")
    return emit([[115, 145], [121, 142], [128, 141], [134, 140]], t, note);
  return "";
}
export function movePatch(s, t) {
  const a = s.last;
  const { role } = a.event;
  if (noteSent(a) || a.kind === "turn") {
    return across(wire(a.actor, role), s.silent ? null : reply(role), t, notePlayed(a) ? note : dot);
  }
  if (a.kind === "plug") return emit(wire(a.actor, role), t, dot);
  if (a.kind === "pull") return emit(wire(a.actor, role), 1 - t, (x, y) => pulse(x, y, 2, t, ink));
  if (a.kind === "unplugged" || a.kind === "refused") {
    const x = xOf(a.actor);
    return emit([[x, 133], [x - 3, 145], [x + 3, 155], [x, 158]], t,
      a.kind === "unplugged" ? note : (x, y) => note(x, y, red));
  }
  if (["join", "return", "close", "dark"].includes(a.kind)) {
    return role === "speaker" ? pulse(280, 273, 37, t, ring) :
      pulse(xOf(a.actor), 89, 15, t, ring);
  }
  return "";
}

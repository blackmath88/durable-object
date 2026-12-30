import { replay } from "../session/session.js";
import { press } from "../view-simulation.js";
import { handoff, placement } from "./handoff.js";
import { sCircle, sLine, sRect, sText, thumbSvg } from "../../draw.js";
import { BLUE, INK, INV, MID, RING, SUB, packet, path, pulse } from "../session/session.js";
import { simulation } from "../view-simulation.js";

export const addressSeed = () => [2, 3, 4].map((to) => ({ id: `past-${to}`, type: "move", to }));

export function route(forwards, start) {
  const stops = [start];
  while (Object.hasOwn(forwards, stops.at(-1))) stops.push(forwards[stops.at(-1)]);
  return stops;
}

export function addressView(events) {
  const s = replay(events, {
    ...placement(1, ["ink study"]), diary: [1], from: 1, card: null,
  }, (s, e) => {
    if (e.type === "move" && e.to === s.owner + 1) {
      handoff(s, "close", e.to);
      handoff(s, "copy");
      handoff(s, "publish");
      s.diary.push(e.to);
      return { kind: "moved" };
    }
    if (e.type === "address" && s.diary.includes(e.from)) {
      s.from = e.from;
      return { kind: "chosen" };
    }
    if (e.type === "send") {
      s.card = route(s.forwards, s.from);
      return { kind: "sent" };
    }
    if (e.type === "shorten") {
      const stops = route(s.forwards, s.from);
      if (stops.length < 3) return;
      for (const stop of stops.slice(0, -1)) s.forwards[stop] = s.owner;
      s.card = route(s.forwards, s.from);
      return { kind: "shortened" };
    }
  });
  const ages = [...new Set([1, Math.max(1, s.owner - 1), s.owner])];
  const next = ages[(ages.indexOf(s.from) + 1) % ages.length];
  const hops = s.card ? s.card.length - 1 : 0;
  const visibleLast = s.last?.index < addressSeed().length && events[s.last.index]?.id?.startsWith("past-") ? "" : s.last?.kind;
  const reports = {
    moved: `The artwork moved to No. ${s.owner} only after the old place stopped writing and sent its copy.`,
    chosen: `The next card is addressed to No. ${s.from}; choosing an address does not change where the artwork lives.`,
    sent: hops ? `The card reached No. ${s.card.at(-1)} in ${hops} ${hops === 1 ? "hop" : "hops"} ${hops === 1 ? "because the old note points straight there" : "because each old address sent it onward"}.` :
      "The card arrived with no forwarding stamp because it went straight to the current address.",
    shortened: "The new card took just one hop because the old notes point straight to the current address, but the diary still has every stop.",
  };
  const unopened = s.diary.length === 1 ? "The artwork is still at its first address, and no card has left yet."
    : `The artwork has already moved ${s.diary.length - 1} times, and the next card still says No. ${s.from}.`;
  return { ...s, hops, report: reports[visibleLast] ?? unopened,
    controls: [
      press("Post the card", "send", false, true),
      press(`Address it to ${next}`, "address", next === s.from, false, { from: next }),
      press("Move the artwork again", "move", false, false, { to: s.owner + 1 }),
      press("Shorten the route and repost", "shorten", route(s.forwards, s.from).length < 3),
    ],
  };
}

function stampLayout(hops) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(hops * 2.6)));
  const rows = Math.max(1, Math.ceil(hops / cols));
  const pitch = Math.min(20, 198 / cols, 65 / rows);
  return { pitch, at: (i) => [68 + (i % cols) * pitch + pitch / 2, 247 + Math.floor(i / cols) * pitch + pitch / 2] };
}

function stampField(hops) {
  const { pitch, at } = stampLayout(hops);
  return Array.from({ length: hops }, (_, i) => {
    const [x, y] = at(i);
    return sCircle(x, y, pitch * 0.39, { stroke: BLUE, sw: Math.min(1.3, pitch / 5) })
      + sLine(x - pitch * 0.2, y + pitch * 0.14, x + pitch * 0.2, y - pitch * 0.14, { stroke: BLUE, sw: Math.min(1.2, pitch / 5) });
  }).join("");
}

function drawAddress(s) {
  const art = path("M399 71l47-18 59 20v91l-106 1z", { fill: INK, stroke: INK, sw: 2 })
    + path("M408 78l38-14 48 16v72h-86z", { fill: INV })
    + path("M415 144c10-8 12-29 22-41s28-10 42 21l8 20z", { fill: INK })
    + path("M432 144c4-26 15-37 23-26 5 7 6 16 11 26z", { fill: INV })
    + sCircle(471, 89, 7, { stroke: MID })
    + sText(451, 188, `Now at ${s.owner}`, { size: 15 });
  const card = path("M44 174h335v161H44z", { fill: SUB, stroke: INK, sw: 2 })
    + path("M279 192v124m18-47h61m-61 11h49", { stroke: RING })
    + path("M327 194h32v29h-32z M334 216l7-12 5 7 5-4 3 9z", { stroke: MID })
    + sText(72, 210, s.card ? `Card to ${s.card[0]}` : "Unposted card", { anchor: "start", size: 18 })
    + sText(296, 251, s.card ? `${s.hops} ${s.hops === 1 ? "hop" : "hops"}` : "No stamps", { anchor: "start", size: 14 })
    + (s.card ? sText(296, 306, `At ${s.card.at(-1)}`, { anchor: "start", size: 14 }) : "")
    + stampField(s.hops);
  const notebook = path("M384 229q40-14 70 3 33-16 71-2v107q-37-11-71 5-33-14-70-1z", { fill: SUB, stroke: INK, sw: 1.5 })
    + path("M454 233v108m-70 5q39-15 70 2 38-15 71-6", { stroke: MID })
    + sText(454, 221, `Diary: ${s.diary.length} stops`, { size: 14 });
  const stops = s.diary.map((stop, i) => {
    const pitch = Math.min(9, 55 / Math.ceil(s.diary.length / 14));
    const x = 397 + (i % 14) * 8.6 + (i % 14 >= 7 ? 2 : 0), y = 258 + Math.floor(i / 14) * pitch;
    return `<g data-stop="${stop}">` + sLine(x, y, x + 3.8, y, { stroke: INK, sw: Math.min(1.35, pitch / 4) }) + "</g>";
  }).join("");
  return { markup: `<g data-hops="${s.card ? s.hops : "unposted"}" data-owner="${s.owner}">` + art + card + notebook + stops
    + sText(212, 149, `Next card to ${s.from}`, { size: 16 }) + "</g>", label: s.report };
}

function addressMotion(s) {
  switch (s.last.kind) {
    case "moved": return { ms: 590, draw: (p) => packet([455, 270], [449, 142], p) };
    case "chosen": return { ms: 400, draw: (p) => packet([211, 157], [72, 179], p) };
    case "sent": case "shortened": {
      if (!s.hops) return { ms: 490, draw: (p) => packet([374, 194], [447, 167], p) };
      const { at } = stampLayout(s.hops);
      return { ms: 680, draw(p) {
        const n = Math.min(s.hops - 1, Math.floor(p * s.hops));
        return pulse(...at(n), 6, p * s.hops - n);
      } };
    }
  }
}

export default simulation({
  slug: "forwarding-address", title: "Forwarding addresses", use: "bend", list: "load:forwarding-address",
  line: "A small artwork moves house more often than its correspondents update their address books.",
  seed: addressSeed, view: addressView, draw: drawAddress, motion: addressMotion,
  rule: () => route.toString() + "\n\n// After delivery, shorten notes without editing the diary:\nfor (const stop of stops.slice(0, -1)) forwards[stop] = owner;",
  thumb: () => thumbSvg('<rect x="4" y="12" width="36" height="23" rx="1" transform="rotate(-13 22 22)" fill="none" stroke="currentColor" stroke-width="1.7"/>'
    + '<circle cx="13" cy="24" r="4" fill="none" stroke="var(--blue)" stroke-width="1.5"/>'
    + path("M24 19l10-2m-9 7 10-2m-21 7 4-6", { stroke: "currentColor" })),
});

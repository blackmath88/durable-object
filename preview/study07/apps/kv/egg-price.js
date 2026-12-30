import { sCircle, sLine, sRect, sText } from "../../draw.js";
import { BG, INK, INV, MID, RED, RING, SOFT, flight, path, press, reduce, ripple, simulation } from "../simulation.js";
import { deliver } from "./kv.js";

const first = Object.freeze({ edition: 1, price: 4 });
const sides = ["West", "East"];
const nextPrice = (price) => price === 8 ? 4 : price + 1;
const publish = (posted, farm, ok) => ok ? farm : posted;

export function deriveEggPrice(events) {
  return reduce(events, { farm: first, posted: first, copies: [first, first], receipts: [null, null], triedEast: first, failed: false }, (s, type, e) => {
    if (type === "set" && s.farm === s.posted) {
      s.farm = { edition: s.farm.edition + 1, price: nextPrice(s.farm.price) };
      return {};
    }
    if (type === "publish" && s.farm !== s.posted) {
      // Scripted: every second edition fails once, and the resend goes through.
      const ok = s.failed || s.farm.edition % 2 === 1;
      s.posted = publish(s.posted, s.farm, ok);
      s.failed = !ok;
      return { ok };
    }
    if (type === "read" && (e.reader === 0 || e.reader === 1)) {
      const reader = e.reader;
      // East's first read of a new edition still sees yesterday's copy.
      if (reader === 0 || s.triedEast === s.posted) s.copies = deliver(s.copies, reader, s.posted);
      if (reader === 1) s.triedEast = s.posted;
      s.receipts = deliver(s.receipts, reader, s.copies[reader]);
      return { reader };
    }
  });
}

function describe(s) {
  const a = s.last;
  if (!a) return "The farm lets fridges quote the board as seen, because a shop can have an old copy.";
  if (a.kind === "set") return `The farm set the price to €${s.farm.price}, but the board stays on edition ${s.posted.edition} until publication.`;
  if (a.kind === "publish") return a.ok
    ? `The resend posted edition ${s.posted.edition}, but a fridge can still read an old copy.`
    : `The publish failed, so the board stays on edition ${s.posted.edition} until the farm sends it again.`;
  const r = s.receipts[a.reader], other = s.receipts[1 - a.reader];
  return `${sides[a.reader]} stamped €${r.price}, edition ${r.edition}, from its copy${other ? `; ${sides[1 - a.reader]}’s receipt says €${other.price}, edition ${other.edition}` : ""}, and an old price is allowed here.`;
}

function fridge(x, side, receipt) {
  const eggs = (y, shifts) => shifts.map((cx) =>
    `<ellipse cx="${cx}" cy="${y}" rx="7.5" ry="11" fill="${BG}" stroke="${MID}" stroke-width="1"/>`).join("")
    + path(`M20 ${y + 3}h82l-7 12H27z`, { fill: MID });
  return `<g transform="translate(${x} 86)" data-receipt="${receipt?.edition ?? ""}">`
    + path("M0 16Q0 0 16 0h110q18 0 18 16v206l-10 10H0z", { fill: INK })
    + path("M145 15l12 14v184l-12 9z", { fill: MID })
    + sRect(10, 30, 122, 143, { fill: SOFT, rx: 4 })
    + eggs(68, [33, 51, 69, 87]) + eggs(115, [37, 56, 76])
    + path("M21 88h95m-95 48h95m-94 18h42m50-94v54", { stroke: MID, sw: 1.5 })
    + path("M17 188h107", { stroke: RING, sw: 1 })
    + sText(65, 20, side, { size: 15, fill: INV })
    + (receipt ? '<g transform="translate(22 188) rotate(-5 54 38)">'
      + path("M0 0h108v77l-9-5-9 5-9-5-9 5-9-5-9 5-9-5-9 5-9-5-9 5-9-5-9 5z", { fill: BG, stroke: INK })
      + path("M15 17h75m-75 38h75m-75 8h53", { stroke: RING, sw: 1, })
      + sText(54, 42, `€${receipt.price} · ed. ${receipt.edition}`, { size: 14, weight: 650 }) + "</g>" : "")
    + "</g>";
}

function draw(s) {
  const markup = path("M22 310h512M31 333h172m302 0h26M33 357h494", { stroke: RING })
    + path("M46 300V159h139v141z", { fill: SOFT, stroke: INK, sw: 1.6 })
    + path("M30 156l34-48h104l29 48v18H30z", { fill: INK })
    + [46, 74, 102, 130, 158].map((x) => sLine(x, 154, x + 23, 114, { stroke: INV, sw: 1, opacity: .46 })).join("")
    + sText(114, 167, `Farm €${s.farm.price}`, { size: 14, fill: INV, weight: 600 })
    + path("M57 190h115l-5 82H64z", { fill: BG, stroke: INK, sw: 2 })
    + path("M69 256l-12 41m103-41 14 41", { stroke: INK, sw: 3 })
    + sCircle(115, 205, 2.6, { fill: s.failed ? RED : MID })
    + sText(115, 236, `€${s.posted.price} · ed. ${s.posted.edition}`, { size: 16, weight: 650 })
    + fridge(207, "West", s.receipts[0]) + fridge(379, "East", s.receipts[1]);
  return { markup, label: `A farm stand and its price board beside two glass-door egg fridges. ${s.report}` };
}

export default simulation({
  example: "kv", slug: "egg-price", title: "The price as of the board", use: "use",
  line: "Two fridges on the same road can sell the same eggs at different prices.",
  derive: deriveEggPrice, describe, draw,
  motion(s) {
    if (s.last.kind === "set") return ripple(114, 161, 17);
    if (s.last.kind === "publish") return s.last.ok ? flight([114, 173], [115, 224]) : flight([114, 173], [115, 204], RED);
    return flight([166, 230], s.last.reader ? [451, 282] : [279, 282]);
  },
  buttons: (s) => [
    ...(s.farm === s.posted
      ? [press(`Set price to €${nextPrice(s.farm.price)}`, "set"), press("Publish price", "publish", true)]
      : [press(s.failed ? "Send price again" : "Publish price", "publish"), press("Set another price", "set", true)]),
    ...sides.map((side, reader) => press(`Read ${side} fridge`, "read", false, { reader })),
  ],
  rule: () => `// Set farm price first; publishing is a separate operation.
if (ok) posted = farm; // a failed write leaves the old edition
return posted; // a fridge stamps the edition its own read returns`,
  thumb: '<path d="M4 24h36l-6 10H10z" fill="currentColor"/><ellipse cx="13" cy="19" rx="5" ry="7" fill="currentColor"/><ellipse cx="24" cy="18" rx="5" ry="8" fill="currentColor"/><ellipse cx="34" cy="20" rx="4" ry="6" fill="var(--blue)"/>',
});

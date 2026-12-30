import { sCircle, sRect, sText, thumbSvg } from "../../draw.js";
import { BG, BLUE, INK, INV, MID, RED, RING, SOFT, packet, path, pulse, replay } from "../session/session.js";
import { press, simulation } from "../view-simulation.js";

// An explicit opening slot stands in for the one in-flight promise.
export function antennaStep(s, e) {
  if (e.type === "join" && s.listeners < 500) {
    s.listeners = Math.min(500, s.listeners + (e.many && s.link === "open" ? 500 : 1));
    if (s.link === "idle") {
      s.link = "opening";
      s.attempt++;
      return "dial";
    }
    return "join";
  }
  if (e.type === "leave" && s.listeners) {
    s.listeners = e.all ? 0 : s.listeners - 1;
    if (s.listeners) return "leave-one";
    s.link = "idle";
    s.failures = 0;
    s.due = 0;
    return "hangup";
  }
  if (e.type === "opened" && s.link === "opening" && e.attempt === s.attempt) {
    s.link = "open";
    return "open";
  }
  if ((e.type === "break" && s.link === "open") ||
      (e.type === "failed" && s.link === "opening" && e.attempt === s.attempt)) {
    s.link = "waiting";
    s.due = s.now + 2 ** Math.min(s.failures++, 5);
    return e.type === "failed" ? "failed" : "break";
  }
  if (e.type === "clock" && s.link === "waiting" && e.at >= s.due) {
    s.now = e.at;
    s.link = "opening";
    s.attempt++;
    return "retry";
  }
  if (e.type === "broadcast" && s.link === "open") {
    s.signal++;
    s.failures = 0;
    return "send";
  }
}

export function antennaView(events) {
  const s = replay(events, {
    listeners: 0, attempt: 0, link: "idle", now: 0, due: 0, failures: 0, signal: 0,
  }, (state, e) => { const kind = antennaStep(state, e); return kind && { kind }; });
  const first =
    s.link === "idle" ? press("Tune in one radio", "join", false, true) :
    s.link === "waiting" ? press("Wait for a retry", "clock", false, true, { at: s.due }) :
    s.link === "opening" ? (s.listeners === 1 && s.failures === 0
      ? press("Tune in a second radio", "join", false, true)
      : press("Let the line connect", "opened", false, true, { attempt: s.attempt })) :
    s.listeners < 500 ? press("Tune in the whole town", "join", false, true, { many: true }) :
      press("Send the next bulletin", "broadcast", false, true);
  const reports = {
    dial: "The first radio made the regional hub start opening one line to the roof.",
    join: s.link === "opening"
      ? "Another radio joined the same opening, because the hub already has a call in flight."
      : s.link === "waiting"
        ? "Another radio joined the wait because they will all share the same retry."
        : "More radios joined the hub, which still has just one open line to the roof.",
    open: "The roof answered the hub’s single call; that outgoing socket keeps the hub from hibernating.",
    "leave-one": `One radio signed off, but the hub kept ${s.link === "open" ? "the line open" :
      s.link === "opening" ? "the call going" : "the retry booked"} because somebody was still tuned in.`,
    hangup: "The last radio signed off, so the hub let go of the roof.",
    break: `The line failed, so the hub waits ${s.due - s.now} ${s.due - s.now === 1 ? "beat" : "beats"} before trying again, up to 32 in this model.`,
    failed: `The roof did not answer, so the hub waits ${s.due - s.now} beats before calling again, up to 32 in this model.`,
    retry: "The waiting beat arrived, so the hub is trying one new opening for the same radios.",
    send: "One bulletin crossed the roof line, and the hub passed it to every tuned radio in town.",
  };
  return { ...s, report: reports[s.last?.kind] ?? "The roof has no open line because nobody in town has tuned in.",
    controls: [first, press("Switch off one radio", "leave", !s.listeners),
      ...(s.listeners > 1 ? [press("Switch off all radios", "leave", false, false, { all: true })] : []),
      ...(s.link === "open" ? [press("Break the roof line", "break")] : s.link === "opening" && s.failures
        ? [press("Let the retry fail", "failed", false, false, { attempt: s.attempt })] : s.link === "opening" && s.listeners === 1
          ? [press("Let the line connect", "opened", false, false, { attempt: s.attempt })] : [])],
  };
}

const row = [[326, 239], [367, 269], [409, 226], [455, 268], [493, 233], [526, 274]];
function drawAntenna(s) {
  const wire = s.link === "open" ? path("M146 91Q207 87 259 183", { stroke: INK, sw: 1.8 }) :
    s.link === "opening" ? path("M146 91Q197 87 220 132 M231 146L259 183", { stroke: RING }) :
      s.link === "waiting" ? path("M191 104l9 15m3-12-15 9", { stroke: RED, sw: 2 }) : "";
  const roof = path("M35 236l73-42 85 43v14h-17v68H53v-68H35z", { fill: INK })
    + path("M44 240l64-36 74 37 M57 260h115m-115 12h115m-115 12h115m-115 12h115", { stroke: MID })
    + path("M102 199V88m-47 35h95m-68-20 23 43m21-44-22 44M76 90h70m-60 61h37", { stroke: INK, sw: 2.7 })
    + sRect(77, 273, 69, 29, { fill: INK, rx: 0 }) + sText(111, 292, "Roof", { fill: INV, size: 15 });
  const town = row.map(([x, y], i) => {
    const active = s.listeners > i;
    return (active ? path(`M273 205Q${x - 37} 186 ${x} ${y - 7}`, { stroke: RING }) : "")
      + `<g transform="translate(${x} ${y})">`
      + path("M-12 0l11-12 15 11v17h-26z", { fill: active ? INK : BG, stroke: INK })
      + sRect(-3, 5, 6, 8, { fill: active ? INV : SOFT, rx: 0 }) + "</g>";
  }).join("");
  const hub = sCircle(266, 192, 34, { fill: s.listeners ? INK : BG, stroke: INK })
    + sText(266, 197, "Hub", { fill: s.listeners ? INV : INK, size: 15 });
  const ground = path("M35 320H194m106-15q80-42 216-7m-211 17q97-39 224-8m-181 20q89-24 174-8", { stroke: RING });
  const bulletin = s.last?.kind === "send" ? row.map(([x, y]) => sCircle(x, y - 16, 2.6, { fill: BLUE })).join("") : "";
  return { markup: `<g data-link="${s.link}" data-listeners="${s.listeners}">` + ground + roof + wire + town + hub + bulletin
    + sText(419, 352, `${s.listeners} tuned in`, { size: 16 })
    + sText(266, 134, ({ idle: "On hook", opening: "Calling", open: "One line", waiting: "Retry waits" })[s.link], { size: 15 }) + "</g>",
  label: s.report };
}

function antennaMotion(s) {
  switch (s.last.kind) {
    case "dial": case "retry": return { ms: 460, draw: (p) => packet([260, 182], [146, 91], p) };
    case "join": return { ms: 450, draw: (p) => packet(row[Math.min(5, s.listeners - 1)], [269, 203], p) };
    case "open": return { ms: 420, draw: (p) => packet([146, 91], [260, 182], p) };
    case "send": return { ms: 620, draw: (p) => p < 0.5
      ? packet([146, 91], [260, 182], p * 2)
      : row.filter((_, i) => i < s.listeners).map((xy) => packet([269, 203], xy, (p - 0.5) * 2)).join("") };
    case "break": case "failed": return { ms: 350, draw: (p) => pulse(197, 112, 7, p, RED) };
    default: return { ms: 350, draw: (p) => pulse(266, 192, 34, p) };
  }
}

export default simulation({
  slug: "one-antenna", title: "One antenna, five hundred ears", use: "use", list: "out:one-antenna",
  line: "A rooftop bulletin for a whole town, even if the first two radios turn on together.",
  view: antennaView, draw: drawAntenna, motion: antennaMotion,
  rule: () => `// Every radio awaits the same opening, so there is only ever one line.
async listen(radio) {
  this.radios.add(radio);
  await (this.opening ??= this.dial());
}
leave(radio) {
  this.radios.delete(radio);
  if (this.radios.size === 0) this.hangUp();
}
async lineLost() { // wait 1, 2, 4 … 32 beats, then dial once for everybody
  this.opening = null;
  const wait = 2 ** Math.min(this.failures++, 5);
  await this.ctx.storage.setAlarm(Date.now() + wait * BEAT);
}`,
  thumb: () => thumbSvg(path("M6 38l7-7 9 7z M13 30V6m-8 9h18m-15-5 10 10m0-10-10 10 M20 15q10-2 17 10", { stroke: "currentColor", sw: 1.6 })
    + path("M24 28l4-4 4 4v6h-8zm10 2 4-4 4 4v6h-8z", { fill: "currentColor" })
    + '<ellipse cx="30" cy="18" rx="1.7" ry="1.7" fill="var(--blue)"/>'),
});

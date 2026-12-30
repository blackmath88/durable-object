import { sCircle, sLine, sRect, sText, thumbSvg } from "../../draw.js";
import { BG, INK, INV, MID, RING, SOFT, packet, path, pulse, replay } from "../session/session.js";
import { press, simulation } from "../view-simulation.js";

export function relayStep(s, e) {
  if (e.type === "listen" && s.actual < 2) {
    const cold = s.until === 0;
    s.actual++;
    s.noticed++;
    s.until = s.now + 4;
    return cold ? "click" : "join";
  }
  if (e.type === "gone" && s.actual) {
    s.actual--;
    return "ghost"; // no goodbye reaches the hub
  }
  if (e.type === "leave" && s.actual) {
    s.actual--;
    if (--s.noticed === 0) s.until = 0;
    return s.until ? "others" : "off";
  }
  if (e.type === "tick" && s.until && e.at >= s.until && !s.actual) {
    s.now = e.at;
    s.until = 0; // the device checks its own deadline, not the hub's count
    return "expired";
  }
  if (e.type === "notice" && s.noticed > s.actual) {
    s.noticed = s.actual;
    if (!s.noticed) s.until = 0;
    return "noticed";
  }
}

export function listenerView(events) {
  const s = replay(events, { now: 0, until: 0, actual: 0, noticed: 0 }, (state, e) => {
    const kind = relayStep(state, e);
    return kind && { kind };
  });
  const ghost = s.noticed > s.actual;
  const power = s.until > s.now;
  const expiredReady = power && !s.actual;
  const reports = {
    click: "The relay clicked and the tone warmed up because someone tuned in and the synth got a short power lease.",
    join: "Another ear joined the same synth, refreshing its power lease without turning it on twice.",
    ghost: "A radio vanished without saying goodbye, so the hub still counts it and the synth has not switched off.",
    others: "A radio signed off, but the synth is still on because the hub counts another listener.",
    off: "The synth is dark because the last known radio signed off.",
    expired: "The synth went dark because its own lease had expired, even though the hub still counts a radio it has not noticed leaving.",
    noticed: s.actual ? "The hub checked and dropped its missing radios, while a real listener keeps the synth on."
      : "The hub noticed the empty room and cleared its count, so the synth is dark.",
  };
  return { ...s, power, report: reports[s.last?.kind] ?? "There are zero listeners, so nobody has asked the basement synth to turn on.",
    controls: [
      expiredReady ? press("Let the power lease run out", "tick", false, true, { at: s.until + 1 })
        : s.actual === 2 || (s.actual === 1 && ghost) ? press("Sign off one radio", "leave", false, true)
          : press(s.actual ? "Tune in another radio" : "Tune in", "listen", false, true),
      ...(s.actual === 1 && !ghost ? [press("Sign off", "leave")] : []),
      press("Slip out without saying", "gone", !s.actual),
      press("Let the hub check", "notice", !ghost),
    ],
  };
}

function drawListener(s) {
  const slab = path("M53 109h453v15H53z M53 128h453v5H53z", { fill: INK })
    + path("M59 139v202h441V139 M59 171h55m-55 35h41m359-30h41m-28 43h28M69 331h60m295 0h66", { stroke: RING });
  const radio = path("M380 109v-22h-16V51h76v36h-17v22z", { fill: s.actual ? INK : BG, stroke: INK, sw: 1.8 })
    + path("M379 51l44-22m-44 34h15m-15 7h15m-15 7h15", { stroke: s.actual ? MID : INK })
    + sCircle(422, 69, 7, { stroke: s.actual ? INV : INK });
  const display = s.power ? INK : BG;
  const panel = path("M120 210l31-49h249l36 49v91H120z", { fill: display, stroke: INK, sw: 2 })
    + path("M120 212h316m-288-21h72m-69 7h41m201-25 16 24", { stroke: s.power ? MID : RING })
    + sText(276, 190, s.power ? "Tone on" : "Power off", { size: 16, fill: s.power ? INV : INK })
    + sRect(158, 234, 212, 41, { rx: 1, fill: s.power ? INV : SOFT, stroke: RING })
    + Array.from({ length: 14 }, (_, i) => sLine(173 + i * 14, 235, 173 + i * 14, 275, { stroke: INK, sw: 0.9 })).join("")
    + [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map((i) => sRect(170 + i * 14, 234, 7, 24, { rx: 0, fill: INK })).join("")
    + sCircle(396, 253, 12, { stroke: s.power ? INV : INK })
    + sLine(395, 251, 400, 245, { stroke: s.power ? INV : INK });
  const conduit = path("M424 102h45v60h-49", { stroke: MID })
    + sRect(417, 151, 37, 21, { fill: BG, stroke: INK, rx: 1 })
    + path(s.power ? "M422 162h27" : "M422 162l16-6m6 6h5", { stroke: INK, sw: 1.8 });
  return { markup: `<g data-power="${s.power}" data-heard="${s.noticed}" data-actual="${s.actual}">` + slab + radio + conduit + panel
    + sText(285, 76, `${s.actual} listening`, { size: 17 })
    + sText(278, 326, `Hub counts ${s.noticed}`, { size: 15 }) + "</g>", label: s.report };
}

function relayMotion(s) {
  if (s.last.kind === "click" || s.last.kind === "join") return { ms: 520, draw: (p) => p < 0.55
    ? packet([469, 126], [435, 161], p / 0.55)
    : pulse(435, 161, 17, (p - 0.55) / 0.45) };
  return { ms: 390, draw: (p) => pulse(s.actual ? 422 : 435, s.actual ? 69 : 161, 14, p, MID) };
}

export default simulation({
  slug: "first-listener", title: "First listener", use: "bend", list: "out:first-listener",
  line: "A basement synthesizer makes no sound until somebody upstairs decides to listen.",
  view: listenerView, draw: drawListener, motion: relayMotion,
  rule: () => `// The hub counts radios; the synth trusts only its own clock.
async listen(radio) {
  this.radios.add(radio);
  await this.synth.stayOnUntil(Date.now() + LEASE); // a radio that is still there renews
}
async leave(radio) {
  this.radios.delete(radio);
  if (this.radios.size === 0) await this.synth.off();
}
// on the synth, without asking the hub:
if (Date.now() >= onUntil) powerOff();`,
  audio(s, speaker) {
    if (!s.power) speaker.silence();
    else if (s.last.kind === "click") {
      speaker.silence();
      speaker.tone(1380, 0, 0.07, 0.025, 0.008, "sine");
      speaker.tone(110, 0.075, null, 0.037, 0.42);
    }
  },
  thumb: () => thumbSvg('<rect x="5" y="12" width="34" height="23" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>'
    + '<polyline points="8,18 14,18 17,14 21,21 25,17 35,17" fill="none" stroke="var(--blue)" stroke-width="1.7"/>'
    + path("M9 24h26v7H9zm5 0v7m5-7v7m5-7v7m5-7v7", { stroke: "currentColor" })),
});

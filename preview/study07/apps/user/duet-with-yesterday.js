import { sCircle, sLine, sRect, sText, tCircle, tLine, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RED, RING, SOFT, SUB, createDuetAudio, mountUser, packet, path, pulse, replay, seed } from "./user.js";

export const STEPS = Object.freeze(["A3", "B3", "D4", "E4", "G4", "A4"]);

export function deriveDuet(events) {
  return replay(events, {
    kept: 2,    // yesterday, kept (starts at D4)
    today: 2,   // today, running (starts at D4)
    turns: 0,
    last: null,
  }, (s, event) => {
    if (event.type === "turn") {
      const delta = event.dir === "down" ? -1 : 1;
      s.today = (s.today + delta + STEPS.length) % STEPS.length;
      s.turns += 1;
      // The same dial message reaches both objects; yesterday, kept does not listen.
      return { kind: "turn", dir: delta > 0 ? "up" : "down", kept: s.kept, today: s.today };
    }
    if (event.type === "keep") {
      s.kept = s.today;
      return { kind: "keep", kept: s.kept, today: s.today };
    }
  });
}

export function duetView(events, ui) {
  const s = deriveDuet(events);
  const parted = s.kept !== s.today;
  const gap = Math.abs(s.today - s.kept);
  const last = s.last;

  let report = `Both objects sit on ${STEPS[s.kept]}. Turn the dial: it reaches both, but yesterday’s copy does not listen.`;
  if (ui?.lastDuplicateId) {
    report = `Dial message ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "turn") {
    report = parted
      ? `Dial turned to ${STEPS[s.today]}: today moved, yesterday’s copy ignored the turn and stayed on ${STEPS[s.kept]} (${gap} ${gap === 1 ? "note" : "notes"} apart).`
      : `Dial turned to ${STEPS[s.today]}: today meets yesterday’s copy, in unison again.`;
  } else if (last?.kind === "keep") {
    report = `${STEPS[s.kept]} is now kept as yesterday; turn the dial to hear the two part again.`;
  }

  const controls = [
    {
      label: "Turn dial up",
      primary: true,
      disabled: false,
      event: () => ({ type: "turn", dir: "up" }),
    },
    {
      label: "Turn dial down",
      primary: false,
      disabled: false,
      event: () => ({ type: "turn", dir: "down" }),
    },
    {
      label: "Keep today as yesterday",
      primary: false,
      disabled: !parted,
      event: () => ({ type: "keep" }),
    },
  ];

  return { ...s, parted, gap, report, controls };
}

export const rule = () => `// One dial message reaches two independent objects:
// yesterday, kept is frozen; today, running accepts the turn.
function sendDial(yesterdayKept, todayRunning, delta) {
  return {
    kept: yesterdayKept,                // ignores live turns
    today: (todayRunning + delta + 6) % 6,
  };
}`;

function drawDial(cx, cy, stepIndex, frozen, parted) {
  const r = 64;
  // Angle from -130deg (step 0) to +130deg (step 5)
  const angleDeg = -130 + (stepIndex / (STEPS.length - 1)) * 260;
  const rad = (angleDeg - 90) * (Math.PI / 180);
  const nx = cx + Math.cos(rad) * (r - 12);
  const ny = cy + Math.sin(rad) * (r - 12);

  // 6 scale ticks around outer rim
  const ticks = STEPS.map((_, i) => {
    const a = (-130 + (i / (STEPS.length - 1)) * 260 - 90) * (Math.PI / 180);
    const x1 = cx + Math.cos(a) * (r + 5);
    const y1 = cy + Math.sin(a) * (r + 5);
    const x2 = cx + Math.cos(a) * (r + 12);
    const y2 = cy + Math.sin(a) * (r + 12);
    return sLine(x1, y1, x2, y2, { stroke: i === stepIndex ? BLUE : RING, sw: i === stepIndex ? 2.2 : 1.3 });
  }).join("");

  const disc = frozen
    ? sCircle(cx, cy, r, { fill: BG, stroke: INK, sw: 2, dash: "6 4" })
      + sCircle(cx, cy, r - 10, { stroke: RING, sw: 1.1 })
    : sCircle(cx, cy, r, { fill: INK })
      + sCircle(cx, cy, r - 8, { stroke: INV, sw: 1, opacity: 0.25 });

  const needle = sLine(cx, cy, nx, ny, { stroke: frozen ? INK : parted ? BLUE : INV, sw: 3 })
    + sCircle(cx, cy, 8, { fill: frozen ? INK : INV });

  // Small lock mark on yesterday, kept
  const seal = frozen
    ? sRect(cx - 7, cy + 20, 14, 11, { rx: 2, fill: SOFT, stroke: INK, sw: 1.3 })
      + path(`M${cx - 4} ${cy + 20} V${cy + 16} A4 4 0 0 1 ${cx + 4} ${cy + 16} V${cy + 20}`, { stroke: INK, sw: 1.3 })
    : "";

  return ticks + disc + needle + seal;
}

function wavePath(stepIndex, yBase) {
  const cycles = 1.5 + stepIndex * 0.45;
  const amp = 14 + stepIndex * 2.2;
  let d = "";
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = 96 + t * 368;
    const y = yBase + Math.sin(t * Math.PI * 2 * cycles) * amp;
    d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export function drawDuet(s) {
  const leftX = 160, rightX = 400, dialY = 144;
  // Shared dial input wire branching to both objects from top center
  const fork = path(`M 280 28 V 52 L ${leftX} 52 V 66 M 280 52 L ${rightX} 52 V 66`, { stroke: RING, sw: 1.4 });
  const topDot = sCircle(280, 28, 5, { fill: BLUE });

  const leftDial = drawDial(leftX, dialY, s.kept, true, s.parted)
    + sText(leftX, 236, "yesterday, kept", { size: 14, weight: 600, fill: MID });

  const rightDial = drawDial(rightX, dialY, s.today, false, s.parted)
    + sText(rightX, 236, "today, running", { size: 14, weight: 600, fill: INK });

  // Twin harmonic traces below (showing exact unison vs where the two part)
  const staff = sRect(84, 268, 392, 74, { rx: 6, fill: SUB, stroke: RING, sw: 1.3 })
    + path(wavePath(s.kept, 305), { stroke: MID, sw: 1.8, dash: "5 4" })
    + path(wavePath(s.today, 305), { stroke: s.parted ? BLUE : INK, sw: 2.2 });

  const footer = sText(
    280,
    374,
    s.parted ? `${STEPS[s.kept]} vs ${STEPS[s.today]} · parted` : `${STEPS[s.kept]} · in unison`,
    { size: 13.5, weight: 550, fill: s.parted ? BLUE : MID, mono: true },
  );

  const markup = fork + topDot + leftDial + rightDial + staff + footer;
  const label = `Two rotary dials: yesterday, kept on ${STEPS[s.kept]} and today, running on ${STEPS[s.today]} (${s.parted ? "parted" : "in unison"}). ${s.report}`;
  return { markup, label };
}

function duetMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "turn") {
    return {
      ms: 420,
      draw: (p) =>
        packet([280, 52], [160, 80], p, RED) +
        packet([280, 52], [400, 80], p, BLUE) +
        pulse(400, 144, 62, p, BLUE),
    };
  }
  if (last.kind === "keep") {
    return { ms: 400, draw: (p) => packet([400, 144], [160, 144], p, BLUE) };
  }
  return null;
}

export default {
  slug: "duet-with-yesterday",
  title: "Duet with yesterday",
  line: "One dial reaches two objects: a copy kept from yesterday, and today, still running. Hear where they part.",
  use: "bend",
  kind: "simulation",
  list: "user:duet-with-yesterday",
  seed,
  defaultUi: { muted: false },
  options: (ui) => [
    {
      label: ui?.muted ? "Sound: muted" : "Sound: on",
      active: !ui?.muted,
      patch: { muted: !ui?.muted },
    },
  ],
  controls: (events, ui) => duetView(events, ui).controls,
  report: (events, ui) => duetView(events, ui).report,
  rule,
  thumb: () => thumbSvg(
    tCircle(13, 18, 8, { stroke: "currentColor", sw: 1.6 }) +
    tLine(13, 18, 13, 12, { stroke: "currentColor", sw: 1.6 }) +
    tCircle(31, 18, 8, { fill: "currentColor" }) +
    tLine(31, 18, 36, 14, { stroke: "var(--blue)", sw: 1.8 }) +
    '<path d="M6 34q9-6 16 0t16 0" fill="none" stroke="var(--blue)" stroke-width="1.6" stroke-linecap="round"/>',
  ),
  mount(stage, settings) {
    const audio = createDuetAudio(stage.ownerDocument.defaultView);
    return mountUser(stage, settings, duetView, drawDuet, duetMotion, {
      onPress: (state, ui) => {
        if (ui?.muted || settings?.sound?.isMuted?.()) return;
        audio.playDuet(state.kept, state.today);
      },
      onSilence: () => audio.stopAll(),
      onDestroy: () => audio.destroy(),
    });
  },
};

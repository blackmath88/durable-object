import { sCircle, sLine, sRect, sText, tCircle, tLine, thumbSvg } from "../../draw.js";
import { BG, BLUE, DIM, INK, INV, MID, RED, RING, SOFT, SUB, mountMemory, packet, path, pulse, replay, seed } from "./memory.js";

export const POSITIONS = Object.freeze([
  { id: "fly", label: "Fly", x: 132, y: 84 },
  { id: "spot", label: "Spot", x: 428, y: 84 },
  { id: "curtain", label: "Curtain", x: 96, y: 192 },
  { id: "sound", label: "Sound", x: 464, y: 192 },
]);

export function deriveStandby(events) {
  const state = replay(events, {
    ready: [],
    lamps: [], // each station lights and darkens its own lamp
    awake: true,
    cuesCalled: 0,
    evictions: 0,
    lastStandbyEvent: null,
    last: null,
  }, (s, event) => {
    if (event.type === "standby") {
      if (!POSITIONS.some((p) => p.id === event.pos)) return;
      s.awake = true;
      s.lastStandbyEvent = event;
      if (!s.lamps.includes(event.pos)) s.lamps = [...s.lamps, event.pos];
      if (!s.ready.includes(event.pos)) {
        s.ready = [...s.ready, event.pos];
        return { kind: "standby", pos: event.pos, count: s.ready.length };
      }
      return { kind: "already", pos: event.pos, count: s.ready.length };
    }
    if (event.type === "cue") {
      s.awake = true;
      if (s.ready.length < POSITIONS.length) {
        return { kind: "refuse", missing: POSITIONS.length - s.ready.length };
      }
      s.cuesCalled += 1;
      s.ready = [];
      s.lamps = [];
      return { kind: "cue", cueNumber: s.cuesCalled };
    }
    if (event.type === "evict") {
      const had = s.ready.length;
      s.ready = [];
      s.awake = false;
      s.evictions += 1;
      return { kind: "evict", had };
    }
    if (event.type === "no-reply") {
      const dark = s.lamps.filter((id) => !s.ready.includes(id)).length;
      if (!dark) return;
      s.lamps = s.lamps.filter((id) => s.ready.includes(id));
      return { kind: "no-reply", dark };
    }
  });
  return state;
}

export function standbyView(events, ui) {
  const s = deriveStandby(events);
  const nextPos = POSITIONS.find((p) => !s.ready.includes(p.id)) ?? null;
  const allReady = s.ready.length === POSITIONS.length;
  const stale = s.lamps.some((id) => !s.ready.includes(id));
  const last = s.last;

  let report = "No position is standing by yet; the prompt desk holds readiness only in memory.";
  if (ui?.lastDuplicateId) {
    report = `Standby message ${ui.lastDuplicateId} arrived twice and changed nothing.`;
  } else if (last?.kind === "standby") {
    const posName = POSITIONS.find((p) => p.id === last.pos)?.label ?? last.pos;
    report = last.count === 4
      ? `${posName} answered standby (4 of 4 ready). The cue lever is now clear.`
      : `${posName} answered standby (${last.count} of 4 in memory); the cue stays locked until all four answer.`;
  } else if (last?.kind === "refuse") {
    report = `Cue refused because ${last.missing} ${last.missing === 1 ? "position has" : "positions have"} not answered; an incomplete list always means no.`;
  } else if (last?.kind === "cue") {
    report = `Cue ${last.cueNumber} fired with all four standing by; each position now waits for the next standby call.`;
  } else if (last?.kind === "evict") {
    report = last.had > 0
      ? `The prompt desk was lost and forgot ${last.had} ${last.had === 1 ? "answer" : "answers"}; the lamps still glow, because no station knows yet.`
      : "The prompt desk was lost while nobody was standing by, so there was nothing to forget; it opens again empty.";
  } else if (last?.kind === "no-reply") {
    report = `The desk never replied, so ${last.dark === 1 ? "one station" : `${last.dark} stations`} put out ${last.dark === 1 ? "its" : "their"} own lamp; everyone must answer again.`;
  }

  const controls = [
    {
      label: nextPos ? `Stand by: ${nextPos.label}` : "All four standing by",
      primary: !allReady,
      disabled: allReady,
      event: () => nextPos && ({ type: "standby", pos: nextPos.id }),
    },
    {
      label: "Call the cue",
      primary: allReady,
      disabled: false,
      event: () => ({ type: "cue" }),
    },
    {
      label: stale ? "Let the stations notice" : "Lose the prompt desk",
      primary: false,
      disabled: false,
      event: () => ({ type: stale ? "no-reply" : "evict" }),
    },
  ];
  if (s.lastStandbyEvent) {
    controls.push({
      label: "Send last standby again",
      primary: false,
      disabled: false,
      event: () => ({ ...s.lastStandbyEvent }),
    });
  }

  return { ...s, nextPos, allReady, report, controls };
}

export const rule = () => `// Readiness lives only in memory; a crash wipes it to empty.
ready = new Set();
standBy(pos) {
  this.ready.add(pos);
  return { ready: this.ready.size };
}
callCue() {
  if (this.ready.size < 4) return { ok: false }; // safe refusal
  this.ready.clear();
  return { ok: true };
}`;

function drawGooseneckLamp(x, y, label, on, refused) {
  const stroke = refused ? RED : on ? INK : RING;
  const rays = on
    ? sLine(x, y + 18, x, y + 25, { stroke: BLUE, sw: 1.5 })
      + sLine(x - 10, y + 15, x - 15, y + 21, { stroke: BLUE, sw: 1.4 })
      + sLine(x + 10, y + 15, x + 15, y + 21, { stroke: BLUE, sw: 1.4 })
    : "";
  // Independent local bracket & lamp shade (self-powered at the post)
  const shade = path(`M${x - 15} ${y + 6} A15 15 0 0 1 ${x + 15} ${y + 6} Z`, {
    fill: on ? INK : BG,
    stroke,
    sw: 1.7,
  }) + sCircle(x, y + 8, 6.5, { fill: on ? BLUE : BG, stroke, sw: 1.4 });
  const text = sText(x, y - 16, label, {
    size: 14,
    weight: 600,
    fill: refused ? RED : on ? INK : MID,
  });
  return shade + rays + text;
}

// Redrawn from a blank page: a theatre proscenium arch and wings seen from the prompt corner,
// with 4 backstage posts (Fly, Spot, Curtain, Sound) and the prompt desk console in foreground.
export function drawStandby(s) {
  const refused = s.last?.kind === "refuse";
  const fired = s.last?.kind === "cue";

  // Theatre proscenium arch & stage floor
  const proscenium = path("M 48 236 L 48 36 L 512 36 L 512 236", { stroke: INK, sw: 2 })
    + path("M 152 236 L 152 106 Q 280 72 408 106 L 408 236", { fill: SUB, stroke: INK, sw: 1.6 })
    + sLine(48, 236, 512, 236, { stroke: INK, sw: 1.8 });

  // Gathered stage curtains inside the proscenium arch (parting slightly when a cue just fired)
  const gap = fired ? 44 : 16;
  const curtains = path(`M 152 106 Q 190 164 ${280 - gap} 236 L 152 236 Z`, { fill: SOFT, stroke: RING, sw: 1.3 })
    + path(`M 408 106 Q 370 164 ${280 + gap} 236 L 408 236 Z`, { fill: SOFT, stroke: RING, sw: 1.3 })
    // Fly bar rigging line overhead
    + sLine(170, 56, 390, 56, { stroke: RING, sw: 1.5, dash: "6 4" });

  // Four backstage posts with their own local gooseneck cue lamps
  const stations = POSITIONS.map((p) => drawGooseneckLamp(p.x, p.y, p.label, s.lamps.includes(p.id), refused && !s.ready.includes(p.id))).join("");

  // Stage Manager's Prompt Desk console in foreground (solid black when awake in memory, hollow dashed when evicted)
  const desk = path("M 136 346 L 158 262 L 402 262 L 424 346 Z", {
    fill: s.awake ? INK : BG,
    stroke: INK,
    sw: 2,
    dash: s.awake ? "" : "6 4",
  });

  // 4 advisory tally toggles along the left/center of the prompt desk
  const toggles = POSITIONS.map((p, i) => {
    const tx = 184 + i * 38;
    const ty = 304;
    const on = s.ready.includes(p.id);
    return sRect(tx - 10, ty - 14, 20, 28, {
      rx: 3,
      fill: on ? BLUE : "none",
      stroke: on ? BLUE : s.awake ? INV : RING,
      sw: 1.5,
      opacity: on ? 1 : 0.7,
    }) + sCircle(tx, on ? ty - 5 : ty + 5, 3.5, { fill: on ? INV : s.awake ? INV : RING });
  }).join("");

  // Big GO cue plunger on the right side of the prompt desk
  const gx = 368, gy = 304;
  const leverColor = refused ? RED : s.allReady || fired ? BLUE : s.awake ? INV : MID;
  const plunger = sCircle(gx, gy, 22, {
    fill: s.allReady ? BLUE : "none",
    stroke: leverColor,
    sw: 2,
  }) + sText(gx, gy + 5, refused ? "NO" : "GO", {
    size: 14,
    weight: 650,
    fill: s.allReady ? INV : leverColor,
  });

  const footText = s.cuesCalled > 0
    ? `Cue ${s.cuesCalled} · stage:cue`
    : !s.awake
      ? "Memory empty · stage:cue"
      : "stage:cue";
  const footer = sText(280, 378, footText, {
    size: 13.5,
    weight: 500,
    fill: refused ? RED : MID,
    mono: true,
  });

  const markup = proscenium + curtains + stations + desk + toggles + plunger + footer;
  const label = `Theatre proscenium and stage manager prompt desk (${s.ready.length} of 4 standing by, object ${s.awake ? "awake" : "evicted"}). ${s.report}`;
  return { markup, label };
}

function standbyMotion(s) {
  const last = s.last;
  if (!last) return null;
  if (last.kind === "standby") {
    const pos = POSITIONS.find((p) => p.id === last.pos);
    if (!pos) return null;
    return { ms: 420, draw: (p) => packet([pos.x, pos.y + 8], [280, 304], p, BLUE) };
  }
  if (last.kind === "refuse") {
    return { ms: 380, draw: (p) => pulse(368, 304, 24, p, RED) };
  }
  if (last.kind === "cue") {
    return {
      ms: 520,
      draw: (p) => POSITIONS.map((pos) => packet([368, 304], [pos.x, pos.y + 8], p, BLUE)).join(""),
    };
  }
  if (last.kind === "evict") {
    return { ms: 400, draw: (p) => pulse(280, 304, 52, p, RING) };
  }
  return null;
}

export default {
  slug: "standby",
  title: "Standby",
  line: "Four stage positions answer standby in memory. Lose the prompt desk and the lamps still glow, but the cue is refused.",
  use: "use",
  kind: "simulation",
  list: "memory:standby",
  seed,
  controls: (events, ui) => standbyView(events, ui).controls,
  report: (events, ui) => standbyView(events, ui).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    '<path d="M6 25V9h32v16M12 25V15a10 6 0 0 1 20 0v10" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
    tCircle(10, 14, 2.3, { fill: "var(--blue)" }) +
    tCircle(34, 14, 2.3, { fill: "var(--blue)" }) +
    '<path d="M10 37l3-8h18l3 8z" fill="currentColor"/>' +
    tLine(15, 33, 29, 33, { stroke: "var(--blue)", sw: 1.6 }),
  ),
  mount: (stage, settings) => mountMemory(stage, settings, standbyView, drawStandby, standbyMotion),
};

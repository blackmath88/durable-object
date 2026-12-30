// Application 2 for timers: Twelve bells, one arm (Bend it, Local simulation)
// A bare machine: twelve bells, one striking arm. Set bells to times, let time pass,
// and jam the arm. Released, it plays what it missed as a flurry, in order.
// A late wake is one wake that does several things. No church. Sound: small bells, twelve pitches.

import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
  tLine,
  sCircle,
  sLine,
  sRect,
  sText,
  clamp01,
  easeOut,
  defaultClock,
} from "../../draw.js";
import {
  ONE_ARM_LIST,
  ONE_ARM_RULE,
  BELL_FREQS,
  seedOneArm,
  deriveOneArm,
} from "./model.js";

function bellX(i) {
  return 68 + i * 38.5;
}

// Quiet local small-bell synthesizer scheduled on the Web Audio clock.
function createBellVoices(win) {
  let audio = null;
  let master = null;
  const active = new Set();

  function ensure() {
    const AudioCtx = win?.AudioContext || win?.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!audio) {
      try { audio = new AudioCtx(); } catch { return false; }
      master = audio.createGain();
      master.gain.value = 0.16;
      master.connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume?.().catch(() => {});
    return true;
  }

  function silence() {
    for (const v of active) {
      try {
        v.osc1.onended = null;
        v.osc1.stop();
        v.osc2.stop();
        v.osc1.disconnect();
        v.osc2.disconnect();
        v.gain.disconnect();
      } catch {
        // ignore already stopped
      }
    }
    active.clear();
  }

  function strikeBell(bellIndex, when) {
    const hz = BELL_FREQS[bellIndex % 12];
    const osc1 = audio.createOscillator();
    const osc2 = audio.createOscillator();
    const gain = audio.createGain();
    const overGain = audio.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(hz, when);
    osc2.type = "sine";
    // Subtle metallic bell partial (~2.76x fundamental)
    osc2.frequency.setValueAtTime(hz * 2.756, when);
    overGain.gain.setValueAtTime(0.22, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.42, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.42);

    osc1.connect(gain);
    osc2.connect(overGain).connect(gain);
    gain.connect(master);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + 0.44);
    osc2.stop(when + 0.44);

    const voice = { osc1, osc2, gain };
    active.add(voice);
    osc1.onended = () => {
      osc1.onended = null;
      osc1.disconnect();
      osc2.disconnect();
      gain.disconnect();
      active.delete(voice);
    };
  }

  function playStruck(struckList) {
    if (!struckList || struckList.length === 0) return false;
    if (!ensure()) return false;
    const base = audio.currentTime + 0.02;
    struckList.forEach((item, idx) => {
      strikeBell(item.bell, base + idx * 0.095);
    });
    return true;
  }

  function destroy() {
    silence();
    if (!audio) return;
    try {
      master?.disconnect();
      if (audio.state !== "closed") audio.close?.().catch(() => {});
    } catch {
      // ignore
    }
    audio = null;
    master = null;
  }

  return { playStruck, silence, destroy };
}

export function drawOneArm(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const last = s.last;
  const scheduledMap = new Map(s.scheduled.map((b) => [b.bell, b]));
  const overdueSet = new Set(s.overdue.map((b) => b.bell));
  const struckSet = new Set(s.lastStruck.map((b) => b.bell));

  const rackY = 108;
  const pivotX = 280;
  const pivotY = 294;

  let out = "";

  // Bare steel rack frame (two upright stanchions + horizontal crossbar; no church)
  out += sLine(44, rackY, 516, rackY, { stroke: "var(--ink)", sw: 3.2 });
  out += sLine(50, rackY, 50, 298, { stroke: "var(--ring)", sw: 2 });
  out += sLine(510, rackY, 510, 298, { stroke: "var(--ring)", sw: 2 });
  out += sLine(36, 298, 524, 298, { stroke: "var(--ring)", sw: 1.5 });

  // Twelve graduated small bells hanging from the bare bar
  for (let i = 0; i < 12; i++) {
    const x = bellX(i);
    const sched = scheduledMap.get(i);
    const isOverdue = overdueSet.has(i);
    const isStruck = struckSet.has(i);
    const isNext = sched && sched.dueAt === s.alarmAt && !isOverdue;

    // Graduated bell size (lower pitch slightly taller/wider on left, higher smaller on right)
    const bh = 38 - i * 1.1;
    const bw = 13 - i * 0.25;
    const by = rackY + 12;

    // Hanger stem
    out += sLine(x, rackY, x, by, { stroke: "var(--ink)", sw: 1.4 });

    // Small bell dome silhouette (open cup bell)
    const fill = isOverdue
      ? "var(--bg)"
      : sched
        ? "var(--ink)"
        : "var(--bg)";
    const stroke = isOverdue
      ? "var(--red)"
      : isNext
        ? "var(--blue)"
        : "var(--ink)";
    const sw = isOverdue || isNext ? 2 : 1.4;

    const d = `M ${(x - bw * 0.55).toFixed(1)} ${by.toFixed(1)} ` +
      `Q ${x.toFixed(1)} ${(by - 4).toFixed(1)} ${(x + bw * 0.55).toFixed(1)} ${by.toFixed(1)} ` +
      `L ${(x + bw).toFixed(1)} ${(by + bh).toFixed(1)} ` +
      `L ${(x - bw).toFixed(1)} ${(by + bh).toFixed(1)} Z`;
    out += `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;

    // Clapper bead at rim
    out += sCircle(x, by + bh + 3, 2.2, {
      fill: isOverdue ? "var(--red)" : sched ? "var(--ink)" : "var(--ring)",
    });

    // Ringing ripple on struck bell(s)
    if (isStruck) {
      const rippleR = animated && p < 1 ? 10 + 18 * ep : 14;
      const op = animated && p < 1 ? 1 - p * 0.65 : 0.45;
      out += sCircle(x, by + bh - 4, rippleR, {
        stroke: "var(--blue)",
        sw: 1.6,
        opacity: op,
      });
    }
  }

  // Determine where the single striking arm points
  let targetBell = s.armBell;
  if (animated && p < 1 && s.lastStruck.length > 1) {
    const idx = Math.min(s.lastStruck.length - 1, Math.floor(p * s.lastStruck.length));
    targetBell = s.lastStruck[idx].bell;
  } else if (s.scheduled.length > 0 && !s.jammed && s.lastStruck.length === 0) {
    const next = s.scheduled.slice().sort((a, b) => a.dueAt - b.dueAt)[0];
    if (next) targetBell = next.bell;
  }

  const tx = bellX(targetBell);
  const ty = rackY + 54;
  // Arm vector from pivot (280, 294) toward bell rim (tx, ty)
  const dx = tx - pivotX;
  const dy = ty - pivotY;
  const dist = Math.hypot(dx, dy);
  const reach = dist - 14;
  const hx = pivotX + (dx / dist) * reach;
  const hy = pivotY + (dy / dist) * reach;

  // Sweep arc guide behind the arm
  out += `<path d="M 118 228 Q 280 184 442 228" fill="none" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="4 4"/>`;

  // The single striking arm + hammer head
  out += sLine(pivotX, pivotY, hx, hy, {
    stroke: s.jammed ? "var(--red)" : "var(--ink)",
    sw: 3,
  });
  out += sCircle(hx, hy, 5.5, {
    fill: s.jammed ? "var(--red)" : s.lastStruck.length > 0 ? "var(--blue)" : "var(--ink)",
  });

  // Central pivot wheel
  out += sCircle(pivotX, pivotY, 13, { fill: "var(--bg)", stroke: "var(--ink)", sw: 2 });
  out += sCircle(pivotX, pivotY, 4.5, { fill: "var(--ink)" });

  // Mechanical jam pin locking the pivot when jammed
  if (s.jammed) {
    out += sRect(pivotX - 24, pivotY - 6, 12, 12, { rx: 2, fill: "var(--red)" });
    out += sLine(pivotX - 12, pivotY, pivotX - 4, pivotY, { stroke: "var(--red)", sw: 2.2 });
  }

  // Labels (4 short labels, all >= 13 units, non-overlapping)
  const topStatus = s.jammed
    ? `Arm jammed · ${s.overdue.length} overdue`
    : s.alarmAt !== null
      ? `One alarm at t=${s.alarmAt}`
      : "Rack quiet · no alarm";
  out += sText(280, 34, topStatus, {
    size: 14,
    weight: 600,
    fill: s.jammed ? "var(--red)" : s.alarmAt !== null ? "var(--blue)" : "var(--mid)",
    mono: true,
  });

  const midStatus = s.lastStruck.length > 1
    ? `Flurry: bells ${s.lastStruck.map((b) => b.bell + 1).join(", ")}`
    : s.lastStruck.length === 1
      ? `Struck bell ${s.lastStruck[0].bell + 1}`
      : `${s.scheduled.length} of 12 bells set · t=${s.now}`;
  out += sText(280, 336, midStatus, {
    size: 14,
    weight: 550,
    fill: "var(--ink)",
  });

  const footText = s.jammed
    ? "Release the arm to strike overdue bells in order"
    : "One arm serves all twelve pitches";
  out += sText(280, 368, footText, {
    size: 13.5,
    weight: 500,
    fill: "var(--mid)",
  });

  const aria = `Twelve bells, one arm. ${topStatus}. ${midStatus}. ${footText}.`;
  return { markup: out, aria };
}

export function oneArmReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate request ${ui.lastDuplicateId} was already recorded and changed nothing.`;
  }
  const s = deriveOneArm(events);
  const last = s.last;
  if (!last) {
    return "Three of twelve bells are set; one striking arm waits on the earliest time (t=4).";
  }
  if (last.kind === "set") {
    const nums = last.added.map((a) => `#${a.bell + 1}`).join(", ");
    return last.movedEarlier
      ? `Set bell ${nums} earlier, moving the single alarm back to t=${last.alarmAt}.`
      : `Set ${last.added.length === 1 ? `bell ${nums}` : `bells ${nums}`}; the single alarm targets t=${last.alarmAt}.`;
  }
  if (last.kind === "jam") {
    return "The striking arm is jammed; time can still pass while due bells wait unstruck.";
  }
  if (last.kind === "jammed-tick") {
    return `Time reached t=${last.now} while the arm was jammed, leaving ${last.overdueCount} overdue ${last.overdueCount === 1 ? "bell" : "bells"} waiting.`;
  }
  if (last.kind === "strike") {
    const nums = last.struck.map((b) => `#${b.bell + 1}`).join(", ");
    return `The arm struck ${last.struck.length === 1 ? `bell ${nums}` : `bells ${nums}`} on time (${last.remaining} still set).`;
  }
  if (last.kind === "release") {
    if (last.struck.length === 0) {
      return "Released the arm; nothing was overdue yet, so the rack stays quiet.";
    }
    const nums = last.struck.map((b) => `#${b.bell + 1}`).join(", ");
    if (last.flurry) {
      return `Released the arm: one late wake struck ${last.struck.length} missed bells in order (${nums}) as a flurry; an alarm is a wake, not a musical clock.`;
    }
    return `Released the arm and struck overdue bell ${nums}.`;
  }
  return "Twelve bells share one striking arm.";
}

export function oneArmControls(events) {
  const s = deriveOneArm(events);
  const hasAny = s.scheduled.length > 0;
  return [
    {
      label: s.jammed ? "Release the arm" : "Jam the arm",
      primary: s.jammed && s.overdue.length > 0,
      disabled: false,
      event: () => ({ type: "jam" }),
    },
    {
      label: "Let time pass",
      primary: hasAny && (!s.jammed || s.overdue.length === 0),
      disabled: !hasAny,
      event: () => ({ type: "tick" }),
    },
    {
      label: "Set a bell",
      primary: !hasAny,
      disabled: s.scheduled.length >= 12,
      event: () => ({ type: "set-bell", count: 1 }),
    },
    {
      label: "Set 3 bells",
      disabled: s.scheduled.length >= 10,
      event: () => ({ type: "set-bell", count: 3 }),
    },
  ];
}

export default {
  slug: "one-arm",
  title: "Twelve bells, one arm",
  line: "A bare twelve-bell machine with one striking arm. Jam it, let time pass, then release the flurry.",
  use: "bend",
  kind: "simulation",
  list: ONE_ARM_LIST,
  seed: seedOneArm,
  defaultUi: { muted: false },

  // Thumbnail: crossbar with five tiny bell domes and one blue pivoted striking arm.
  thumb() {
    return thumbSvg(
      tLine(5, 11, 39, 11, { stroke: "currentColor", sw: 1.8 }) +
      '<path d="M 8 13 L 11 21 L 5 21 Z M 16 13 L 19 20 L 13 20 Z M 24 13 L 27 19 L 21 19 Z M 32 13 L 35 18 L 29 18 Z" fill="currentColor"/>' +
      tLine(22, 36, 16, 22, { stroke: "var(--blue)", sw: 2 }) +
      tCircle(22, 36, 3, { stroke: "currentColor", sw: 1.6 }) +
      tCircle(16, 22, 2.2, { fill: "var(--blue)" }),
    );
  },

  options(ui) {
    const muted = Boolean(ui?.muted);
    return [
      { label: "Sound on", active: !muted, patch: { muted: false } },
      { label: "Muted", active: muted, patch: { muted: true } },
    ];
  },

  controls: (events) => oneArmControls(events),
  report: (events, ui) => oneArmReport(events, ui),
  rule: () => ONE_ARM_RULE,

  mount(stage, { reducedMotion = false, clock = defaultClock() } = {}) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", STAGE_BOX);
    svg.setAttribute("role", "img");
    svg.classList.add("app-stage-svg");
    stage.append(svg);

    const win = stage.ownerDocument?.defaultView ?? globalThis.window;
    const voices = createBellVoices(win);
    let rafId = 0;
    let destroyed = false;

    function cancel() {
      if (rafId) {
        clock.cancelRaf(rafId);
        rafId = 0;
      }
    }

    function paint(state, progress, animated) {
      const { markup, aria } = drawOneArm(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest, ui = {}) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveOneArm(events);
        const muted = Boolean(ui?.muted);
        if (muted || !newest) {
          voices.silence();
        } else if (state.lastStruck.length > 0 && (state.last?.kind === "strike" || state.last?.kind === "release")) {
          voices.playStruck(state.lastStruck);
        }
        if (!newest || reducedMotion || interrupted) {
          paint(state, 1, false);
          return;
        }
        const duration = state.lastStruck.length > 1 ? 480 : 340;
        const start = clock.now();
        const tick = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          paint(state, t, t < 1);
          if (t < 1) rafId = clock.raf(tick);
          else rafId = 0;
        };
        paint(state, 0, true);
        rafId = clock.raf(tick);
      },
      destroy() {
        destroyed = true;
        cancel();
        voices.destroy();
        svg.remove();
      },
    };
  },
};

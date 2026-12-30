// Application 2 for seat: Book a rest (Bend it, Local simulation)
// A two-bar loop with one silence for sale. Two players want it, one claim wins,
// and from the next bar on a note is missing, with the winner's initial over the gap.
// Play the loop twice whole first, so that the hole can be heard.
// Changes only take effect at the next bar. All sound comes from one device.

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
  defaultClock,
} from "../../draw.js";
import {
  BOOK_A_REST_LIST,
  BOOK_A_REST_RULE,
  LOOP_NOTES,
  seedBookARest,
  deriveBookARest,
} from "./model.js";

// Quiet local Web Audio synthesizer for the two-bar loop, scheduled on audio.currentTime.
function createRestVoices(win) {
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
        v.osc.onended = null;
        v.osc.stop();
        v.osc.disconnect();
        v.gain.disconnect();
      } catch {
        // ignore
      }
    }
    active.clear();
  }

  function playLoop(restBeat) {
    if (!ensure()) return false;
    silence();
    const stepSec = 0.22;
    const base = audio.currentTime + 0.03;
    for (const note of LOOP_NOTES) {
      if (restBeat === note.beat) continue; // the purchased silence!
      const when = base + note.beat * stepSec;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.hz, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.36, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);
      osc.connect(gain).connect(master);
      osc.start(when);
      osc.stop(when + 0.2);
      const voice = { osc, gain };
      active.add(voice);
      osc.onended = () => {
        osc.onended = null;
        osc.disconnect();
        gain.disconnect();
        active.delete(voice);
      };
    }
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

  return { playLoop, silence, destroy };
}

function drawQuarterRest(x, y, color) {
  // Crisp geometric quarter-rest glyph centered around (x, y)
  const d = `M ${x - 4} ${y - 20} L ${x + 6} ${y - 9} L ${x - 5} ${y + 2} L ${x + 6} ${y + 13} Q ${x - 6} ${y + 16} ${x - 1} ${y + 24}`;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function drawBookARest(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const last = s.last;

  const leftX = 48;
  const rightX = 512;
  const midX = 280;
  const staffTop = 148;
  const lineGap = 18;

  let out = "";

  // 1. Five parallel staff lines across two bars
  for (let i = 0; i < 5; i++) {
    const y = staffTop + i * lineGap;
    out += sLine(leftX, y, rightX, y, { stroke: "var(--ring)", sw: 1.3 });
  }
  const staffBot = staffTop + 4 * lineGap;

  // Opening barline, center barline, closing repeat double barline + dots
  out += sLine(leftX, staffTop, leftX, staffBot, { stroke: "var(--ink)", sw: 2.2 });
  out += sLine(midX, staffTop, midX, staffBot, { stroke: "var(--ink)", sw: 1.7 });
  out += sLine(rightX - 7, staffTop, rightX - 7, staffBot, { stroke: "var(--ink)", sw: 1.5 });
  out += sLine(rightX, staffTop, rightX, staffBot, { stroke: "var(--ink)", sw: 3.6 });
  out += sCircle(rightX - 15, staffTop + lineGap * 1.5, 2.8, { fill: "var(--ink)" });
  out += sCircle(rightX - 15, staffTop + lineGap * 2.5, 2.8, { fill: "var(--ink)" });

  // Active playback cursor sweeping across the 8 beats during Play loop animation
  const playBeat = animated && p < 1 && last?.kind === "play"
    ? Math.min(7, Math.floor(p * 8))
    : -1;

  // 2. Eight beats across Bar 1 (0..3) and Bar 2 (4..7)
  const beatXs = [92, 144, 196, 246, 314, 366, 418, 468];

  for (const note of LOOP_NOTES) {
    const x = beatXs[note.beat];
    const y = staffTop + note.staffY * lineGap;
    const isActiveRest = s.activeRest?.beat === note.beat;
    const isPendingRest = s.pendingRest?.beat === note.beat;
    const isPlaying = playBeat === note.beat;

    if (isActiveRest) {
      // Missing note: quarter-rest symbol + winner's initial over the gap!
      out += drawQuarterRest(x, staffTop + 2 * lineGap, isPlaying ? "var(--blue)" : "var(--ink)");
      out += sText(x, staffTop - 22, NAME[s.activeRest.owner], {
        size: 18,
        weight: 700,
        fill: "var(--blue)",
        mono: true,
      });
      if (isPlaying) {
        out += sCircle(x, staffTop + 2 * lineGap, 24, { stroke: "var(--blue)", sw: 1.5, dash: "3 3" });
      }
    } else {
      // Notehead (tilted oval) + stem
      const fill = isPlaying ? "var(--blue)" : isPendingRest ? "var(--bg)" : "var(--ink)";
      const stroke = isPendingRest ? "var(--blue)" : isPlaying ? "var(--blue)" : "var(--ink)";
      out += `<ellipse cx="${x}" cy="${y.toFixed(1)}" rx="8.5" ry="6.2" transform="rotate(-18 ${x} ${y.toFixed(1)})" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
      out += sLine(x + 7.5, y - 2, x + 7.5, y - 44, { stroke, sw: 1.7 });

      if (isPendingRest) {
        // Pending rest takes effect at the next bar: dashed bracket + winner initial
        out += sRect(x - 16, staffTop - 8, 32, staffBot - staffTop + 16, {
          rx: 4,
          fill: "none",
          stroke: "var(--blue)",
          sw: 1.5,
          dash: "4 3",
        });
        out += sText(x, staffTop - 22, `${NAME[s.pendingRest.owner]} next`, {
          size: 13.5,
          weight: 600,
          fill: "var(--blue)",
          mono: true,
        });
      }
    }
  }

  // Labels (at most 5 total, all >= 13 units, non-overlapping)
  const topText = s.activeRest
    ? `Silence active · beat ${s.activeRest.beat + 1} (${NAME[s.activeRest.owner]})`
    : s.pendingRest
      ? `Sold to ${NAME[s.pendingRest.owner]} · starts next bar`
      : s.loopsPlayed < 2
        ? `Whole loop · pass ${s.loopsPlayed} of 2`
        : "One silence for sale";
  out += sText(midX, 42, topText, {
    size: 14.5,
    weight: 600,
    fill: s.activeRest || s.pendingRest ? "var(--blue)" : "var(--ink)",
    mono: true,
  });

  if (s.refusedPlayer) {
    out += sText(midX, 276, `${s.refusedPlayer === "A" ? "Ada" : "Ben"} refused · already sold`, {
      size: 13.5,
      weight: 550,
      fill: "var(--red)",
    });
  } else {
    out += sText(midX, 276, "Bar 1 (beats 1–4)  |  Bar 2 (beats 5–8)", {
      size: 13.5,
      weight: 500,
      fill: "var(--mid)",
    });
  }

  const footText = s.activeRest
    ? "The missing note sounds as silence on every repeat"
    : s.pendingRest
      ? "The next bar plays with one note missing"
      : "Hear the loop twice whole, then buy the one rest";
  out += sText(midX, 358, footText, {
    size: 13.5,
    weight: 500,
    fill: "var(--mid)",
  });

  const aria = `Book a rest. ${topText}. ${footText}.`;
  return { markup: out, aria };
}

const NAME = { A: "Ada", B: "Ben" };

export function bookARestReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate claim ${ui.lastDuplicateId} was already recorded and changed nothing.`;
  }
  const s = deriveBookARest(events);
  const last = s.last;
  if (!last) {
    return "A two-bar loop with one silence for sale; play it twice whole first so you can hear the hole later.";
  }
  if (last.kind === "play") {
    if (last.activated) {
      return `Next bar: ${NAME[last.activeRest.owner]}'s rest took effect on beat ${last.activeRest.beat + 1}, leaving a silent gap in the loop.`;
    }
    if (last.activeRest) {
      return `Played the two-bar loop with ${NAME[last.activeRest.owner]}'s rest on beat ${last.activeRest.beat + 1}.`;
    }
    if (last.loopsPlayed === 1) {
      return "Played pass 1 of 2 whole (all 8 notes); play once more whole before selling the silence.";
    }
    if (last.loopsPlayed === 2) {
      return "Played pass 2 of 2 whole; now Ada and Ben can bid for the one silence.";
    }
    return `Played pass ${last.loopsPlayed} whole with all 8 notes sounding.`;
  }
  if (last.kind === "claim") {
    const who = last.owner === "A" ? "Ada" : "Ben";
    return `${who} bought the one silence (beat ${last.beat + 1}); it will not cut the current bar and takes effect at the next bar.`;
  }
  if (last.kind === "race") {
    const win = last.owner === "A" ? "Ada" : "Ben";
    const lose = last.loser === "A" ? "Ada" : "Ben";
    return `Both claimed at once: ${win} won beat ${last.beat + 1} and ${lose} was refused; changes wait for the next bar, and all sound plays from this one device.`;
  }
  if (last.kind === "refuse") {
    const lose = last.player === "A" ? "Ada" : "Ben";
    const win = last.winner === "A" ? "Ada" : "Ben";
    return `${lose} was refused because ${win} already bought the only silence in this loop.`;
  }
  if (last.kind === "new-round") {
    return `Opened round ${last.round} with all 8 notes restored and the silence back for sale.`;
  }
  return "Two bars, one silence for sale.";
}

export function bookARestControls(events) {
  const s = deriveBookARest(events);
  const needWhole = s.loopsPlayed < 2 && !s.sold;
  const waitingNextBar = Boolean(s.pendingRest && !s.activeRest);
  return [
    {
      label: waitingNextBar ? "Play next bar" : s.activeRest ? "Play loop again" : s.loopsPlayed < 2 ? `Play whole loop (${s.loopsPlayed}/2)` : "Play loop",
      primary: needWhole || waitingNextBar,
      disabled: false,
      event: () => ({ type: "play" }),
    },
    {
      label: "Ada buys beat 3",
      primary: !needWhole && !s.sold,
      disabled: s.sold,
      event: () => ({ type: "claim", player: "A" }),
    },
    {
      label: "Ben buys beat 6",
      disabled: s.sold,
      event: () => ({ type: "claim", player: "B" }),
    },
    {
      label: s.sold ? "Open next round" : "Both claim at once",
      disabled: false,
      event: () => (s.sold ? { type: "new-round" } : { type: "race", first: s.round % 2 === 1 ? "A" : "B" }),
    },
  ];
}

export default {
  slug: "book-a-rest",
  title: "Book a rest",
  line: "A two-bar loop with one silence for sale. Hear it twice whole, let one player win, and hear the gap on the next bar.",
  use: "bend",
  kind: "simulation",
  list: BOOK_A_REST_LIST,
  seed: seedBookARest,
  defaultUi: { muted: false },

  // Thumbnail: five-line staff with two solid noteheads and one blue quarter-rest zig-zag.
  thumb() {
    return thumbSvg(
      tLine(5, 13, 39, 13, { stroke: "currentColor", sw: 1, opacity: 0.55 }) +
      tLine(5, 18, 39, 18, { stroke: "currentColor", sw: 1, opacity: 0.55 }) +
      tLine(5, 23, 39, 23, { stroke: "currentColor", sw: 1, opacity: 0.55 }) +
      tLine(5, 28, 39, 28, { stroke: "currentColor", sw: 1, opacity: 0.55 }) +
      tCircle(12, 24, 3, { fill: "currentColor" }) +
      tLine(14.5, 24, 14.5, 10, { stroke: "currentColor", sw: 1.5 }) +
      '<path d="M 21 12 L 25 17 L 20 22 L 25 27 L 21 31" fill="none" stroke="var(--blue)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      tCircle(33, 20, 3, { fill: "currentColor" }) +
      tLine(35.5, 20, 35.5, 8, { stroke: "currentColor", sw: 1.5 }),
    );
  },

  options(ui) {
    const muted = Boolean(ui?.muted);
    return [
      { label: "Sound on", active: !muted, patch: { muted: false } },
      { label: "Muted", active: muted, patch: { muted: true } },
    ];
  },

  controls: (events) => bookARestControls(events),
  report: (events, ui) => bookARestReport(events, ui),
  rule: () => BOOK_A_REST_RULE,

  mount(stage, { reducedMotion = false, clock = defaultClock() } = {}) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", STAGE_BOX);
    svg.setAttribute("role", "img");
    svg.classList.add("app-stage-svg");
    stage.append(svg);

    const win = stage.ownerDocument?.defaultView ?? globalThis.window;
    const voices = createRestVoices(win);
    let rafId = 0;
    let destroyed = false;

    function cancel() {
      if (rafId) {
        clock.cancelRaf(rafId);
        rafId = 0;
      }
    }

    function paint(state, progress, animated) {
      const { markup, aria } = drawBookARest(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest, ui = {}) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveBookARest(events);
        const muted = Boolean(ui?.muted);
        if (muted || !newest) {
          voices.silence();
        } else if (state.last?.kind === "play") {
          voices.playLoop(state.activeRest ? state.activeRest.beat : null);
        } else if (state.last?.kind === "new-round") {
          voices.silence();
        }
        if (!newest || reducedMotion || interrupted) {
          paint(state, 1, false);
          return;
        }
        const duration = state.last?.kind === "play" ? 640 : 320;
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

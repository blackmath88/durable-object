// Application 2 for in: A crowd plays one typewriter (Bend it, Local simulation)
// Three tables each type a short word at the same moment. One typewriter prints at its own
// steady speed. Switching between order of arrival and one letter per table in turn on the
// same recorded burst produces a different sentence.

import {
  STAGE_BOX,
  thumbSvg,
  tRect,
  tLine,
  tCircle,
  sCircle,
  sLine,
  sRect,
  sText,
  clamp01,
  easeOut,
  defaultClock,
} from "../../draw.js";
import {
  ONE_TYPEWRITER_LIST,
  TYPEWRITER_RULE,
  seedTypewriter,
  deriveTypewriter,
} from "./model.js";

export function drawTypewriter(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const last = s.last;

  const cx = 280;
  let out = "";

  // 1. Crisp paper sheet rising out of the typewriter platen
  const sheetW = 248;
  const sheetH = 126;
  const sheetX = cx - sheetW / 2;
  const rise = s.hasBurst ? Math.min(26, s.printed * 2.8) : 0;
  const sheetY = 66 - rise * 0.4;
  out += sRect(sheetX, sheetY, sheetW, sheetH, {
    rx: 2,
    fill: "var(--bg)",
    stroke: "var(--ink)",
    sw: 1.7,
  });

  // Subtle paper margin rule
  out += sLine(sheetX + 18, sheetY + 12, sheetX + 18, sheetY + sheetH - 16, {
    stroke: "var(--line)",
    sw: 1,
  });

  // Printed sentence on the sheet (large crisp monospace!)
  const printedLine = s.text || (s.hasBurst ? "· · ·" : "");
  if (printedLine) {
    out += sText(cx, sheetY + 64, printedLine, {
      size: 22,
      weight: 600,
      fill: "var(--ink)",
      mono: true,
    });
  }

  // Carriage cursor / hammer strike flash on the active letter
  if (s.hasBurst && s.printed < 9) {
    const cursorX = cx - 64 + s.printed * 16;
    out += sLine(cursorX, sheetY + 74, cursorX + 10, sheetY + 74, {
      stroke: "var(--blue)",
      sw: 2.2,
    });
  }

  // 2. Classic mechanical typewriter carriage, platen roller, and body
  const rollerY = 176;
  // Platen knobs left & right
  out += sRect(cx - 164, rollerY - 6, 16, 20, { rx: 3, fill: "var(--ink)" });
  out += sRect(cx + 148, rollerY - 6, 16, 20, { rx: 3, fill: "var(--ink)" });
  // Platen roller cylinder
  out += sRect(cx - 148, rollerY - 8, 296, 24, { rx: 6, fill: "var(--ink)" });
  out += sLine(cx - 140, rollerY - 1, cx + 140, rollerY - 1, { stroke: "var(--inv)", sw: 1.2, opacity: 0.4 });

  // Typewriter chassis trapezoid + typebar basket
  out += `<path d="M ${cx - 134} ${rollerY + 16} L ${cx + 134} ${rollerY + 16} L ${cx + 154} ${rollerY + 86} L ${cx - 154} ${rollerY + 86} Z" fill="var(--sub)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>`;
  // Semicircular typebar fan inside chassis
  out += `<path d="M ${cx - 72} ${rollerY + 56} A 72 42 0 0 1 ${cx + 72} ${rollerY + 56}" fill="none" stroke="var(--ring)" stroke-width="1.3"/>`;
  for (let i = -4; i <= 4; i++) {
    const bx = cx + i * 16;
    out += sLine(cx, rollerY + 20, bx, rollerY + 56, {
      stroke: animated && p < 1 && last?.kind === "step" && i === ((s.printed - 1) % 9) - 4 ? "var(--blue)" : "var(--ring)",
      sw: 1.2,
    });
  }
  // Key rows (minimal clean circles — tactile typewriter silhouette)
  for (let row = 0; row < 2; row++) {
    const ky = rollerY + 66 + row * 12;
    for (let k = -5; k <= 5; k++) {
      out += sCircle(cx + k * 21 + (row ? 8 : 0), ky, 3.6, {
        fill: "var(--bg)",
        stroke: "var(--ink)",
        sw: 1.2,
      });
    }
  }

  // 3. Three tables below feeding their 3-letter words into the typewriter
  const tableXs = [108, 280, 452];
  const tableY = 316;
  const activeTable = s.hasBurst && s.printed > 0 ? s.ordered[s.printed - 1]?.table : -1;

  for (let t = 0; t < 3; t++) {
    const tx = tableXs[t];
    // Thin wire from table to typewriter
    out += `<path d="M ${tx} ${tableY - 18} Q ${tx} ${tableY - 34} ${cx + (t - 1) * 58} ${rollerY + 86}" fill="none" stroke="${activeTable === t ? "var(--blue)" : "var(--ring)"}" stroke-width="${activeTable === t ? 1.8 : 1.3}"/>`;

    // Table silhouette (rounded tabletop + two legs)
    out += sRect(tx - 44, tableY - 18, 88, 28, {
      rx: 4,
      fill: s.hasBurst ? "var(--ink)" : "var(--bg)",
      stroke: activeTable === t ? "var(--blue)" : "var(--ink)",
      sw: activeTable === t ? 2 : 1.5,
    });
    out += sLine(tx - 32, tableY + 10, tx - 32, tableY + 22, { stroke: "var(--ink)", sw: 1.8 });
    out += sLine(tx + 32, tableY + 10, tx + 32, tableY + 22, { stroke: "var(--ink)", sw: 1.8 });

    out += sText(tx, tableY + 1, s.tables[t], {
      size: 14,
      weight: 600,
      fill: s.hasBurst ? "var(--inv)" : "var(--ink)",
      mono: true,
    });

    // Travelling burst dot on new burst
    if (animated && p < 1 && last?.kind === "burst") {
      const mx = tx + (cx + (t - 1) * 58 - tx) * ep;
      const my = tableY - 18 + (rollerY + 86 - (tableY - 18)) * ep;
      out += sCircle(mx, my, 4.5, { fill: "var(--blue)" });
    }
  }

  // Policy caption at bottom (total labels: 1 printed line + 3 table words + 1 top + 1 bottom = 6 max!)
  const policyLabel = s.policy === "round-robin"
    ? "One letter per table in turn"
    : "Order of arrival";
  out += sText(cx, 372, `${policyLabel}${s.hasBurst ? ` · ${s.printed}/9 printed` : ""}`, {
    size: 13.5,
    weight: 550,
    fill: "var(--mid)",
  });

  const aria = `A crowd plays one typewriter. Tables ${s.hasBurst ? "typed" : "are ready to type"} ${s.tables.join(", ")}. Policy: ${policyLabel}. Printed: ${s.text || "blank sheet"}.`;
  return { markup: out, aria };
}

export function typewriterReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate keystroke ${ui.lastDuplicateId} was already buffered and changed nothing.`;
  }
  const s = deriveTypewriter(events, ui);
  const last = s.last;
  const modeName = s.policy === "round-robin" ? "one letter per table" : "order of arrival";
  if (!last) {
    return `Three tables are ready to type ${s.tables.join(", ")} at once into one typewriter buffer.`;
  }
  if (last.kind === "burst") {
    return `All three tables typed ${s.tables.join(", ")} at once; 9 letters sit in the buffer waiting for the typewriter (${modeName}).`;
  }
  if (last.kind === "step") {
    return `The typewriter printed "${s.text}" (${s.printed} of 9) under ${modeName}; switch the rule above to read the same burst the other way.`;
  }
  if (last.kind === "drain") {
    return `Under ${modeName}, the typewriter printed "${s.text}"; the other rule makes "${s.otherText}" of the same burst. The buffer absorbs the rush, the rule decides who is heard.`;
  }
  return "One typewriter drains three tables at its own steady pace.";
}

export function typewriterControls(events, ui) {
  const s = deriveTypewriter(events, ui);
  const canPrint = s.hasBurst && s.printed < 9;
  return [
    {
      label: s.hasBurst && s.printed >= 9 ? "Type next 3-table burst" : "Type all 3 tables",
      primary: !canPrint,
      disabled: canPrint,
      event: () => ({ type: "burst" }),
    },
    {
      label: "Print whole sheet",
      primary: canPrint,
      disabled: !canPrint,
      event: () => ({ type: "drain" }),
    },
    {
      label: "Print next letter",
      disabled: !canPrint,
      event: () => ({ type: "step" }),
    },
  ];
}

export default {
  slug: "one-typewriter",
  title: "A crowd plays one typewriter",
  line: "Three tables type at the same moment into one steady typewriter. Switch the drain rule on the same burst and a new sentence appears.",
  use: "bend",
  kind: "simulation",
  list: ONE_TYPEWRITER_LIST,
  seed: seedTypewriter,
  defaultUi: { policy: "arrival" },

  // Thumbnail: paper rising from a wide roller with two text lines and a blue carriage dot.
  thumb() {
    return thumbSvg(
      tRect(11, 5, 22, 16, { rx: 1.5, stroke: "currentColor", sw: 1.5 }) +
      tLine(15, 11, 29, 11, { stroke: "currentColor", sw: 1.4 }) +
      tLine(15, 16, 25, 16, { stroke: "var(--blue)", sw: 1.6 }) +
      tRect(5, 21, 34, 6, { rx: 2.5, fill: "currentColor" }) +
      '<path d="M 8 27 L 36 27 L 39 38 L 5 38 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      tCircle(22, 32, 2.2, { fill: "var(--blue)" }),
    );
  },

  options(ui) {
    const rr = ui?.policy === "round-robin";
    return [
      { label: "Order of arrival", active: !rr, patch: { policy: "arrival" } },
      { label: "One letter per table", active: rr, patch: { policy: "round-robin" } },
    ];
  },

  controls: (events, ui) => typewriterControls(events, ui),
  report: (events, ui) => typewriterReport(events, ui),
  rule: () => TYPEWRITER_RULE,

  mount(stage, { reducedMotion = false, clock = defaultClock() } = {}) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", STAGE_BOX);
    svg.setAttribute("role", "img");
    svg.classList.add("app-stage-svg");
    stage.append(svg);

    let rafId = 0;
    let destroyed = false;

    function cancel() {
      if (rafId) {
        clock.cancelRaf(rafId);
        rafId = 0;
      }
    }

    function paint(state, progress, animated) {
      const { markup, aria } = drawTypewriter(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest, ui = {}) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveTypewriter(events, ui);
        if (!newest || reducedMotion || interrupted) {
          paint(state, 1, false);
          return;
        }
        const duration = 340;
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
        svg.remove();
      },
    };
  },
};

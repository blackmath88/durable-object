// Application 2: The audience is the save file (Bend it, Local simulation)
// Shares the `hib:city` event list with `sleeping-city`.
// The 4 phones here are the 4 windows of Oak (`b1`) in Sleeping city.

import {
  HIB_LIST,
  AUDIENCE_BUILDING,
  seedHibCity,
  deriveSaveFile,
} from "./model.js";
import {
  STAGE_BOX,
  thumbSvg,
  tLine,
  tRect,
  sCircle,
  sLine,
  sRect,
  sText,
  easeOut,
  clamp01,
  defaultClock,
} from "../../draw.js";

const PHONE_XS = [92, 218, 342, 468];

function drawWordTag(x, y, word, { open, blank, highlight }) {
  if (!open) return "";
  const w = 68;
  const h = 26;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const fold = 7;
  const d = `M ${x0} ${y0} L ${x0 + w - fold} ${y0} L ${x0 + w} ${y0 + fold} L ${x0 + w} ${y0 + h} L ${x0} ${y0 + h} Z`;
  const stroke = highlight ? "var(--blue)" : blank ? "var(--ring)" : "var(--ink)";
  let out = `<path d="${d}" fill="var(--bg)" stroke="${stroke}" stroke-width="${highlight ? 1.8 : 1.35}"${blank ? ' stroke-dasharray="3.5 2.5"' : ""}/>`;
  if (!blank) {
    out += `<path d="M ${x0 + w - fold} ${y0} L ${x0 + w - fold} ${y0 + fold} L ${x0 + w} ${y0 + fold}" fill="none" stroke="${stroke}" stroke-width="1.1"/>`;
    out += sText(x - 1, y + 4.5, word, {
      size: 13,
      weight: 500,
      fill: highlight ? "var(--blue)" : "var(--ink)",
    });
  } else {
    out += sText(x, y + 4.5, "empty", {
      size: 12.5,
      weight: 400,
      fill: "var(--dim)",
    });
  }
  return out;
}

function drawPhoneHandset(x, y, open, label) {
  const pw = 16;
  const ph = 24;
  return (
    sRect(x - pw / 2, y - ph / 2, pw, ph, {
      rx: 3,
      fill: open ? "var(--ink)" : "var(--bg)",
      stroke: open ? "var(--ink)" : "var(--ring)",
      sw: 1.5,
    }) +
    (open
      ? sLine(x - 3, y + 7, x + 3, y + 7, { stroke: "var(--inv)", sw: 1.3 })
      : sLine(x - 3.5, y - 3.5, x + 3.5, y + 3.5, { stroke: "var(--ring)", sw: 1.2 }) +
        sLine(x + 3.5, y - 3.5, x - 3.5, y + 3.5, { stroke: "var(--ring)", sw: 1.2 })) +
    sText(x, y + 28, label, {
      size: 12.5,
      weight: 500,
      fill: open ? "var(--mid)" : "var(--dim)",
    })
  );
}

export default {
  slug: "save-file",
  title: "The audience is the save file",
  line: "Four phones each hold one word on their connection. Sleep, wake, and close a phone to see what survives.",
  use: "bend",
  kind: "simulation",
  list: HIB_LIST,
  seed: seedHibCity,
  defaultUi: { mode: "attachment-only" },

  // Square thumbnail: hollow building at top, 4 lines to phones, 3 words present and 1 blue gap.
  thumb() {
    return thumbSvg(
      tRect(15, 6, 14, 11, { rx: 1.5, fill: "none", stroke: "currentColor", sw: 1.6 }) +
        tLine(18, 17, 8, 28, { stroke: "currentColor", sw: 1.2, opacity: 0.65 }) +
        tLine(20, 17, 17, 28, { stroke: "var(--blue)", sw: 1.2, opacity: 0.9 }) +
        tLine(24, 17, 27, 28, { stroke: "currentColor", sw: 1.2, opacity: 0.65 }) +
        tLine(26, 17, 36, 28, { stroke: "currentColor", sw: 1.2, opacity: 0.65 }) +
        tRect(5, 31, 6, 7, { rx: 1, fill: "currentColor" }) +
        tLine(14, 35, 20, 35, { stroke: "var(--blue)", sw: 2 }) +
        tRect(24, 31, 6, 7, { rx: 1, fill: "currentColor" }) +
        tRect(33, 31, 6, 7, { rx: 1, fill: "currentColor" }),
    );
  },

  options(ui) {
    const mode = ui?.mode === "with-storage" ? "with-storage" : "attachment-only";
    return [
      {
        label: "Connection notes only",
        active: mode === "attachment-only",
        patch: { mode: "attachment-only" },
      },
      {
        label: "Also write to storage",
        active: mode === "with-storage",
        patch: { mode: "with-storage" },
      },
    ];
  },

  controls(events, ui) {
    const s = deriveSaveFile(events, ui);
    return [
      {
        label: "Let it get quiet",
        primary: s.awake,
        disabled: !s.awake,
        event: () => ({ type: "quiet" }),
      },
      {
        label: s.awake ? "Read sentence" : "Wake and read",
        primary: !s.awake,
        event: () => ({ type: "ring", building: AUDIENCE_BUILDING, reason: "read" }),
      },
      {
        label: s.nextCloseSlot != null ? `Close phone ${s.nextCloseSlot + 1}` : "Close a phone",
        disabled: s.nextCloseSlot == null,
        event: () => ({ type: "hangup", building: AUDIENCE_BUILDING, slot: s.nextCloseSlot }),
      },
      {
        label: s.nextReturnSlot != null ? `Let phone ${s.nextReturnSlot + 1} return` : "Let phone return",
        disabled: s.nextReturnSlot == null,
        event: () => ({ type: "reconnect", building: AUDIENCE_BUILDING, slot: s.nextReturnSlot }),
      },
    ];
  },

  report(events, ui) {
    const s = deriveSaveFile(events, ui);
    const last = s.lastAction;
    const missingCount = s.missingSlots.length;
    const storageMode = s.mode === "with-storage";

    if (!last) {
      return storageMode
        ? `Oak holds 4 open phones and also saved the sentence in storage. Closing a phone will not leave a hole.`
        : `Oak holds 4 open phones, each keeping one word on its connection. Let it get quiet, then wake it.`;
    }
    // The street has other buildings. What happens to them is not Oak's story.
    const oaks = last.kind === "quiet" ? last.slept.includes(AUDIENCE_BUILDING) : last.building === AUDIENCE_BUILDING;
    if (!oaks) {
      return s.awake
        ? `Oak is awake with ${s.openCount} open ${s.openCount === 1 ? "phone" : "phones"} and has its line together.`
        : `Oak is asleep and has not read its line back; ${s.openCount} open ${s.openCount === 1 ? "phone keeps" : "phones keep"} the connection.`;
    }
    if (last.kind === "quiet") {
      return `Oak left memory while ${s.openCount} phone ${s.openCount === 1 ? "line" : "lines"} stayed open; the sentence is gone from the object, but each word waits on its connection.`;
    }
    if (last.kind === "wake" || last.kind === "read") {
      if (storageMode) {
        const fromStorage = s.slots.filter((sl) => sl.source === "storage").length;
        return fromStorage > 0
          ? `Oak read the complete sentence by filling ${fromStorage} missing ${fromStorage === 1 ? "word" : "words"} from storage.`
          : `Oak woke with empty memory and read all 4 words back from the open phones and storage.`;
      }
      if (missingCount === 0) {
        return `Oak woke with empty memory and rebuilt the full sentence directly from the 4 phone connections.`;
      }
      return `Oak read the open phones back: ${4 - missingCount} of 4 words returned, leaving ${missingCount} ${missingCount === 1 ? "hole" : "holes"}.`;
    }
    if (last.kind === "hangup" && last.building === AUDIENCE_BUILDING) {
      const lost = last.lostNote ? ` "${last.lostNote}"` : "";
      const woke = last.woke ? " The closing line also woke Oak." : "";
      return storageMode
        ? `Phone ${last.slot + 1} closed and its connection note${lost} vanished, but storage still holds the complete line.${woke}`
        : `Phone ${last.slot + 1} closed, taking its attached word${lost} with it and leaving a gap in the sentence.${woke}`;
    }
    if (last.kind === "reconnect" && last.building === AUDIENCE_BUILDING) {
      return storageMode
        ? `Phone ${last.slot + 1} opened a fresh connection without a word, while storage keeps the sentence intact.`
        : `Phone ${last.slot + 1} came back on a new connection without its old word, so the hole remains.`;
    }
    return `Oak is ${s.awake ? "awake" : "asleep"} with ${s.openCount} open ${s.openCount === 1 ? "phone" : "phones"}.`;
  },

  rule(_events, ui) {
    if (ui?.mode === "with-storage") {
      return (
        `await this.ctx.storage.put("sentence", ["Doors", "stay", "open", "tonight"]);\n` +
        `// on wake, storage still has every word even if a socket closed:\n` +
        `const words = await this.ctx.storage.get("sentence");`
      );
    }
    return (
      `// each open socket carries its own word (up to 16,384 bytes):\n` +
      `ws.serializeAttachment({ slot, word });\n` +
      `// on wake, rebuild from whoever is still connected:\n` +
      `const line = [null, null, null, null];\n` +
      `for (const ws of this.ctx.getWebSockets()) {\n` +
      `  const note = ws.deserializeAttachment();\n` +
      `  if (note) line[note.slot] = note.word; // nobody there: the gap stays\n` +
      `}`
    );
  },

  mount(stage, { reducedMotion = false, clock = defaultClock() } = {}) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", STAGE_BOX);
    svg.setAttribute("role", "img");
    svg.classList.add("app-stage-svg");
    stage.append(svg);

    let rafId = 0;
    let destroyed = false;

    function cancelAnim() {
      if (rafId) {
        clock.cancelRaf(rafId);
        rafId = 0;
      }
    }

    function renderFrame(events, ui, progress, animated) {
      const s = deriveSaveFile(events, ui);
      const p = clamp01(progress);
      const ep = easeOut(p);
      const last = s.lastAction;
      const storageMode = s.mode === "with-storage";
      const isSleepingNow = animated && p < 1 && last?.kind === "quiet" && last.slept.includes(AUDIENCE_BUILDING);
      const isWaking = animated && p < 1 && last && (last.kind === "wake" || last.woke) && last.building === AUDIENCE_BUILDING;
      const reading = animated && p < 1 && last && (last.kind === "wake" || last.kind === "read") && last.building === AUDIENCE_BUILDING;
      const isHangingUp = animated && p < 1 && last?.kind === "hangup" && last.building === AUDIENCE_BUILDING;
      const isReturning = animated && p < 1 && last?.kind === "reconnect" && last.building === AUDIENCE_BUILDING;

      const cx = 280;
      const bW = 128;
      const bTop = 48;
      const bBot = 142;
      const x0 = cx - bW / 2;
      const x1 = cx + bW / 2;

      let out = "";

      // Status above Oak
      const topLabel = !s.awake
        ? "Oak · asleep (out of memory)"
        : s.wokeJustNow
          ? "Oak · awake (memory started empty)"
          : "Oak · awake in memory";
      out += sText(cx, 32, topLabel, {
        size: 13,
        weight: 500,
        fill: !s.awake ? "var(--dim)" : s.wokeJustNow ? "var(--blue)" : "var(--mid)",
      });

      // Oak building silhouette (same tower crown as in Sleeping city, smooth sleep/wake fill)
      const notch = 20;
      const outline = `M ${x0} ${bBot} L ${x0} ${bTop + 10} L ${x0 + notch} ${bTop + 10} L ${x0 + notch} ${bTop} L ${x1 - notch} ${bTop} L ${x1 - notch} ${bTop + 10} L ${x1} ${bTop + 10} L ${x1} ${bBot} Z`;
      const fillOpacity = isSleepingNow ? 1 - ep : isWaking ? ep : s.awake ? 1 : 0;
      out += `<path d="${outline}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>`;
      if (fillOpacity > 0.005) {
        out += `<path d="${outline}" fill="var(--ink)" opacity="${fillOpacity.toFixed(3)}"/>`;
      }

      // Drawing 1: Memory (dashed circle in attic, only when awake)
      if (s.awake) {
        out += sCircle(cx, bTop + 24, 8, {
          fill: "none",
          stroke: s.wokeJustNow ? "var(--blue)" : "var(--inv)",
          sw: 1.4,
          dash: "3 2.5",
        });
        if (s.memory) {
          out += sCircle(cx, bTop + 24, 3, { fill: "var(--inv)" });
        }
      }

      // 4 windows across Oak's facade (matching the 4 phones below)
      const winXs = [cx - 42, cx - 14, cx + 14, cx + 42];
      const winY = bTop + 50;
      s.slots.forEach((slot, i) => {
        const wx = winXs[i];
        if (slot.open) {
          out += sRect(wx - 8, winY - 7, 16, 14, {
            rx: 2,
            fill: s.awake ? "var(--inv)" : "var(--bg)",
            stroke: s.awake ? "var(--inv)" : "var(--ink)",
            sw: 1.4,
          });
          if (!s.awake) {
            out += sCircle(wx, winY, 2.2, { fill: "var(--ink)" });
          }
        } else {
          const st = s.awake ? "var(--inv)" : "var(--ring)";
          out += sRect(wx - 8, winY - 7, 16, 14, {
            rx: 2,
            fill: "none",
            stroke: st,
            sw: 1.1,
            opacity: s.awake ? 0.35 : 0.75,
          });
          out += sLine(wx - 6, winY + 5, wx + 6, winY - 5, {
            stroke: st,
            sw: 1,
            opacity: s.awake ? 0.35 : 0.75,
          });
        }
      });

      // Drawing 2: Storage ledger plaque at Oak's base
      const plaqueW = storageMode ? 104 : 64;
      const plaqueH = 22;
      const plaqueY = bBot - plaqueH - 2;
      out += sRect(cx - plaqueW / 2, plaqueY, plaqueW, plaqueH, {
        rx: 2,
        fill: s.awake ? "var(--bg)" : "var(--soft)",
        stroke: storageMode ? "var(--blue)" : "var(--ink)",
        sw: storageMode ? 1.8 : 1.35,
      });
      out += sLine(cx - plaqueW / 2 - 4, bBot - 1, cx + plaqueW / 2 + 4, bBot - 1, {
        stroke: storageMode ? "var(--blue)" : "var(--ink)",
        sw: 2.2,
      });
      out += sText(cx, plaqueY + 15, storageMode ? "storage: 4" : "Oak", {
        size: 12.5,
        weight: 600,
        fill: storageMode ? "var(--blue)" : "var(--ink)",
        mono: true,
      });

      // Lines, folded word tags, and 4 phones
      const tagY = 198;
      const phoneY = 258;
      s.slots.forEach((slot, i) => {
        const wx = winXs[i];
        const px = PHONE_XS[i];

        if (slot.open) {
          const activeRead = (s.wokeJustNow || reading) && slot.note != null;
          out += sLine(wx, bBot + 1, px, phoneY - 14, {
            stroke: activeRead ? "var(--blue)" : "var(--ring)",
            sw: activeRead ? 1.6 : 1.35,
          });
          const mx = wx + (px - wx) * 0.56;
          out += drawWordTag(mx, tagY, slot.note || "", {
            open: true,
            blank: slot.note == null,
            highlight: activeRead,
          });

          if (reading && slot.note != null) {
            const dotX = mx + (wx - mx) * ep;
            const dotY = tagY + (bBot - tagY) * ep;
            out += sCircle(dotX, dotY, 4.5, { fill: "var(--blue)" });
          }
          if (isReturning && last.slot === i) {
            const dotX = px + (wx - px) * ep;
            const dotY = phoneY - 14 + (bBot - (phoneY - 14)) * ep;
            out += sCircle(dotX, dotY, 4.5, { fill: "var(--blue)" });
          }
        } else {
          // Drawing 4: Snipped wire with gap + X
          const breakX = wx + (px - wx) * 0.36;
          const breakY = bBot + (phoneY - 14 - bBot) * 0.36;
          out += sLine(wx, bBot + 1, breakX, breakY, {
            stroke: "var(--ring)",
            sw: 1.25,
            dash: "3 3",
          });
          out += sLine(breakX - 4, breakY - 4, breakX + 4, breakY + 4, { stroke: "var(--ring)", sw: 1.35 });
          out += sLine(breakX + 4, breakY - 4, breakX - 4, breakY + 4, { stroke: "var(--ring)", sw: 1.35 });
          if (isHangingUp && last.slot === i) {
            out += sCircle(breakX, breakY, 5, { fill: "var(--red)", opacity: 1 - ep });
          }
        }

        out += drawPhoneHandset(px, phoneY, slot.open, slot.label);
      });

      // The sentence exists only while the object is awake and has read it back.
      // A word nobody holds any more leaves a visible gap, never an error.
      const lineOpacity = isSleepingNow ? 1 - ep : isWaking ? ep : 1;
      const lineThere = s.awake || isSleepingNow;
      const sentenceY = 338;
      s.slots.forEach((slot, i) => {
        const px = PHONE_XS[i];
        if (slot.word != null && lineThere) {
          const fromStorage = slot.source === "storage";
          out += sText(px, sentenceY, slot.word, {
            size: 18,
            weight: 600,
            opacity: lineOpacity,
            fill: fromStorage ? "var(--blue)" : "var(--ink)",
          });
          if (fromStorage) {
            out += sLine(px - 26, sentenceY + 7, px + 26, sentenceY + 7, {
              stroke: "var(--blue)",
              sw: 2,
            });
            if (reading) {
              const dotX = cx + (px - cx) * ep;
              const dotY = bBot + (sentenceY - 18 - bBot) * ep;
              out += sCircle(dotX, dotY, 4, { fill: "var(--blue)" });
            }
          }
        } else {
          // Visible gap in the sentence — empty air above a dashed baseline
          out += sLine(px - 28, sentenceY + 3, px + 28, sentenceY + 3, {
            stroke: "var(--ring)",
            sw: 1.6,
            dash: "4 4",
          });
        }
      });

      // Quiet footer at y = 376
      const missingCount = s.missingSlots.length;
      const fromStorageCount = s.slots.filter((sl) => sl.source === "storage").length;
      const held = s.slots.filter((sl) => sl.note != null).length;
      const footer = !s.awake
        ? `No sentence in the object. ${held} ${held === 1 ? "word waits" : "words wait"} on the phones${storageMode ? ", all 4 in storage" : ""}.`
        : storageMode
        ? fromStorageCount > 0
          ? `4 of 4 words · ${fromStorageCount} filled from storage`
          : `4 of 4 words · saved on connections and in storage`
        : missingCount === 0
          ? `4 of 4 words · read from open connections`
          : `${4 - missingCount} of 4 words · ${missingCount} ${missingCount === 1 ? "hole" : "holes"} where a phone left`;

      out += sText(cx, 376, footer, {
        size: 13.5,
        weight: 500,
        fill: "var(--mid)",
      });

      svg.innerHTML = out;
      const spokenSentence = s.awake ? s.words.map((w) => (w == null ? "blank" : w)).join(" ") : "not read back yet";
      svg.setAttribute(
        "aria-label",
        `The audience is the save file. ${topLabel}. Sentence: ${spokenSentence}. ${footer}.`,
      );
    }

    return {
      show(events, newest, ui = { mode: "attachment-only" }) {
        if (destroyed) return;
        cancelAnim();
        if (!newest || reducedMotion) {
          renderFrame(events, ui, 1, false);
          return;
        }
        const duration = 360;
        const start = clock.now();
        const step = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          renderFrame(events, ui, t, t < 1);
          if (t < 1) {
            rafId = clock.raf(step);
          } else {
            rafId = 0;
          }
        };
        renderFrame(events, ui, 0, true);
        rafId = clock.raf(step);
      },
      destroy() {
        destroyed = true;
        cancelAnim();
        svg.remove();
      },
    };
  },
};

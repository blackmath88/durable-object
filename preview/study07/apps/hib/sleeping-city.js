// Application 1: Sleeping city (Use it, Local simulation)
// Shares the `hib:city` event list with `save-file`.
// Four buildings on a night street: each is a separate Durable Object with its own phones.

import {
  HIB_LIST,
  AUDIENCE_BUILDING,
  BUILDINGS,
  seedHibCity,
  deriveCity,
} from "./model.js";
import {
  STAGE_BOX,
  thumbSvg,
  tCircle,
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

const STREET_Y = 264;

const LAYOUT = {
  b0: { cx: 86, w: 88, h: 122, roof: "gable", statusY: 96, memY: 162, winY: 202 },
  b1: { cx: 216, w: 88, h: 154, roof: "tower", statusY: 88, memY: 146, winY: 196 },
  b2: { cx: 348, w: 96, h: 136, roof: "stepped", statusY: 106, memY: 160, winY: 200 },
  b3: { cx: 476, w: 86, h: 112, roof: "flat", statusY: 130, memY: 170, winY: 204 },
};

function buildingOutlinePath(cx, w, h, roof) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y1 = STREET_Y;
  const y0 = y1 - h;
  if (roof === "gable") {
    return `M ${x0} ${y1} L ${x0} ${y0} L ${cx} ${y0 - 24} L ${x1} ${y0} L ${x1} ${y1} Z`;
  }
  if (roof === "tower") {
    const notch = 16;
    return `M ${x0} ${y1} L ${x0} ${y0 + 10} L ${x0 + notch} ${y0 + 10} L ${x0 + notch} ${y0} L ${x1 - notch} ${y0} L ${x1 - notch} ${y0 + 10} L ${x1} ${y0 + 10} L ${x1} ${y1} Z`;
  }
  if (roof === "stepped") {
    return `M ${x0} ${y1} L ${x0} ${y0 + 16} L ${cx - 6} ${y0 + 16} L ${cx - 6} ${y0} L ${x1} ${y0} L ${x1} ${y1} Z`;
  }
  return `M ${x0} ${y1} L ${x0} ${y0} L ${x1} ${y0} L ${x1} ${y1} Z`;
}

// Drawing 1: Memory (RAM) — dashed volatile circle in the attic.
function drawMemory(cx, cy, building, { wakingProgress = 0, ringProgress = 0 } = {}) {
  if (!building.awake) return "";
  const stroke = building.wokeJustNow ? "var(--blue)" : "var(--inv)";
  let out = sCircle(cx, cy, 8.5, {
    fill: "none",
    stroke,
    sw: 1.4,
    dash: "3 2.5",
    opacity: building.wokeJustNow ? 0.95 : 0.85,
  });
  if (building.memory) {
    out += sCircle(cx, cy, 3.4, { fill: "var(--inv)" });
  }
  if (wakingProgress > 0 && wakingProgress < 1) {
    out += sCircle(cx, cy, 8.5 + 6 * wakingProgress, {
      stroke: "var(--blue)",
      sw: 1.35,
      opacity: 1 - wakingProgress,
    });
  } else if (ringProgress > 0 && ringProgress < 1) {
    out += sCircle(cx, cy, 8.5 + 7 * ringProgress, {
      stroke: "var(--blue)",
      sw: 1.5,
      opacity: 1 - ringProgress,
    });
  }
  return out;
}

// Drawing 2: Storage (ctx.storage) — solid engraved door plaque with bottom ledger bar.
function drawStoragePlaque(cx, building, highlight) {
  const pw = 56;
  const ph = 22;
  const px = cx - pw / 2;
  const py = STREET_Y - ph - 3;
  const fill = building.awake ? "var(--bg)" : "var(--soft)";
  const stroke = highlight ? "var(--blue)" : "var(--ink)";
  const sw = highlight ? 2 : 1.35;
  return (
    sRect(px, py, pw, ph, { rx: 2, fill, stroke, sw }) +
    sLine(px - 3, STREET_Y - 2, px + pw + 3, STREET_Y - 2, {
      stroke: highlight ? "var(--blue)" : "var(--ink)",
      sw: 2.2,
    }) +
    sText(cx, py + 15, building.storage.name, {
      size: 12.5,
      weight: 600,
      fill: highlight ? "var(--blue)" : "var(--ink)",
      mono: true,
    })
  );
}

// Drawing 3: Attachment note (ws.serializeAttachment) — folded-corner paper tag on the wire.
function drawAttachmentTag(x, y, hasNote, highlight) {
  const w = 12;
  const h = 14;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const fold = 4;
  const d = `M ${x0} ${y0} L ${x0 + w - fold} ${y0} L ${x0 + w} ${y0 + fold} L ${x0 + w} ${y0 + h} L ${x0} ${y0 + h} Z`;
  const stroke = highlight ? "var(--blue)" : hasNote ? "var(--ink)" : "var(--ring)";
  let out = `<path d="${d}" fill="var(--bg)" stroke="${stroke}" stroke-width="${highlight ? 1.7 : 1.25}"${hasNote ? "" : ' stroke-dasharray="2.5 2"'}/>`;
  if (hasNote) {
    out += `<path d="M ${x0 + w - fold} ${y0} L ${x0 + w - fold} ${y0 + fold} L ${x0 + w} ${y0 + fold}" fill="none" stroke="${stroke}" stroke-width="1"/>`;
    out += sLine(x0 + 2.5, y0 + 7.5, x0 + w - 2.5, y0 + 7.5, { stroke, sw: 1.1 });
    out += sLine(x0 + 2.5, y0 + 10.5, x0 + w - 4, y0 + 10.5, { stroke, sw: 1.1 });
  }
  return out;
}

// Drawing 4: Closed connection — snipped wire stub with gap + small X mark.
function drawClosedStub(x, topY) {
  const midY = topY + 18;
  return (
    sLine(x, topY, x, midY - 4, { stroke: "var(--ring)", sw: 1.25, dash: "2 3" }) +
    sLine(x - 3, midY - 1, x + 3, midY + 5, { stroke: "var(--ring)", sw: 1.25 }) +
    sLine(x + 3, midY - 1, x - 3, midY + 5, { stroke: "var(--ring)", sw: 1.25 })
  );
}

// Small upright phone handset (stays solid when open; hibernation is on the server, not the phone).
function drawPhone(x, y, open) {
  const pw = 10;
  const ph = 16;
  return (
    sRect(x - pw / 2, y - ph / 2, pw, ph, {
      rx: 2,
      fill: open ? "var(--ink)" : "var(--bg)",
      stroke: open ? "var(--ink)" : "var(--ring)",
      sw: 1.25,
    }) +
    (open
      ? sLine(x - 2, y + 4.5, x + 2, y + 4.5, { stroke: "var(--inv)", sw: 1.1 })
      : "")
  );
}

export default {
  slug: "sleeping-city",
  title: "Sleeping city",
  line: "Quiet buildings leave memory while their phone lines stay open. Ring one doorbell to wake only that object.",
  use: "use",
  kind: "simulation",
  list: HIB_LIST,
  seed: seedHibCity,
  defaultUi: { building: "b1" },

  // Square thumbnail: left hollow sleeping building with open wire to phone, right solid awake building with blue ring.
  thumb() {
    return thumbSvg(
      tRect(6, 14, 12, 18, { rx: 1.5, fill: "none", stroke: "currentColor", sw: 1.6 }) +
        tLine(12, 32, 12, 38, { stroke: "currentColor", sw: 1.3, opacity: 0.6 }) +
        tCircle(12, 39, 2, { fill: "currentColor" }) +
        tRect(24, 9, 13, 23, { rx: 1.5, fill: "currentColor", stroke: "currentColor", sw: 1.6 }) +
        tLine(30.5, 32, 30.5, 38, { stroke: "currentColor", sw: 1.3, opacity: 0.6 }) +
        tCircle(30.5, 39, 2, { fill: "currentColor" }) +
        tCircle(30.5, 5, 2.4, { fill: "var(--blue)" }),
    );
  },

  options(ui) {
    const selected = ui?.building || "b1";
    return BUILDINGS.map((b) => ({
      label: b.name,
      active: selected === b.id,
      patch: { building: b.id },
    }));
  },

  controls(events, ui) {
    const state = deriveCity(events);
    const id = ui?.building || "b1";
    const b = state.byId.get(id) || state.buildings[1];
    const openCount = b.phones.filter((p) => p.open).length;

    return [
      {
        label: `Ring ${b.name}`,
        primary: true,
        event: () => ({ type: "ring", building: b.id, reason: "doorbell" }),
      },
      {
        label: "Let it get quiet",
        disabled: state.awakeCount === 0,
        event: () => ({ type: "quiet" }),
      },
      {
        label: "Hang up a phone",
        disabled: openCount === 0,
        event: () => ({ type: "hangup", building: b.id }),
      },
      {
        label: "Move someone in",
        disabled: openCount >= b.phones.length,
        // The words of Oak's phones lived only on their connections. A new one starts blank.
        event: () => ({ type: b.id === AUDIENCE_BUILDING ? "reconnect" : "connect", building: b.id }),
      },
    ];
  },

  report(events, ui) {
    const s = deriveCity(events);
    const id = ui?.building || "b1";
    const sel = s.byId.get(id) || s.buildings[1];
    const last = s.lastAction;

    if (!last) {
      return `Elm sleeps with 2 open phone lines, Bay sleeps with none, and Oak and Ash are awake in memory.`;
    }
    if (last.kind === "quiet") {
      if (last.slept.length === 0) {
        return `Every building is already asleep. Open phone lines stay connected while objects leave memory.`;
      }
      const names = last.slept.map((bid) => s.byId.get(bid).name).join(" and ");
      return `Quiet time passed: ${names} left memory and cleared ordinary fields, while storage and open phone lines stayed.`;
    }
    if (last.kind === "wake") {
      return `Only ${last.name} woke up: it started with empty memory, read its name from storage and ${last.recoveredCount} connection ${last.recoveredCount === 1 ? "note" : "notes"}, and remembers this one ring.`;
    }
    if (last.kind === "ring") {
      return `${last.name} was already awake, so it now remembers ${last.memory}. No other building noticed.`;
    }
    if (last.kind === "read") {
      return `${last.name} read ${last.recoveredCount} connection ${last.recoveredCount === 1 ? "note" : "notes"} from its open phones.`;
    }
    if (last.kind === "hangup") {
      const noteText = last.lostNote ? ` and its note "${last.lostNote}" is gone` : "";
      return `One phone hung up at ${last.name}${noteText}${last.woke ? ", and the closing line woke the building" : ""}; ${last.openRemaining} open ${last.openRemaining === 1 ? "line remains" : "lines remain"}.`;
    }
    if (last.kind === "connect") {
      const wokeText = last.woke ? ` waking ${last.name} with empty memory` : ` while ${last.name} stayed awake`;
      return `A new phone connected to ${last.name} with note "${last.note}",${wokeText}.`;
    }
    if (last.kind === "reconnect") {
      return `Phone ${last.slot + 1} connected to ${last.name} without a note: the old one went with the old connection.`;
    }
    return `${sel.name} is ${sel.awake ? "awake" : "asleep"}.`;
  },

  rule() {
    return (
      `// accept connection and attach up to 16,384 bytes\n` +
      `this.ctx.acceptWebSocket(ws);\n` +
      `ws.serializeAttachment({ note });\n` +
      `// after hibernation, constructor runs with empty fields;\n` +
      `// storage and open socket notes are read back:\n` +
      `const name = await this.ctx.storage.get("name");\n` +
      `const notes = this.ctx.getWebSockets().map(s => s.deserializeAttachment());`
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
      const s = deriveCity(events);
      const selectedId = ui?.building || "b1";
      const p = clamp01(progress);
      const ep = easeOut(p);
      const last = s.lastAction;

      let out = "";

      // Street ground line (matching opening.js 1.35px ring stroke)
      out += sLine(24, STREET_Y, 536, STREET_Y, { stroke: "var(--ring)", sw: 1.35 });

      for (const b of s.buildings) {
        const geo = LAYOUT[b.id];
        const topY = STREET_Y - geo.h;
        const isSelected = b.id === selectedId;
        const isSleepingNow = animated && p < 1 && last?.kind === "quiet" && last.slept.includes(b.id);
        const isWaking = animated && p < 1 && last && (last.kind === "wake" || last.woke) && last.building === b.id;
        const isRinging = animated && p < 1 && last && (last.kind === "ring" || last.kind === "wake") && last.building === b.id;
        const isConnecting = animated && p < 1 && last && (last.kind === "connect" || last.kind === "reconnect") && last.building === b.id;
        const isHangingUp = animated && p < 1 && last?.kind === "hangup" && last.building === b.id;

        // Top status label above roof
        const ramLabel = !b.awake
          ? "asleep"
          : b.memory && !isWaking // on waking, memory is seen empty first
            ? `remembers ${b.memory}`
            : "remembers nothing";
        out += sText(geo.cx, geo.statusY, ramLabel, {
          size: 12.5,
          weight: b.awake ? 500 : 400,
          fill: !b.awake ? "var(--dim)" : b.wokeJustNow ? "var(--blue)" : "var(--mid)",
        });

        // Building silhouette: solid black when awake, hollow when sleeping, smooth fade like opening.js
        const d = buildingOutlinePath(geo.cx, geo.w, geo.h, geo.roof);
        const fillOpacity = isSleepingNow ? 1 - ep : isWaking ? ep : b.awake ? 1 : 0;
        out += `<path d="${d}" fill="var(--bg)" stroke="${isSelected ? "var(--blue)" : "var(--ink)"}" stroke-width="${isSelected ? 2.2 : 1.8}" stroke-linejoin="round"/>`;
        if (fillOpacity > 0.005) {
          out += `<path d="${d}" fill="var(--ink)" opacity="${fillOpacity.toFixed(3)}"/>`;
          if (isSelected) {
            out += `<path d="${d}" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linejoin="round"/>`;
          }
        }

        // Drawing 1: Memory (dashed circle in attic, present only while awake)
        out += drawMemory(geo.cx, geo.memY, b, {
          wakingProgress: isWaking ? ep : 0,
          ringProgress: isRinging && last.kind === "ring" ? ep : 0,
        });

        // Windows (4 across, aligned directly above each phone wire; the ring of people became its windows)
        const laneXs = [-27, -9, 9, 27].map((dx) => geo.cx + dx);
        b.phones.forEach((phone, idx) => {
          const wx = laneXs[idx];
          const wy = geo.winY;
          const ww = 12;
          const wh = 15;
          if (phone.open) {
            out += sRect(wx - ww / 2, wy - wh / 2, ww, wh, {
              rx: 2,
              fill: b.awake ? "var(--inv)" : "var(--bg)",
              stroke: b.awake ? "var(--inv)" : "var(--ink)",
              sw: 1.4,
            });
            if (!b.awake) {
              out += sCircle(wx, wy, 2.1, { fill: "var(--ink)" });
            }
          } else {
            const wStroke = b.awake ? "var(--inv)" : "var(--ring)";
            out += sRect(wx - ww / 2, wy - wh / 2, ww, wh, {
              rx: 2,
              fill: "none",
              stroke: wStroke,
              sw: 1.1,
              opacity: b.awake ? 0.35 : 0.7,
            });
            out += sLine(wx - ww / 2 + 2, wy + wh / 2 - 2, wx + ww / 2 - 2, wy - wh / 2 + 2, {
              stroke: wStroke,
              sw: 1,
              opacity: b.awake ? 0.35 : 0.7,
            });
          }
        });

        // Drawing 2: Storage door plaque (always present, highlighted on wake)
        out += drawStoragePlaque(geo.cx, b, b.wokeJustNow || isWaking);

        // Connections below street: 4 lanes directly aligned under the 4 windows
        const phoneY = 332;
        const tagY = 296;

        b.phones.forEach((phone, idx) => {
          const lx = laneXs[idx];
          if (phone.open) {
            const readingNote = b.wokeJustNow && phone.note != null;
            out += sLine(lx, STREET_Y + 1, lx, phoneY - 9, {
              stroke: readingNote ? "var(--blue)" : "var(--ring)",
              sw: readingNote ? 1.55 : 1.35,
            });
            // Drawing 3: Attachment tag pinned onto the wire
            out += drawAttachmentTag(lx, tagY, phone.note != null, readingNote);
            // Phone handset at bottom
            out += drawPhone(lx, phoneY, true);

            // Travelling blue readback dot during wake animation
            if (isWaking && phone.note != null) {
              const dotY = tagY - (tagY - STREET_Y + 10) * ep;
              out += sCircle(lx, dotY, 3.8, { fill: "var(--blue)" });
            }
            // Travelling blue connect dot for newly opened phone
            if (isConnecting && last.slot === idx) {
              const dotY = phoneY - 10 - (phoneY - 10 - STREET_Y) * ep;
              out += sCircle(lx, dotY, 4.2, { fill: "var(--blue)" });
            }
          } else if (phone.everClosed) {
            // Drawing 4: Snipped wire + hollow disconnected phone
            out += drawClosedStub(lx, STREET_Y + 2);
            out += drawPhone(lx, phoneY, false);
            if (isHangingUp && last.slot === idx) {
              out += sCircle(lx, STREET_Y + 20, 4.5, { fill: "var(--red)", opacity: 1 - ep });
            }
          }
        });

        // Doorbell arrival pulse during ring/wake animation
        if (isRinging) {
          const startY = Math.max(16, geo.statusY - 24);
          const endY = topY + 6;
          const dotY = startY + (endY - startY) * ep;
          out += sCircle(geo.cx, dotY, 5.5, { fill: "var(--blue)" });
        }
      }

      // Quiet footer status line at y = 376
      const sel = s.byId.get(selectedId) || s.buildings[1];
      const selOpen = sel.phones.filter((p) => p.open).length;
      const selNotes = sel.phones.filter((p) => p.open && p.note != null).length;
      const footer = `${sel.name}: ${sel.awake ? "awake" : "asleep"} · ${selOpen} open ${selOpen === 1 ? "phone" : "phones"} · ${selNotes} ${selNotes === 1 ? "note" : "notes"}`;
      out += sText(280, 376, footer, {
        size: 13.5,
        weight: 500,
        fill: "var(--mid)",
      });

      svg.innerHTML = out;
      svg.setAttribute(
        "aria-label",
        `Sleeping city. ${s.awakeCount} of 4 buildings awake, ${s.openConnections} open phone connections. Selected: ${footer}.`,
      );
    }

    return {
      show(events, newest, ui = { building: "b1" }) {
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

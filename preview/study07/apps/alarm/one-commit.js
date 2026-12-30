// Application 1 for alarm: One envelope (Use it, Local simulation)
// Six small edits arrive in a hurry. The first sets one alarm; the others join.
// One envelope with one stamp leaves. A lost receipt retries with the same batch id,
// the receiver keeps it once, and edits that arrive during sending wait for the next envelope.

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
  sArrowHead,
  clamp01,
  easeOut,
  smoothstep,
  defaultClock,
} from "../../draw.js";

export const ONE_COMMIT_LIST = "alarm:one-commit";
export const MAX_PENDING = 6;
export const WINDOW_S = 10;

export const seedOneCommit = () => [];

export function deriveOneCommit(events) {
  const seen = new Set();
  let now = 0;
  let editSeq = 0;
  let batchSeq = 0;
  let alarmAt = null;
  let queued = []; // edits waiting for the current alarm (or being sent right now)
  let inFlight = null; // { batchId, editIds, sentAt } when receipt was lost
  let waiting = []; // edits that arrived while inFlight was sending
  const receivedIds = new Set();
  const keptBatches = []; // [{ batchId, count }]
  let duplicateDeliveries = 0;
  let last = null;

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "save") {
      const count = Math.max(1, Math.min(3, ev.count ?? 1));
      const added = [];
      for (let i = 0; i < count; i++) {
        if (inFlight) {
          if (waiting.length >= MAX_PENDING) break;
          editSeq += 1;
          now += 1;
          const id = `e${editSeq}`;
          waiting.push({ id, at: now });
          added.push(id);
        } else {
          if (queued.length >= MAX_PENDING) break;
          editSeq += 1;
          now += 1;
          const id = `e${editSeq}`;
          const first = queued.length === 0 && alarmAt === null;
          queued.push({ id, at: now });
          if (first) alarmAt = now + WINDOW_S;
          added.push(id);
        }
      }
      if (added.length > 0) {
        last = {
          kind: inFlight ? "save-during-send" : "save",
          added,
          armedNow: !inFlight && queued.length === added.length,
          index,
        };
      }
    } else if (ev.type === "alarm") {
      if (inFlight) {
        // Retry carries the exact same batchId.
        now = Math.max(now + 2, alarmAt ?? now + 2);
        const batchId = inFlight.batchId;
        const already = receivedIds.has(batchId);
        if (already) {
          duplicateDeliveries += 1;
        } else {
          receivedIds.add(batchId);
          keptBatches.push({ batchId, count: inFlight.editIds.length });
        }
        const sentSet = new Set(inFlight.editIds);
        queued = queued.filter((item) => !sentSet.has(item.id));
        const keptWaiting = waiting.length;
        // Move edits that arrived during sending into the next envelope's queue.
        if (waiting.length > 0) {
          queued = waiting.slice();
          waiting = [];
          alarmAt = now + WINDOW_S;
        } else {
          alarmAt = null;
        }
        const sentCount = inFlight.editIds.length;
        inFlight = null;
        last = {
          kind: "retry-ok",
          batchId,
          sentCount,
          alreadyKept: already,
          keptWaiting,
          index,
        };
      } else if (queued.length > 0) {
        now = Math.max(now + 1, alarmAt ?? now + 1);
        batchSeq += 1;
        const batchId = `b${batchSeq}`;
        const editIds = queued.map((item) => item.id);
        if (ev.loseReceipt) {
          // Delivered to receiver, but receipt lost before sender deletes.
          if (!receivedIds.has(batchId)) {
            receivedIds.add(batchId);
            keptBatches.push({ batchId, count: editIds.length });
          }
          inFlight = { batchId, editIds, sentAt: now };
          alarmAt = now + 2; // retry alarm
          last = {
            kind: "lost-receipt",
            batchId,
            sentCount: editIds.length,
            index,
          };
        } else {
          if (!receivedIds.has(batchId)) {
            receivedIds.add(batchId);
            keptBatches.push({ batchId, count: editIds.length });
          }
          const sentSet = new Set(editIds);
          queued = queued.filter((item) => !sentSet.has(item.id));
          alarmAt = null;
          last = {
            kind: "sent",
            batchId,
            sentCount: editIds.length,
            index,
          };
        }
      }
    }
  }

  return {
    now,
    alarmAt,
    queued: queued.map((q) => ({ ...q })),
    inFlight: inFlight ? { ...inFlight, editIds: [...inFlight.editIds] } : null,
    waiting: waiting.map((w) => ({ ...w })),
    keptBatches: keptBatches.map((b) => ({ ...b })),
    duplicateDeliveries,
    last,
  };
}

function slip(x, y, rot, { fill = "var(--bg)", stroke = "var(--ink)", lineStroke = "var(--mid)" } = {}) {
  return (
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})">` +
    `<path d="M -22 -14 L 14 -14 L 22 -6 L 22 14 L -22 14 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M 14 -14 L 14 -6 L 22 -6" fill="none" stroke="${stroke}" stroke-width="1.1"/>` +
    `<line x1="-15" y1="-4" x2="8" y2="-4" stroke="${lineStroke}" stroke-width="1.3" stroke-linecap="round"/>` +
    `<line x1="-15" y1="2" x2="13" y2="2" stroke="${lineStroke}" stroke-width="1.3" stroke-linecap="round"/>` +
    `<line x1="-15" y1="8" x2="3" y2="8" stroke="${lineStroke}" stroke-width="1.3" stroke-linecap="round"/>` +
    `</g>`
  );
}

function envelope(cx, cy, { solid, sealed, stamp, alarmArmed, badge }) {
  const w = 136;
  const h = 86;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const fill = solid ? "var(--ink)" : "var(--bg)";
  const stroke = solid ? "var(--ink)" : "var(--ink)";
  const seam = solid ? "var(--inv)" : "var(--ring)";
  let out = "";

  // Open top flap behind slips when not sealed
  if (!sealed) {
    out += `<path d="M ${x0} ${y0} L ${cx} ${y0 - 30} L ${x0 + w} ${y0}" fill="var(--sub)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>`;
  }

  // Body
  out += sRect(x0, y0, w, h, { rx: 3, fill, stroke, sw: 1.8 });

  // Side folds
  out += `<path d="M ${x0 + 2} ${y0 + h - 2} L ${cx - 18} ${cy + 6} M ${x0 + w - 2} ${y0 + h - 2} L ${cx + 18} ${cy + 6}" fill="none" stroke="${seam}" stroke-width="1.2" opacity="0.65"/>`;

  // Sealed front flap
  if (sealed) {
    out += `<path d="M ${x0 + 1} ${y0 + 1} L ${cx} ${cy + 14} L ${x0 + w - 1} ${y0 + 1}" fill="none" stroke="${seam}" stroke-width="1.5" stroke-linejoin="round"/>`;
  }

  // Postage stamp in upper-right corner when sealed or has slips
  if (stamp) {
    const sx = x0 + w - 28;
    const sy = y0 + 10;
    out += sRect(sx, sy, 18, 22, { rx: 1, fill: solid ? "var(--inv)" : "var(--soft)", stroke: solid ? "var(--inv)" : "var(--ink)", sw: 1.2, dash: "2 1.5" });
    out += sCircle(sx + 9, sy + 11, 4.5, { fill: "none", stroke: solid ? "var(--ink)" : "var(--mid)", sw: 1.1 });
  }

  // Small single-alarm dial pinned on top-left corner when armed
  if (alarmArmed) {
    const ax = x0 + 18;
    const ay = y0 + 18;
    out += sCircle(ax, ay, 10, { fill: solid ? "var(--inv)" : "var(--bg)", stroke: "var(--blue)", sw: 1.8 });
    out += sLine(ax, ay, ax, ay - 5.5, { stroke: "var(--blue)", sw: 1.6 });
    out += sLine(ax, ay, ax + 4.5, ay + 1.5, { stroke: "var(--blue)", sw: 1.6 });
  }

  if (badge) {
    out += sText(cx, y0 + h - 14, badge, {
      size: 13.5,
      weight: 600,
      fill: solid ? "var(--inv)" : "var(--mid)",
      mono: true,
    });
  }
  return out;
}

function receiverTray(cx, cy, batches) {
  const w = 112;
  const h = 116;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  let out = "";
  // Open wooden/wire inbox tray silhouette
  out += `<path d="M ${x0} ${y0 + 16} L ${x0} ${y0 + h} L ${x0 + w} ${y0 + h} L ${x0 + w} ${y0 + 16}" fill="var(--sub)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>`;
  out += `<path d="M ${x0} ${y0 + 16} L ${x0 + 28} ${y0 + 16} Q ${cx} ${y0 + 30} ${x0 + w - 28} ${y0 + 16} L ${x0 + w} ${y0 + 16}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`;

  // Stacked received envelopes inside tray (up to 5 visible)
  const shown = batches.slice(-5);
  shown.forEach((b, i) => {
    const ey = y0 + h - 18 - i * 16;
    out += sRect(x0 + 12, ey, w - 24, 13, { rx: 2, fill: "var(--ink)", stroke: "var(--inv)", sw: 1 });
    out += `<path d="M ${x0 + 14} ${ey + 2} L ${cx} ${ey + 8} L ${x0 + w - 14} ${ey + 2}" fill="none" stroke="var(--inv)" stroke-width="1" opacity="0.7"/>`;
  });

  const label = batches.length === 0 ? "Inbox empty" : `Kept ${batches.length}`;
  out += sText(cx, y0 + h + 24, label, { size: 13.5, weight: 550, fill: "var(--ink)" });
  return out;
}

export function drawOneCommit(s, { progress = 1, animated = false } = {}) {
  const p = clamp01(progress);
  const ep = easeOut(p);
  const sp = smoothstep(p);
  const last = s.last;

  const envX = 278;
  const envY = 196;
  const trayX = 468;
  const trayY = 196;

  let out = "";

  // Thin link from envelope to receiver tray
  out += sLine(envX + 74, envY, trayX - 62, trayY, {
    stroke: s.inFlight ? "var(--red)" : "var(--ring)",
    sw: 1.4,
    dash: s.inFlight ? "5 4" : "",
  });
  out += sArrowHead(trayX - 64, trayY, 0, s.inFlight ? "var(--red)" : "var(--ring)");

  // Loose slips on the left desk:
  // When inFlight, `waiting` slips sit on the desk waiting for the next envelope.
  // Otherwise, `queued` slips sit tucked at the mouth of the envelope.
  const deskSlips = s.inFlight ? s.waiting : s.queued;
  const slipCoords = [
    [76, 136, -8],
    [118, 162, 5],
    [74, 198, 4],
    [122, 224, -6],
    [78, 260, -4],
    [120, 282, 7],
  ];

  deskSlips.forEach((_, i) => {
    const [sx, sy, rot] = slipCoords[i % slipCoords.length];
    const isNewest = animated && p < 1 && (last?.kind === "save" || last?.kind === "save-during-send") && i >= deskSlips.length - last.added.length;
    const x = isNewest ? sx - 36 * (1 - ep) : sx;
    const y = isNewest ? sy - 18 * (1 - ep) : sy;
    out += slip(x, y, rot, {
      fill: s.inFlight ? "var(--bg)" : "var(--sub)",
      stroke: isNewest ? "var(--blue)" : "var(--ink)",
    });
  });

  // Slips tucked into the open envelope mouth when queued & not inFlight
  if (!s.inFlight && s.queued.length > 0) {
    const peek = Math.min(4, s.queued.length);
    for (let i = 0; i < peek; i++) {
      const px = envX - 30 + i * 20;
      const py = envY - 40 - (i % 2) * 5;
      out += sRect(px - 12, py, 24, 18, { rx: 1.5, fill: "var(--bg)", stroke: "var(--ink)", sw: 1.3 });
    }
  }

  // Envelope
  const solid = s.queued.length > 0 || Boolean(s.inFlight);
  const sealed = Boolean(s.inFlight);
  const badge = s.inFlight
    ? "Copy to retry"
    : s.queued.length > 0
      ? `${s.queued.length} ${s.queued.length === 1 ? "slip" : "slips"}`
      : "Empty";

  out += envelope(envX, envY, {
    solid,
    sealed,
    stamp: solid,
    alarmArmed: s.alarmAt !== null,
    badge,
  });

  // Receiver tray on the right
  out += receiverTray(trayX, trayY, s.keptBatches);

  // Moving envelope / message packet during animation
  if (animated && p < 1 && last) {
    if (last.kind === "sent" || last.kind === "lost-receipt" || last.kind === "retry-ok") {
      const mx = envX + 74 + (trayX - 64 - (envX + 74)) * sp;
      const my = envY - Math.sin(sp * Math.PI) * 26;
      out += sRect(mx - 14, my - 9, 28, 18, { rx: 2, fill: "var(--blue)" });
      out += `<path d="M ${(mx - 13).toFixed(1)} ${(my - 8).toFixed(1)} L ${mx.toFixed(1)} ${(my + 1).toFixed(1)} L ${(mx + 13).toFixed(1)} ${(my - 8).toFixed(1)}" fill="none" stroke="var(--on-blue)" stroke-width="1.3"/>`;
      if (last.kind === "lost-receipt" && p > 0.55) {
        const rp = (p - 0.55) / 0.45;
        const rx = trayX - 64 - (trayX - 64 - (envX + 74)) * rp * 0.55;
        out += sCircle(rx, envY + 22, 4.5, { fill: "var(--red)", opacity: 1 - rp });
      }
    } else if (last.kind === "save" || last.kind === "save-during-send") {
      const tx = s.inFlight ? 102 : envX - 68;
      const mx = 28 + (tx - 28) * ep;
      out += sCircle(mx, envY, 4.5, { fill: "var(--blue)", opacity: Math.min(1, (1 - p) * 3) });
    }
  }

  // Labels (at most 5 short labels, all >= 13 units, non-overlapping)
  const deskLabel = s.inFlight
    ? s.waiting.length > 0
      ? `Waiting: ${s.waiting.length}`
      : "None waiting"
    : s.queued.length > 0
      ? `Queued: ${s.queued.length}`
      : "Desk clear";
  out += sText(98, 324, deskLabel, { size: 13.5, weight: 550, fill: "var(--ink)" });

  const envLabel = s.inFlight
    ? "Receipt lost"
    : s.alarmAt !== null
      ? "One 10s alarm"
      : "No alarm";
  out += sText(envX, 272, envLabel, {
    size: 13.5,
    weight: 550,
    fill: s.inFlight ? "var(--red)" : s.alarmAt !== null ? "var(--blue)" : "var(--mid)",
  });

  const footer = s.inFlight
    ? "It arrived, but the sender does not know"
    // Only right after a retry; later envelopes had none.
    : last?.kind === "retry-ok"
      ? "Sent twice, kept once"
      : s.queued.length > 0
        ? "One envelope leaves when the alarm rings"
        : "Save an edit to arm the single alarm";
  out += sText(280, 368, footer, { size: 13.5, weight: 500, fill: "var(--mid)" });

  const aria = `One envelope. ${deskLabel}. ${envLabel}. ${s.keptBatches.length} kept in inbox. ${footer}.`;
  return { markup: out, aria };
}

export function oneCommitReport(events, ui) {
  if (ui?.lastDuplicateId) {
    return `Duplicate request ${ui.lastDuplicateId} was already recorded and changed nothing.`;
  }
  const s = deriveOneCommit(events);
  const last = s.last;
  if (!last) {
    return "No edits are queued yet, so no alarm is set.";
  }
  if (last.kind === "save") {
    if (last.armedNow) {
      return `Saved ${last.added.length === 1 ? "the first edit" : `${last.added.length} edits`} and set one 10-second alarm for the envelope.`;
    }
    return `Added ${last.added.length === 1 ? "another edit" : `${last.added.length} edits`} to the same envelope (${s.queued.length} queued); the existing alarm did not move.`;
  }
  if (last.kind === "save-during-send") {
    return `Saved ${last.added.length === 1 ? "an edit" : `${last.added.length} edits`} while ${s.inFlight.batchId} awaits its retry; new edits stay on the desk for the next envelope.`;
  }
  if (last.kind === "sent") {
    return `The alarm sent ${last.sentCount} ${last.sentCount === 1 ? "edit" : "edits"} in one envelope (${last.batchId}) and deleted only what it sent.`;
  }
  if (last.kind === "lost-receipt") {
    return `Envelope ${last.batchId} reached the receiver, but its receipt was lost; the retry will carry the same number, so the receiver can recognise it.`;
  }
  if (last.kind === "retry-ok") {
    const waitingNote = last.keptWaiting > 0
      ? ` ${last.keptWaiting} newer ${last.keptWaiting === 1 ? "edit stays" : "edits stay"} for the next alarm.`
      : "";
    return `Retry sent ${last.batchId} again; the receiver knew the number and kept it once; only its ${last.sentCount} ${last.sentCount === 1 ? "edit was" : "edits were"} deleted.${waitingNote} An alarm can run more than once.`;
  }
  return "One envelope collects edits until the alarm rings.";
}

export function oneCommitControls(events) {
  const s = deriveOneCommit(events);
  const inFlight = Boolean(s.inFlight);
  const full = inFlight ? s.waiting.length >= MAX_PENDING : s.queued.length >= MAX_PENDING;
  const canRing = inFlight || s.queued.length > 0;
  return [
    {
      label: "Save an edit",
      primary: !inFlight && s.queued.length === 0,
      disabled: full,
      event: () => ({ type: "save", count: 1 }),
    },
    {
      label: inFlight ? "Retry the envelope" : "Ring the alarm",
      primary: inFlight || s.queued.length > 0,
      disabled: !canRing,
      event: () => ({ type: "alarm", loseReceipt: false }),
    },
    {
      label: "Send, lose receipt",
      disabled: inFlight || s.queued.length === 0,
      event: () => ({ type: "alarm", loseReceipt: true }),
    },
    {
      label: "Save 3 edits",
      disabled: (inFlight ? s.waiting : s.queued).length + 3 > MAX_PENDING,
      event: () => ({ type: "save", count: 3 }),
    },
  ];
}

export const ONE_COMMIT_RULE = `// saving an edit:
if ((await storage.getAlarm()) == null) await storage.setAlarm(now + 10_000);
await storage.put("edit:" + id, text);
// in alarm(): seal the envelope once, so a retry sends exactly the same edits
let envelope = await storage.get("envelope");
if (!envelope) {
  const edits = await storage.list({ prefix: "edit:" });
  envelope = { id: nextBatchId(), edits: [...edits] };
  await storage.put("envelope", envelope);
}
await send(envelope); // the receiver keeps each envelope id once
await storage.delete([...envelope.edits.map(([key]) => key), "envelope"]);
const newer = await storage.list({ prefix: "edit:" });
if (newer.size > 0) await storage.setAlarm(now + 10_000);`;

export default {
  slug: "one-commit",
  title: "One envelope",
  line: "Six hurried edits share one alarm and one stamp. Lose the receipt and watch the retry keep only what left.",
  use: "use",
  kind: "simulation",
  list: ONE_COMMIT_LIST,
  seed: seedOneCommit,
  defaultUi: {},

  // Thumbnail: envelope with folded flap, tucked slip, and blue corner stamp.
  thumb() {
    return thumbSvg(
      tRect(6, 14, 32, 22, { rx: 2, stroke: "currentColor", sw: 1.7 }) +
      '<path d="M 7 15 L 22 26 L 37 15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
      tRect(11, 7, 13, 7, { rx: 1, fill: "currentColor" }) +
      tRect(29, 17, 6, 7, { rx: 1, fill: "var(--blue)" }) +
      tCircle(13, 30, 2.2, { fill: "var(--blue)" }),
    );
  },

  options: () => [],
  controls: (events) => oneCommitControls(events),
  report: (events, ui) => oneCommitReport(events, ui),
  rule: () => ONE_COMMIT_RULE,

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
      const { markup, aria } = drawOneCommit(state, { progress, animated });
      svg.innerHTML = markup;
      svg.setAttribute("aria-label", aria);
    }

    return {
      show(events, newest) {
        if (destroyed) return;
        const interrupted = rafId !== 0;
        cancel();
        const state = deriveOneCommit(events);
        if (!newest || reducedMotion || interrupted) {
          paint(state, 1, false);
          return;
        }
        const duration = 380;
        const start = clock.now();
        const tick = (now) => {
          if (destroyed) return;
          const t = clamp01((now - start) / duration);
          paint(state, t, t < 1);
          if (t < 1) {
            rafId = clock.raf(tick);
          } else {
            rafId = 0;
          }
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

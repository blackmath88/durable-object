// Pure single-alarm timer models for `timers/three-trays` and `timers/one-arm`.
// Mirrors Cloudflare's "alarms at scale" pattern: one physical alarm per object,
// timers stored as rows, armAlarm() always targets MIN(due_at), and a late wake
// drains every overdue row in due_at order.

export const THREE_TRAYS_LIST = "timers:three-trays";
export const ONE_ARM_LIST = "timers:one-arm";

// Shared single-alarm SQLite-equivalent scheduler helpers.
export function earliestDue(rows) {
  if (rows.length === 0) return null;
  let min = rows[0].dueAt;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].dueAt < min) min = rows[i].dueAt;
  }
  return min;
}

export function drainDue(rows, now) {
  const sorted = rows.slice().sort((a, b) => (a.dueAt - b.dueAt) || (a.seq - b.seq));
  const due = [];
  const rest = [];
  for (const row of sorted) {
    if (row.dueAt <= now) due.push(row);
    else rest.push(row);
  }
  return { due, rest, nextAlarm: earliestDue(rest) };
}

// --- 1. timers/three-trays ---

const PRINT_NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"];

export const seedThreeTrays = () => [];

export function deriveThreeTrays(events) {
  const seen = new Set();
  let now = 0;
  let seq = 0;
  let nameIdx = 0;
  // Start with 3 prints in 3 trays with different bath times.
  let trays = [
    { id: "p1", name: "Print A", tray: 0, dueAt: 40, seq: ++seq },
    { id: "p2", name: "Print B", tray: 1, dueAt: 65, seq: ++seq },
    { id: "p3", name: "Print C", tray: 2, dueAt: 95, seq: ++seq },
  ];
  nameIdx = 3;
  let alarmAt = earliestDue(trays);
  let lifted = []; // prints removed on most recent wake, in due order
  let totalLifted = 0;
  let last = null;

  function freeTray() {
    const used = new Set(trays.map((t) => t.tray));
    for (let i = 0; i < 4; i++) if (!used.has(i)) return i;
    return null;
  }

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "add-quick") {
      const slot = freeTray();
      if (slot === null) continue;
      const prevAlarm = alarmAt;
      // Finishes before the current earliest print if possible, making the single hand jump!
      const targetDue = prevAlarm !== null && prevAlarm > now + 12
        ? Math.max(now + 10, prevAlarm - 20)
        : now + 15;
      const label = `Print ${PRINT_NAMES[nameIdx % PRINT_NAMES.length]}`;
      nameIdx += 1;
      const row = { id: `p${++seq}`, name: label, tray: slot, dueAt: targetDue, seq };
      trays.push(row);
      alarmAt = earliestDue(trays);
      const jumped = prevAlarm !== null && alarmAt < prevAlarm;
      last = { kind: "add-quick", row, prevAlarm, alarmAt, jumped, index };
    } else if (ev.type === "wake") {
      if (trays.length === 0 || alarmAt === null) continue;
      const lateBy = ev.lateBy ? Number(ev.lateBy) : 0;
      now = Math.max(now, alarmAt) + lateBy;
      const result = drainDue(trays, now);
      lifted = result.due;
      totalLifted += lifted.length;
      trays = result.rest;
      alarmAt = result.nextAlarm;
      last = {
        kind: lateBy > 0 ? "late-wake" : "wake",
        lateBy,
        lifted: lifted.map((r) => ({ ...r })),
        remaining: trays.length,
        alarmAt,
        index,
      };
    } else if (ev.type === "refill") {
      if (trays.length >= 3) continue;
      const added = [];
      const offsets = [35, 60, 90];
      for (const off of offsets) {
        const slot = freeTray();
        if (slot === null || trays.length >= 3) break;
        const label = `Print ${PRINT_NAMES[nameIdx % PRINT_NAMES.length]}`;
        nameIdx += 1;
        const row = { id: `p${++seq}`, name: label, tray: slot, dueAt: now + off, seq };
        trays.push(row);
        added.push(row);
      }
      if (added.length > 0) {
        alarmAt = earliestDue(trays);
        lifted = [];
        last = { kind: "refill", added, alarmAt, index };
      }
    }
  }

  return {
    now,
    alarmAt,
    trays: trays.map((t) => ({ ...t })),
    lifted: lifted.map((l) => ({ ...l })),
    totalLifted,
    hasEarlier: trays.length === 4,
    last,
  };
}

export const THREE_TRAYS_RULE = `// persist work first, then arm the one alarm to MIN(due_at):
sql.exec("INSERT INTO timers (tray, due_at) VALUES (?, ?)", tray, dueAt);
const { next } = sql.exec("SELECT MIN(due_at) AS next FROM timers").one();
if (next !== null && (currentAlarm === null || next < currentAlarm)) {
  await storage.setAlarm(next); // earlier print moves the single hand
}
// in alarm(): drain every overdue row in order, keep the rest
const due = sql.exec("SELECT * FROM timers WHERE due_at <= ? ORDER BY due_at", now);`;

// --- 2. timers/one-arm ---

// Twelve small bells with twelve distinct pitches (bright C5..B5 chromatic/diatonic bell scale in Hz)
export const BELL_FREQS = Object.freeze([
  523.25, 554.37, 587.33, 622.25, 659.25, 698.46,
  739.99, 783.99, 830.61, 880.0, 932.33, 987.77,
]);

export const seedOneArm = () => [];

export function deriveOneArm(events) {
  const seen = new Set();
  let now = 0;
  let seq = 0;
  let jammed = false;
  // Seed 3 bells already set on the 12-bell rack
  let scheduled = [
    { bell: 2, dueAt: 4, seq: ++seq },
    { bell: 6, dueAt: 8, seq: ++seq },
    { bell: 10, dueAt: 12, seq: ++seq },
  ];
  let alarmAt = earliestDue(scheduled);
  let lastStruck = []; // [{ bell, dueAt }]
  let armBell = 2; // where the striking arm currently points (0..11)
  let nextPick = 0;
  let last = null;

  function pickFreeBell() {
    const used = new Set(scheduled.map((s) => s.bell));
    for (let k = 0; k < 12; k++) {
      const idx = (nextPick + k) % 12;
      if (!used.has(idx)) {
        nextPick = (idx + 3) % 12;
        return idx;
      }
    }
    return null;
  }

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "set-bell") {
      const count = Math.max(1, Math.min(3, ev.count ?? 1));
      const added = [];
      for (let i = 0; i < count; i++) {
        const bell = typeof ev.bell === "number" && !scheduled.some((s) => s.bell === ev.bell)
          ? ev.bell
          : pickFreeBell();
        if (bell === null) break;
        const prev = alarmAt;
        // Alternate placing an earlier bell (when possible) and spaced future bells
        const dueAt = typeof ev.dueAt === "number"
          ? ev.dueAt
          : (count === 1 && prev !== null && prev > now + 2)
            ? now + 2
            : now + 3 + (i + 1) * 3;
        const row = { bell, dueAt, seq: ++seq };
        scheduled.push(row);
        added.push(row);
      }
      if (added.length > 0) {
        const prevAlarm = alarmAt;
        alarmAt = earliestDue(scheduled);
        lastStruck = [];
        last = {
          kind: "set",
          added,
          movedEarlier: prevAlarm !== null && alarmAt < prevAlarm,
          alarmAt,
          index,
        };
      }
    } else if (ev.type === "tick") {
      if (scheduled.length === 0) continue;
      if (jammed) {
        // Time passes while the arm is jammed: overdue bells pile up unstruck.
        // Far enough that at least two bells are missed, if two are set.
        const later = scheduled.map((s) => s.dueAt).filter((at) => at > now).sort((a, b) => a - b);
        now = Math.max(now + 5, later[1] ?? 0);
        const overdue = scheduled.filter((s) => s.dueAt <= now).sort((a, b) => (a.dueAt - b.dueAt) || (a.seq - b.seq));
        lastStruck = [];
        last = { kind: "jammed-tick", now, overdueCount: overdue.length, index };
      } else {
        now = Math.max(now + 1, alarmAt ?? now + 1);
        const { due, rest, nextAlarm } = drainDue(scheduled, now);
        scheduled = rest;
        alarmAt = nextAlarm;
        lastStruck = due.map((d) => ({ bell: d.bell, dueAt: d.dueAt }));
        if (due.length > 0) armBell = due.at(-1).bell;
        last = { kind: "strike", struck: lastStruck, remaining: scheduled.length, index };
      }
    } else if (ev.type === "jam") {
      if (!jammed) {
        jammed = true;
        lastStruck = [];
        last = { kind: "jam", now, index };
      } else {
        jammed = false;
        const { due, rest, nextAlarm } = drainDue(scheduled, now);
        scheduled = rest;
        alarmAt = nextAlarm;
        lastStruck = due.map((d) => ({ bell: d.bell, dueAt: d.dueAt }));
        if (due.length > 0) armBell = due.at(-1).bell;
        last = {
          kind: "release",
          struck: lastStruck,
          flurry: due.length > 1,
          remaining: scheduled.length,
          index,
        };
      }
    }
  }

  const overdue = scheduled
    .filter((s) => s.dueAt <= now)
    .sort((a, b) => (a.dueAt - b.dueAt) || (a.seq - b.seq));

  return {
    now,
    jammed,
    alarmAt,
    scheduled: scheduled.map((s) => ({ ...s })),
    overdue: overdue.map((s) => ({ ...s })),
    lastStruck: lastStruck.map((s) => ({ ...s })),
    armBell,
    last,
  };
}

export const ONE_ARM_RULE = `// one alarm serves all twelve bells; a late wake strikes every due bell in order
async alarm() {
  const due = sql.exec("SELECT bell, due_at FROM bells WHERE due_at <= ? ORDER BY due_at", now);
  for (const row of due) strike(row.bell); // one wake, a flurry if overdue
  sql.exec("DELETE FROM bells WHERE due_at <= ?", now);
  const { next } = sql.exec("SELECT MIN(due_at) AS next FROM bells").one();
  if (next !== null) await storage.setAlarm(next);
}`;

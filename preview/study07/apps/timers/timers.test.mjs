import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import {
  deriveThreeTrays,
  deriveOneArm,
  earliestDue,
  drainDue,
  THREE_TRAYS_RULE,
  ONE_ARM_RULE,
} from "./model.js";
import threeTrays from "./three-trays.js";
import oneArm from "./one-arm.js";

const { window } = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true });
globalThis.window = window;
globalThis.document = window.document;

function makeClock() {
  let now = 0, id = 0;
  const pending = new Map();
  return {
    now: () => now,
    raf: (fn) => (pending.set(++id, fn), id),
    cancelRaf: (i) => pending.delete(i),
    pending: () => pending.size,
    step(ms) { now += ms; const run = [...pending.values()]; pending.clear(); run.forEach((fn) => fn(now)); },
  };
}

function dice(seed) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

function auditSvgLabels(svg) {
  const texts = [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => {
    const attrs = m[1];
    const x = Number(attrs.match(/x="([\d.-]+)"/)?.[1] ?? 0);
    const y = Number(attrs.match(/y="([\d.-]+)"/)?.[1] ?? 0);
    const size = Number(attrs.match(/font-size="([\d.]+)"/)?.[1] ?? 14);
    const anchor = attrs.match(/text-anchor="(\w+)"/)?.[1] ?? "start";
    const text = m[2];
    const w = text.length * size * 0.56;
    const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    return { text, size, x0, x1: x0 + w, y0: y - size * 0.85, y1: y + size * 0.25 };
  });
  assert.ok(texts.length <= 6, `at most 6 labels, got ${texts.length}: ${texts.map((t) => t.text).join(" | ")}`);
  for (const t of texts) {
    assert.ok(t.size >= 13, `label "${t.text}" font-size ${t.size} < 13`);
    assert.ok(t.x0 >= 2 && t.x1 <= 558, `label "${t.text}" out of x bounds [${t.x0}, ${t.x1}]`);
    assert.ok(t.y0 >= 2 && t.y1 <= 398, `label "${t.text}" out of y bounds [${t.y0}, ${t.y1}]`);
  }
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      assert.equal(!(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0), false, `overlap: "${a.text}" / "${b.text}"`);
    }
  }
}

test("three-trays: fourth print finishing first moves single alarm earlier; late wake drains overdue in order", () => {
  const initial = deriveThreeTrays([]);
  assert.equal(initial.trays.length, 3);
  assert.equal(initial.alarmAt, 40);

  const events = [{ id: "1", type: "add-quick" }];
  const withQuick = deriveThreeTrays(events);
  assert.equal(withQuick.trays.length, 4);
  assert.equal(withQuick.alarmAt, 20);
  assert.equal(withQuick.last.jumped, true);

  events.push({ id: "2", type: "wake", lateBy: 45 });
  const afterLate = deriveThreeTrays(events);
  assert.deepEqual(afterLate.lifted.map((p) => p.dueAt), [20, 40, 65]);
  assert.equal(afterLate.trays.length, 1);
  assert.equal(afterLate.trays[0].dueAt, 95);
  assert.equal(afterLate.alarmAt, 95);
});

test("three-trays: executing the rule logic matches deriveThreeTrays", () => {
  assert.match(THREE_TRAYS_RULE, /SELECT MIN\(due_at\)/);
  let rows = [
    { tray: 0, dueAt: 40, seq: 1 },
    { tray: 1, dueAt: 65, seq: 2 },
    { tray: 2, dueAt: 95, seq: 3 },
  ];
  let currentAlarm = earliestDue(rows);
  rows.push({ tray: 3, dueAt: 20, seq: 4 });
  const next = earliestDue(rows);
  if (next !== null && (currentAlarm === null || next < currentAlarm)) currentAlarm = next;
  assert.equal(currentAlarm, 20);

  const { due, rest, nextAlarm } = drainDue(rows, 65);
  const sim = deriveThreeTrays([
    { id: "a", type: "add-quick" },
    { id: "b", type: "wake", lateBy: 45 },
  ]);
  assert.deepEqual(due.map((r) => r.dueAt), sim.lifted.map((r) => r.dueAt));
  assert.equal(nextAlarm, sim.alarmAt);
  assert.equal(rest.length, sim.trays.length);
});

test("one-arm: jamming arm accumulates overdue bells; releasing strikes them as an ordered flurry", () => {
  const events = [
    { id: "1", type: "jam" },
    { id: "2", type: "tick" },
    { id: "3", type: "tick" },
  ];
  const jammed = deriveOneArm(events);
  assert.equal(jammed.jammed, true);
  assert.deepEqual(jammed.overdue.map((b) => b.bell), [2, 6]);

  events.push({ id: "4", type: "jam" });
  const released = deriveOneArm(events);
  assert.equal(released.jammed, false);
  assert.equal(released.last.flurry, true);
  assert.deepEqual(released.lastStruck.map((b) => b.bell), [2, 6]);
  assert.equal(released.alarmAt, 12);
  assert.match(ONE_ARM_RULE, /ORDER BY due_at/);
});

test("one-arm: Web Audio starts only after press, schedules flurry on audio clock, respects mute and destroy", () => {
  const started = [];
  let closed = false;
  const prevAudio = window.AudioContext;
  window.AudioContext = class FakeAudio {
    constructor() { this.currentTime = 1.0; this.state = "running"; this.destination = {}; }
    createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect(x) { return x; }, disconnect() {} }; }
    createOscillator() {
      const osc = {
        type: "sine",
        frequency: { setValueAtTime(hz) { osc.hz = hz; } },
        connect(x) { return x; },
        disconnect() {},
        start(t) { started.push({ hz: osc.hz, t }); },
        stop() {},
      };
      return osc;
    }
    close() { closed = true; return Promise.resolve(); }
  };
  try {
    const stage = document.createElement("div");
    const inst = oneArm.mount(stage, { reducedMotion: true, clock: makeClock() });
    // Opening & jumping must make no sound
    inst.show([], null, { muted: false });
    assert.equal(started.length, 0);

    // Jam, tick twice, release -> flurry of 2 bells = 4 oscillators (fundamental + overtone each)
    const evs = [
      { id: "1", type: "jam" },
      { id: "2", type: "tick" },
      { id: "3", type: "tick" },
      { id: "4", type: "jam" },
    ];
    inst.show(evs, [evs[3]], { muted: false });
    assert.equal(started.length, 4);
    assert.ok(started[2].t > started[0].t, "flurry notes scheduled sequentially on audio clock");

    // Muted produces no new oscillators
    const countBefore = started.length;
    inst.show(evs, [evs[3]], { muted: true });
    assert.equal(started.length, countBefore);

    inst.destroy();
    assert.equal(closed, true);
  } finally {
    window.AudioContext = prevAudio;
  }
});

test("timers: duplicate event id changes nothing and ui.lastDuplicateId reports it", () => {
  const e1 = [{ id: "dup", type: "add-quick" }];
  assert.deepEqual(deriveThreeTrays([...e1, { id: "dup", type: "add-quick" }]), deriveThreeTrays(e1));
  assert.match(threeTrays.report(e1, { lastDuplicateId: "dup" }), /dup/);
  const e2 = [{ id: "dup", type: "tick" }];
  assert.deepEqual(deriveOneArm([...e2, { id: "dup", type: "tick" }]), deriveOneArm(e2));
  assert.match(oneArm.report(e2, { lastDuplicateId: "dup" }), /dup/);
});

for (const app of [threeTrays, oneArm]) {
  test(`${app.slug}: 100 random walks of 80 presses keep enabled control, unique labels, valid SVG`, () => {
    for (let w = 0; w < 100; w++) {
      const store = createEventStore();
      const roll = dice(2000 + w * 19);
      let ui = { ...(app.defaultUi ?? {}) };
      for (let step = 0; step < 80; step++) {
        const events = store.get(app.list, app.seed);
        const controls = app.controls(events, ui);
        const enabled = controls.filter((c) => !c.disabled);
        assert.ok(enabled.length > 0, `walk ${w} step ${step}: must have enabled control`);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length);
        if (step % 20 === 0) {
          const stage = document.createElement("div");
          const inst = app.mount(stage, { reducedMotion: true, clock: makeClock() });
          inst.show(events, null, ui);
          auditSvgLabels(stage.innerHTML);
          inst.destroy();
          assert.equal(stage.innerHTML, "");
        }
        const opts = app.options?.(ui) ?? [];
        if (opts.length && roll() < 0.15) {
          ui = { ...ui, ...opts[Math.floor(roll() * opts.length)].patch };
          continue;
        }
        const c = enabled[Math.floor(roll() * enabled.length)];
        store.append(app.list, c.event(), app.seed);
      }
    }
  });
}

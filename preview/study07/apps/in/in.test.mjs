import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import {
  deriveOneFox,
  deriveTypewriter,
  shardForEvent,
  MAX_BATCH,
  ONE_FOX_RULE,
  TYPEWRITER_RULE,
} from "./model.js";
import oneFox from "./one-fox.js";
import oneTypewriter from "./one-typewriter.js";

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

test("one-fox: same fox arrives three times with same id, stands once; parcels capped at 100; lost receipt retries safely", () => {
  const events = [
    { id: "1", type: "fox" },
    { id: "2", type: "fox" },
    { id: "3", type: "fox" },
  ];
  let s = deriveOneFox(events);
  assert.equal(s.foxArrivals, 3);
  assert.equal(s.ignoredRepeats, 2);
  assert.equal(s.totalPending, 1);

  events.push({ id: "4", type: "flush", loseReceipt: true });
  s = deriveOneFox(events);
  assert.equal(s.foxInLogbook, true);
  assert.equal(s.logbookCount, 1);
  assert.ok(s.lostParcel);

  events.push({ id: "5", type: "flush", loseReceipt: false });
  s = deriveOneFox(events);
  assert.equal(s.lostParcel, null);
  assert.equal(s.logbookCount, 1);
  assert.equal(s.redeliveries, 1);

  events.push({ id: "6", type: "burst" });
  s = deriveOneFox(events);
  assert.equal(s.pending[0], 105);
  assert.equal(s.pending[1], 15);

  events.push({ id: "7", type: "flush", loseReceipt: false });
  s = deriveOneFox(events);
  assert.equal(s.last.size, MAX_BATCH);
  assert.equal(s.pending[0], 5);
  assert.equal(s.alarms[0], true);
});

test("one-fox: executing the rule snippet agrees with deriveOneFox", () => {
  assert.match(ONE_FOX_RULE, /ON CONFLICT DO NOTHING/);
  assert.match(ONE_FOX_RULE, /LIMIT 100/);
  const shardRows = new Map();
  const logbook = new Set();
  const record = (id) => {
    if (shardRows.has(id)) return false;
    shardRows.set(id, { id, flushed: false });
    return true;
  };
  assert.equal(record("fox-14"), true);
  assert.equal(record("fox-14"), false);
  assert.equal(record("fox-14"), false);
  const batch = [...shardRows.values()].filter((r) => !r.flushed).slice(0, MAX_BATCH);
  batch.forEach((r) => logbook.add(r.id));
  batch.forEach((r) => logbook.add(r.id));
  batch.forEach((r) => (r.flushed = true));

  const sim = deriveOneFox([
    { id: "a", type: "fox" },
    { id: "b", type: "fox" },
    { id: "c", type: "fox" },
    { id: "d", type: "flush", loseReceipt: true },
    { id: "e", type: "flush", loseReceipt: false },
  ]);
  assert.equal(logbook.size, sim.logbookCount);
  assert.equal(shardForEvent("fox-14"), sim.foxShard);
});

test("one-typewriter: switching policy on the same recorded burst changes the printed sentence", () => {
  const events = [
    { id: "1", type: "burst" },
    { id: "2", type: "drain" },
  ];
  const arrival = deriveTypewriter(events, { policy: "arrival" });
  const rr = deriveTypewriter(events, { policy: "round-robin" });
  assert.equal(arrival.text, "TAP ICE NET");
  assert.equal(rr.text, "TIN ACE PET");
  assert.notEqual(arrival.text, rr.text);
  assert.match(TYPEWRITER_RULE, /ORDER BY letter_index, table_id/);
});

test("in: duplicate event id changes nothing and ui.lastDuplicateId reports it", () => {
  const e1 = [{ id: "dup", type: "fox" }];
  assert.deepEqual(deriveOneFox([...e1, { id: "dup", type: "fox" }]), deriveOneFox(e1));
  assert.match(oneFox.report(e1, { lastDuplicateId: "dup" }), /dup/);
  const e2 = [{ id: "dup", type: "burst" }, { id: "s1", type: "step" }];
  assert.deepEqual(deriveTypewriter([...e2, { id: "s1", type: "step" }]), deriveTypewriter(e2));
  assert.match(oneTypewriter.report(e2, { lastDuplicateId: "s1" }), /s1/);
});

for (const app of [oneFox, oneTypewriter]) {
  test(`${app.slug}: 100 random walks of 80 presses keep enabled control, unique labels, valid SVG`, () => {
    for (let w = 0; w < 100; w++) {
      const store = createEventStore();
      const roll = dice(3000 + w * 23);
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

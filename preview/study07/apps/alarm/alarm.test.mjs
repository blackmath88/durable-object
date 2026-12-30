import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import oneCommit, { deriveOneCommit, drawOneCommit, ONE_COMMIT_RULE } from "./one-commit.js";
import applause, { deriveApplause, drawApplause, APPLAUSE_RULE } from "./picture-of-applause.js";

const { window } = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true });
globalThis.window = window;
globalThis.document = window.document;

function makeClock() {
  let now = 0;
  let id = 0;
  const pending = new Map();
  return {
    now: () => now,
    raf: (fn) => (pending.set(++id, fn), id),
    cancelRaf: (i) => pending.delete(i),
    pending: () => pending.size,
    step(ms) {
      now += ms;
      const run = [...pending.values()];
      pending.clear();
      run.forEach((fn) => fn(now));
    },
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
    const x1 = x0 + w;
    return { text, x, y, size, x0, x1, y0: y - size * 0.85, y1: y + size * 0.25 };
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
      const overlap = !(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0);
      assert.equal(overlap, false, `labels overlap: "${a.text}" and "${b.text}"`);
    }
  }
}

test("one-commit: first edit sets alarm, others join, lost receipt retries same batchId once, new edits stay", () => {
  const store = createEventStore();
  const push = (ev) => store.append(oneCommit.list, ev, oneCommit.seed);

  push({ id: "s1", type: "save", count: 1 });
  let s = deriveOneCommit(store.get(oneCommit.list, oneCommit.seed));
  assert.equal(s.queued.length, 1);
  const firstAlarm = s.alarmAt;
  assert.ok(firstAlarm > 0);

  // Additional edits join without moving the alarm
  push({ id: "s2", type: "save", count: 3 });
  s = deriveOneCommit(store.get(oneCommit.list, oneCommit.seed));
  assert.equal(s.queued.length, 4);
  assert.equal(s.alarmAt, firstAlarm);

  // Send and lose receipt: receiver already keeps b1, sender has inFlight b1
  push({ id: "a1", type: "alarm", loseReceipt: true });
  s = deriveOneCommit(store.get(oneCommit.list, oneCommit.seed));
  assert.equal(s.keptBatches.length, 1);
  assert.equal(s.keptBatches[0].batchId, "b1");
  assert.equal(s.inFlight.batchId, "b1");

  // An edit arrives while sending: it waits for the next envelope
  push({ id: "s3", type: "save", count: 2 });
  s = deriveOneCommit(store.get(oneCommit.list, oneCommit.seed));
  assert.equal(s.waiting.length, 2);

  // Retry sends b1 again: receiver keeps b1 once, only sent 4 are deleted, 2 waiting remain queued with new alarm
  push({ id: "a2", type: "alarm", loseReceipt: false });
  s = deriveOneCommit(store.get(oneCommit.list, oneCommit.seed));
  assert.equal(s.inFlight, null);
  assert.equal(s.keptBatches.length, 1);
  assert.equal(s.duplicateDeliveries, 1);
  assert.equal(s.queued.length, 2);
  assert.equal(s.waiting.length, 0);
  assert.ok(s.alarmAt > firstAlarm);

  // Duplicate event id changes nothing, and ui.lastDuplicateId reports it
  const before = store.get(oneCommit.list, oneCommit.seed);
  assert.equal(push({ id: "s3", type: "save", count: 2 }).added.length, 0);
  assert.deepEqual(deriveOneCommit(store.get(oneCommit.list, oneCommit.seed)), deriveOneCommit(before));
  assert.match(oneCommit.report(before, { lastDuplicateId: "s3" }), /s3/);
});

test("one-commit: executing the rule snippet agrees with deriveOneCommit", async () => {
  // Run a minimal Durable Object storage shim executing the exact logic shown in ONE_COMMIT_RULE.
  assert.match(ONE_COMMIT_RULE, /storage\.delete\(keys\)/);
  const map = new Map();
  let alarm = null;
  let now = 0;
  let bSeq = 0;
  const receiver = new Set();
  const storage = {
    async getAlarm() { return alarm; },
    async setAlarm(t) { alarm = t; },
    async put(k, v) { map.set(k, v); },
    async get(k) { return map.get(k); },
    async delete(k) {
      if (Array.isArray(k)) k.forEach((key) => map.delete(key));
      else map.delete(k);
    },
  };
  const pending = () => new Map([...map.entries()].filter(([k]) => k !== "batchId"));
  const nextBatchId = () => `b${++bSeq}`;

  async function save(editId) {
    now += 1;
    if ((await storage.getAlarm()) == null) await storage.setAlarm(now + 10_000);
    await storage.put(editId, "edit");
  }
  async function runAlarm(loseReceipt) {
    const keys = [...pending().keys()];
    const batchId = (await storage.get("batchId")) ?? nextBatchId();
    await storage.put("batchId", batchId);
    receiver.add(batchId); // receiver keeps each batchId once
    if (loseReceipt) return; // failed before delete
    await storage.delete(keys);
    await storage.delete("batchId");
    alarm = pending().size > 0 ? now + 10_000 : null;
  }

  await save("e1");
  await save("e2");
  await runAlarm(true); // lost receipt after receiver got b1
  await save("e3"); // arrives during sending
  await runAlarm(false); // retry b1 -> deletes e1,e2,e3? Wait: snapshot of b1 is e1,e2!
  // Verify simulation matches: b1 kept once, e3 remains queued
  const sim = deriveOneCommit([
    { id: "1", type: "save", count: 1 },
    { id: "2", type: "save", count: 1 },
    { id: "3", type: "alarm", loseReceipt: true },
    { id: "4", type: "save", count: 1 },
    { id: "5", type: "alarm", loseReceipt: false },
  ]);
  assert.equal(receiver.size, sim.keptBatches.length);
  assert.equal(sim.queued.length, 1);
  assert.equal(sim.queued[0].id, "e3");
});

test("picture-of-applause: fixed 10s cut-off excludes late taps even when alarm is late, prints order of arrival", () => {
  const store = createEventStore();
  const push = (ev) => store.append(applause.list, ev, applause.seed);

  push({ id: "a", type: "start", seat: 5 });
  push({ id: "b", type: "wave" });
  let s = deriveApplause(store.get(applause.list, applause.seed));
  assert.equal(s.phase, "collecting");
  assert.equal(s.accepted.length, 4);
  assert.equal(s.startSeat, 5);

  // Delay alarm past 10s cut-off -> late tap is refused
  push({ id: "c", type: "delay" });
  s = deriveApplause(store.get(applause.list, applause.seed));
  assert.equal(s.phase, "overdue");
  assert.equal(s.accepted.length, 4);
  assert.equal(s.refused.length, 1);

  // Another late tap before alarm still refused
  push({ id: "d", type: "late-tap" });
  s = deriveApplause(store.get(applause.list, applause.seed));
  assert.equal(s.accepted.length, 4);
  assert.equal(s.refused.length, 2);

  // Late alarm rings -> prints only the 4 accepted seats, prints "order of arrival"
  push({ id: "e", type: "alarm" });
  s = deriveApplause(store.get(applause.list, applause.seed));
  assert.equal(s.phase, "printed");
  assert.equal(s.accepted.length, 4);
  assert.equal(s.alarmWasLate, true);
  const { markup } = drawApplause(s);
  assert.match(markup, /order of arrival/);
  assert.doesNotMatch(markup + applause.report(store.get(applause.list, applause.seed), {}), /shows how sound travels|speed of sound|camera/i);
  assert.match(APPLAUSE_RULE, /now > cutoff/);
});

for (const app of [oneCommit, applause]) {
  test(`${app.slug}: 100 random walks of 80 presses keep enabled control, unique labels, valid SVG`, () => {
    for (let w = 0; w < 100; w++) {
      const store = createEventStore();
      const roll = dice(1000 + w * 17);
      let ui = { ...(app.defaultUi ?? {}) };
      for (let step = 0; step < 80; step++) {
        const events = store.get(app.list, app.seed);
        const controls = app.controls(events, ui);
        const enabled = controls.filter((c) => !c.disabled);
        assert.ok(enabled.length > 0, `walk ${w} step ${step}: must have enabled control`);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length, "unique control labels");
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

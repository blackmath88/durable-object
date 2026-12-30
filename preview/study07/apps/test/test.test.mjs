import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import twoYears, { deriveTwoYears, twoYearsView } from "./two-years.js";
import cutThePower, { cutThePowerView, deriveCutThePower, rule as cutRule, runTableSequence } from "./cut-the-power.js";

const { window } = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true });
globalThis.window = window;
globalThis.document = window.document;

function makeClock() {
  let now = 0, id = 0;
  const f = new Map();
  return {
    now: () => now,
    raf: (g) => (f.set(++id, g), id),
    cancelRaf: (i) => f.delete(i),
    pending: () => f.size,
    step(ms) { now += ms; const all = [...f.values()]; f.clear(); all.forEach((g) => g(now)); },
  };
}

const dice = (seed) => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

test("two-years: unsaved lamp vanishes on aging, survives after repair and restart, manual alarm does not move date", () => {
  const store = createEventStore();
  const list = twoYears.list;
  store.append(list, { type: "age" });
  let s = twoYearsView(store.get(list));
  assert.equal(s.day, 181);
  assert.equal(s.lampIntact, false);
  assert.match(s.report, /Rehearsal, not field data/);

  // Manual alarm does not advance the test clock
  store.append(list, { type: "alarm" });
  s = twoYearsView(store.get(list));
  assert.equal(s.day, 181);
  assert.equal(s.closings, 2);

  // Repair by saving to storage, restart at Day 1, and age 4 times (2 years)
  store.append(list, { type: "repair" });
  store.append(list, { type: "restart" });
  for (let i = 0; i < 4; i++) store.append(list, { type: "age" });
  s = twoYearsView(store.get(list));
  assert.equal(s.day, 721);
  assert.equal(s.lampSaved, true);
  assert.equal(s.lampIntact, true);
});

test("cut-the-power: every cut position exposes the exact volatile items and matches rule code", async () => {
  const fn = new Function(`${cutRule()}\nreturn replayWithCut;`)();
  for (let cut = 1; cut <= 5; cut++) {
    const fromRule = await fn(cut);
    const fromSim = runTableSequence(cut);
    assert.deepEqual(fromRule, fromSim.present, `cut after step ${cut}`);
  }
  assert.deepEqual(runTableSequence(1).missing, []);
  assert.deepEqual(runTableSequence(2).missing, ["plate"]);
  assert.deepEqual(runTableSequence(3).missing, ["plate", "glass"]);
  assert.deepEqual(runTableSequence(4).missing, ["glass"]);
  assert.deepEqual(runTableSequence(5).missing, ["glass", "candle"]);
});

for (const app of [twoYears, cutThePower]) {
  test(`${app.slug}: 100 random walks of 80 presses stay valid, idempotent, and clean on destroy`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const store = createEventStore();
      const roll = dice(seed * 101 + 7);
      for (let step = 0; step < 80; step++) {
        const events = store.get(app.list, app.seed);
        const controls = app.controls(events, {});
        const enabled = controls.filter((c) => !c.disabled);
        assert.ok(enabled.length > 0);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length);
        const rep = app.report(events, {});
        assert.ok(rep.length > 10 && rep.length < 260);
        store.append(app.list, enabled[Math.floor(roll() * enabled.length)].event(), app.seed);
      }
    }
    const store = createEventStore();
    const first = { ...(app.controls(store.get(app.list, app.seed), {})[0].event()), id: "dup-test" };
    assert.equal(store.append(app.list, first, app.seed).added.length, 1);
    assert.equal(store.append(app.list, first, app.seed).added.length, 0);
    assert.match(app.report(store.get(app.list, app.seed), { lastDuplicateId: "dup-test" }), /dup-test/);
    const stage = document.createElement("div");
    const clock = makeClock();
    const inst = app.mount(stage, { clock });
    inst.show(store.get(app.list, app.seed), [first], {});
    inst.destroy();
    assert.equal(clock.pending(), 0);
    assert.equal(stage.innerHTML, "");
  });
}

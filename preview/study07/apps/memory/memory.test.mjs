import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import standby, { deriveStandby, drawStandby, rule as standbyRule, standbyView } from "./standby.js";
import carbonPaper, { STROKES, carbonPaperView, deriveCarbonPaper, drawCarbonPaper, rule as carbonRule } from "./carbon-paper.js";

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

test("standby: cue refused while anyone is missing, eviction wipes memory, all 4 required again", () => {
  const store = createEventStore();
  const list = standby.list;
  store.append(list, { type: "standby", pos: "fly" });
  store.append(list, { type: "standby", pos: "spot" });
  store.append(list, { type: "cue" });
  let s = standbyView(store.get(list));
  assert.equal(s.last.kind, "refuse");
  assert.equal(s.cuesCalled, 0);
  assert.match(s.report, /refused/i);

  // Evict: memory is wiped, everyone must answer again, and report never says memory switched a lamp off
  store.append(list, { type: "evict" });
  s = standbyView(store.get(list));
  assert.equal(s.ready.length, 0);
  assert.equal(s.awake, false);
  // The desk has forgotten, but a station only darkens its own lamp when the reply is missing.
  assert.deepEqual(s.lamps, ["fly", "spot"]);
  assert.match(s.report, /still glow/);
  assert.equal(standbyView([...store.get(list), { type: "cue" }]).last.kind, "refuse");
  assert.deepEqual(standbyView([...store.get(list), { type: "no-reply" }]).lamps, []);
  assert.doesNotMatch(s.report, /switches? .*lamp off/i);

  // All 4 answer -> cue succeeds and clears readiness for next cue
  for (const pos of ["fly", "spot", "curtain", "sound"]) {
    store.append(list, { type: "standby", pos });
  }
  store.append(list, { type: "cue" });
  s = standbyView(store.get(list));
  assert.equal(s.last.kind, "cue");
  assert.equal(s.cuesCalled, 1);
  assert.equal(s.ready.length, 0);
});

test("standby: rule code matches deriveStandby simulation", () => {
  // Run the actual lines from standby.rule() inside a class body
  const Ctor = new Function(`return class StandbyDO {\n${standbyRule()}\n}`)();
  const obj = new Ctor();
  const store = createEventStore();
  const seq = [
    { type: "standby", pos: "fly" },
    { type: "cue" },
    { type: "standby", pos: "spot" },
    { type: "standby", pos: "curtain" },
    { type: "standby", pos: "sound" },
    { type: "cue" },
  ];
  for (const ev of seq) {
    store.append(standby.list, ev);
    const sim = deriveStandby(store.get(standby.list));
    if (ev.type === "standby") {
      const r = obj.standBy(ev.pos);
      assert.equal(r.ready, sim.ready.length);
    } else if (ev.type === "cue") {
      const r = obj.callCue();
      assert.equal(r.ok, sim.last.kind === "cue");
      assert.equal(obj.ready.size, sim.ready.length);
    }
  }
});

test("carbon-paper: memory strokes vanish on eviction while storage strokes survive", () => {
  const store = createEventStore();
  const list = carbonPaper.list;
  store.append(list, { type: "draw", slot: "coast", pen: "storage" });
  store.append(list, { type: "draw", slot: "tower", pen: "memory" });
  store.append(list, { type: "draw", slot: "hull", pen: "storage" });
  store.append(list, { type: "draw", slot: "sails", pen: "memory" });

  const before = carbonPaperView(store.get(list));
  assert.equal(before.mem.length, 4);
  assert.equal(before.stored.length, 2);

  store.append(list, { type: "evict" });
  const after = carbonPaperView(store.get(list));
  assert.deepEqual(after.mem, ["coast", "hull"]);
  assert.deepEqual(after.stored, ["coast", "hull"]);
  assert.match(after.report, /2 memory-only strokes vanished/);
});

test("carbon-paper: rule code matches deriveCarbonPaper simulation", async () => {
  const storageMap = new Map();
  const Ctor = new Function(`return class CarbonDO {
    constructor(ctx) { this.ctx = ctx; }
    ${carbonRule()}
  }`)();
  const ctx = {
    storage: {
      get: async (k) => storageMap.get(k),
      put: async (k, v) => { storageMap.set(k, v); },
    },
  };
  let obj = new Ctor(ctx);
  const store = createEventStore();
  await obj.draw("coast", true);
  store.append(carbonPaper.list, { type: "draw", slot: "coast", pen: "storage" });
  await obj.draw("tower", false);
  store.append(carbonPaper.list, { type: "draw", slot: "tower", pen: "memory" });
  assert.deepEqual(obj.memStrokes, deriveCarbonPaper(store.get(carbonPaper.list)).mem);
  // Evict: new instance with same storage
  obj = new Ctor(ctx);
  await obj.reopen();
  store.append(carbonPaper.list, { type: "evict" });
  assert.deepEqual(obj.memStrokes, deriveCarbonPaper(store.get(carbonPaper.list)).mem);
});

for (const app of [standby, carbonPaper]) {
  test(`${app.slug}: 100 random walks of 80 presses stay valid, idempotent, and clean on destroy`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const store = createEventStore();
      const roll = dice(seed * 97 + 13);
      for (let step = 0; step < 80; step++) {
        const events = store.get(app.list, app.seed);
        const controls = app.controls(events, {});
        const enabled = controls.filter((c) => !c.disabled);
        assert.ok(enabled.length > 0, `seed ${seed} step ${step}: at least one enabled control`);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length, "no repeated labels");
        const rep = app.report(events, {});
        assert.ok(rep.length > 10 && rep.length < 260);
        const c = enabled[Math.floor(roll() * enabled.length)];
        store.append(app.list, c.event(), app.seed);
      }
    }
    // Duplicate ID changes nothing and ui.lastDuplicateId is reported
    const store = createEventStore();
    const first = { ...(app.controls(store.get(app.list, app.seed), {})[0].event()), id: "dup-1" };
    assert.equal(store.append(app.list, first, app.seed).added.length, 1);
    assert.equal(store.append(app.list, first, app.seed).added.length, 0);
    assert.match(app.report(store.get(app.list, app.seed), { lastDuplicateId: "dup-1" }), /dup-1/);
    // Destroy leaves no pending frames or DOM
    const stage = document.createElement("div");
    const clock = makeClock();
    const inst = app.mount(stage, { clock });
    inst.show(store.get(app.list, app.seed), [first], {});
    inst.destroy();
    assert.equal(clock.pending(), 0);
    assert.equal(stage.innerHTML, "");
  });
}

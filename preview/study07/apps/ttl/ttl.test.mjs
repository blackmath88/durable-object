import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import dressingRoom, { deriveDressingRoom, dressingRoomView } from "./dressing-room.js";
import fadingChalk, { deriveFadingChalk, fadingChalkView, rule as chalkRule } from "./fading-chalk.js";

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

test("dressing-room: visit extends alarm, quiet hours delete data, next band opens same room name blank", () => {
  const store = createEventStore();
  const list = dressingRoom.list;
  store.append(list, { type: "visit" });
  let s = dressingRoomView(store.get(list));
  assert.equal(s.hour, 1);
  assert.equal(s.alarmAt, 3);
  assert.equal(s.hasData, true);

  store.append(list, { type: "quiet" });
  s = dressingRoomView(store.get(list));
  assert.equal(s.hasData, false);
  assert.equal(s.setup, null);

  store.append(list, { type: "next-band" });
  s = dressingRoomView(store.get(list));
  assert.equal(s.hasData, false);
  assert.match(s.report, /blank tablet/);
  assert.match(s.report, /room name still works/);
});

test("fading-chalk: expired hints hidden on read even with late alarm, read never renews, matches rule", () => {
  const readHints = new Function(`${chalkRule()}\nreturn readHints;`)();
  const store = createEventStore();
  const list = fadingChalk.list;
  // Day 1 -> Day 2: sloper & crimp (touched at 0) are now age 2 -> expired, alarm not rung yet!
  store.append(list, { type: "day" });
  let s = fadingChalkView(store.get(list));
  assert.equal(s.staleCount, 2);
  assert.deepEqual(
    s.holds.filter((h) => h.visible).map((h) => h.id),
    readHints(s.stored, s.day),
  );

  // Reading does not renew any hold's touchedAt
  const storedBefore = { ...s.stored };
  store.append(list, { type: "read" });
  s = fadingChalkView(store.get(list));
  assert.deepEqual(s.stored, storedBefore);
  assert.doesNotMatch(s.report, /\bgood\b/i);

  // Late alarm sweeps expired rows without changing what is visible
  const visibleBefore = s.holds.filter((h) => h.visible).map((h) => h.id);
  store.append(list, { type: "alarm" });
  s = fadingChalkView(store.get(list));
  assert.equal(s.staleCount, 0);
  assert.deepEqual(s.holds.filter((h) => h.visible).map((h) => h.id), visibleBefore);
});

for (const app of [dressingRoom, fadingChalk]) {
  test(`${app.slug}: 100 random walks of 80 presses stay valid, idempotent, and clean on destroy`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const store = createEventStore();
      const roll = dice(seed * 103 + 19);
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
    const first = { ...(app.controls(store.get(app.list, app.seed), {})[0].event()), id: "dup-ttl" };
    assert.equal(store.append(app.list, first, app.seed).added.length, 1);
    assert.equal(store.append(app.list, first, app.seed).added.length, 0);
    assert.match(app.report(store.get(app.list, app.seed), { lastDuplicateId: "dup-ttl" }), /dup-ttl/);
    const stage = document.createElement("div");
    const clock = makeClock();
    const inst = app.mount(stage, { clock });
    inst.show(store.get(app.list, app.seed), [first], {});
    inst.destroy();
    assert.equal(clock.pending(), 0);
    assert.equal(stage.innerHTML, "");
  });
}

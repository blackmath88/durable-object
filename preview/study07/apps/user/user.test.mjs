import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import toolLibrary, { deriveToolLibrary, toolLibraryView } from "./tool-library.js";
import duet, { deriveDuet, duetView, rule as duetRule } from "./duet-with-yesterday.js";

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

test("tool-library: crashed reminder leaves card and open loans untouched; card count follows later", () => {
  const store = createEventStore();
  const list = toolLibrary.list;
  store.append(list, { type: "borrow", tool: "saw" });
  let s = toolLibraryView(store.get(list));
  assert.equal(s.loans.length, 1);
  assert.equal(s.cardCount, 0);
  assert.equal(s.cardLagging, true);
  assert.match(s.report, /waits for its own update/);

  // Crash the reminder run: card and open loan remain untouched
  store.append(list, { type: "crash-reminder" });
  s = toolLibraryView(store.get(list));
  assert.equal(s.reminderState, "crashed");
  assert.equal(s.loans.length, 1);
  assert.equal(s.cardCount, 0);

  // Sync card count and close loan
  store.append(list, { type: "sync-card" });
  s = toolLibraryView(store.get(list));
  assert.equal(s.cardCount, 1);
  assert.equal(s.cardLagging, false);
  store.append(list, { type: "return" });
  s = toolLibraryView(store.get(list));
  assert.equal(s.loans.length, 0);
});

test("duet-with-yesterday: dial reaches both, yesterday does not listen, matches rule code, sound starts only on press", () => {
  const sendDial = new Function(`${duetRule()}\nreturn sendDial;`)();
  const store = createEventStore();
  const list = duet.list;
  let kept = 2, today = 2;
  for (const dir of ["up", "up", "down"]) {
    store.append(list, { type: "turn", dir });
    const expected = sendDial(kept, today, dir === "up" ? 1 : -1);
    kept = expected.kept;
    today = expected.today;
    const sim = deriveDuet(store.get(list));
    assert.equal(sim.kept, kept);
    assert.equal(sim.today, today);
  }

  // Mock Web Audio to verify audio starts only after a press, never on jump/mount, and stops on mute/destroy
  let started = 0, stopped = 0, closed = 0;
  window.AudioContext = class FakeAudio {
    currentTime = 1.0;
    state = "running";
    destination = {};
    createOscillator() {
      return {
        type: "sine",
        frequency: { setValueAtTime() {} },
        connect(g) { return g; },
        disconnect() {},
        start() { started += 1; },
        stop() { stopped += 1; },
        onended: null,
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect(d) { return d; },
        disconnect() {},
      };
    }
    close() { closed += 1; return Promise.resolve(); }
  };

  const stage = document.createElement("div");
  const inst = duet.mount(stage, { clock: makeClock() });
  inst.show(store.get(list), null, { muted: false });
  assert.equal(started, 0, "jump must not start sound");

  const ev = { type: "turn", dir: "up", id: "press-1" };
  const { added, events } = store.append(list, ev);
  inst.show(events, added, { muted: false });
  assert.equal(started, 2, "press plays both voices");

  // Mute silences immediately
  inst.show(events, null, { muted: true });
  assert.ok(stopped >= 2, "mute stops active voices");

  inst.destroy();
  assert.equal(closed, 1, "destroy closes AudioContext");
  delete window.AudioContext;
});

for (const app of [toolLibrary, duet]) {
  test(`${app.slug}: 100 random walks of 80 presses stay valid, idempotent, and clean on destroy`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const store = createEventStore();
      const roll = dice(seed * 107 + 23);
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
    const first = { ...(app.controls(store.get(app.list, app.seed), {})[0].event()), id: "dup-user" };
    assert.equal(store.append(app.list, first, app.seed).added.length, 1);
    assert.equal(store.append(app.list, first, app.seed).added.length, 0);
    assert.match(app.report(store.get(app.list, app.seed), { lastDuplicateId: "dup-user" }), /dup-user/);
    const stage = document.createElement("div");
    const clock = makeClock();
    const inst = app.mount(stage, { clock });
    inst.show(store.get(app.list, app.seed), [first], { muted: true });
    inst.destroy();
    assert.equal(clock.pending(), 0);
    assert.equal(stage.innerHTML, "");
  });
}

import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import { deriveBus, message, nextPerson, replacement, seedBus } from "./bus.js";
import { drawNightBus, drawPatch } from "./drawing.js";
import nightBus from "./night-bus.js";
import patchCables from "./patch-cables.js";

function session() {
  const store = createEventStore();
  const read = () => deriveBus(store.get("ws:bus", seedBus));
  const add = (e) => { store.append("ws:bus", e, seedBus); return read(); };
  return { store, read, add, send: (...args) => add(message(read(), ...args)) };
}

test("close clears a held key, replacement sees settings, stale permission changes only the report", () => {
  const { add, read, send } = session();
  send("turn", "filter");
  const old = message(read(), "hold", "keys");
  assert.equal(add(old).held, true);
  const dropped = send("close", "keys");
  assert.equal(dropped.last.released, true);
  assert.equal(dropped.held, false);
  assert.equal(dropped.loopRunning, true);
  assert.equal(dropped.saved.filter, 75);
  const joined = add({ type: "join", role: "keys", actor: replacement(dropped) });
  assert.equal(joined.held, false);
  assert.ok(joined.jobs.keys.permission > old.permission);
  assert.deepEqual(joined.saved, dropped.saved);
  const refused = add({ ...old, id: "late" });
  assert.equal(refused.last.kind, "refused");
  assert.equal(refused.retired, null, "a late message is late once");
  assert.deepEqual({ ...refused, last: joined.last, retired: joined.retired }, joined);
  assert.deepEqual(add({ id: "late", ...message(read(), "turn", "filter") }), refused);
});

test("before the close notice a buffered note still counts; a stale close cannot close a new line", () => {
  const { add, read, send } = session();
  send("dark", "keys");
  assert.equal(read().dark, "Kit");
  assert.equal(send("hold", "keys").held, true);
  const notice = read().pendingClose;
  assert.equal(add(notice).held, false);
  const before = add({ type: "join", role: "keys", actor: replacement(read()) });
  assert.deepEqual(add(notice), before);
});

test("pending close follows the connection, not a cable that has already moved", () => {
  const { add, read, send } = session();
  send("dark", "keys");
  const next = nextPerson(read(), "keys");
  add({ type: "plug", role: "keys", actor: next });
  send("hold", "keys");
  const after = add(read().pendingClose);
  assert.equal(after.jobs.keys.actor, next);
  assert.equal(after.held, true);
  assert.equal(after.live.Kit, undefined);
  assert.equal(after.dark, null);
});

test("dial handoff preserves settings, rejects the old grant, and silence is explicit", () => {
  const { add, read, send } = session();
  const turned = send("turn", "filter");
  const oldDial = message(turned, "turn", "filter");
  const dial = nextPerson(read(), "filter");
  assert.equal(add({ type: "plug", role: "filter", actor: dial }).saved.filter, 75);
  assert.equal(add(oldDial).last.kind, "refused");
  const keys = read().jobs.keys.actor;
  add({ type: "pull", role: "keys" });
  assert.equal(send("phrase", "keys", keys).last.kind, "unplugged");
  add({ type: "plug", role: "keys", actor: nextPerson(read(), "keys") });
  assert.equal(send("close", "speaker").silent, true);
  const pressed = send("hold", "keys");
  assert.equal(pressed.held, false);
  assert.equal(pressed.loopRunning, false);
  assert.equal(send("phrase", "keys").silent, true);
});

test("projection ignores even a forged duplicate in an input array and does not mutate input", () => {
  const ev = Object.freeze({ ...message(deriveBus([]), "hold", "keys"), id: "a" });
  const dup = Object.freeze({ ...ev, type: "release" });
  assert.deepEqual(deriveBus(Object.freeze([ev, dup])), deriveBus([ev]));
});

function fakeClock() {
  let t = 0, id = 0;
  const queue = new Map();
  return {
    now: () => t, raf: (f) => (queue.set(++id, f), id),
    cancelRaf: (id) => queue.delete(id), pending: () => queue.size,
    step(ms) {
      t += ms;
      const callbacks = [...queue.values()];
      queue.clear();
      for (const f of callbacks) f(t);
    },
  };
}

function speakerStub(win) {
  const log = { contexts: [], sources: [], filter: [] };
  const node = () => ({ connect(to) { return to; }, disconnect() { this.disconnected = true; } });
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  function source(kind) {
    const n = { ...node(), kind, starts: [], stops: [], frequency: param(),
      start(at) { this.starts.push(at); }, stop(at) { this.stops.push(at); } };
    log.sources.push(n);
    return n;
  }
  win.AudioContext = class {
    constructor() {
      this.sampleRate = 1000;
      this.currentTime = 31;
      this.state = "suspended";
      this.destination = node();
      log.contexts.push(this);
    }
    resume() { this.state = "running"; return Promise.resolve(); }
    close() { this.state = "closed"; return Promise.resolve(); }
    createBiquadFilter() {
      return { ...node(), Q: {}, frequency: { setTargetAtTime: (value, at) => log.filter.push([value, at]) } };
    }
    createGain() { return { ...node(), gain: param() }; }
    createBuffer(_channels, length) {
      const samples = new Float32Array(length);
      return { getChannelData: () => samples };
    }
    createBufferSource() { return source("loop"); }
    createOscillator() { return source("note"); }
  };
  return log;
}

function stageSession(app, calm = false) {
  const dom = new JSDOM("<main></main>");
  const stage = dom.window.document.querySelector("main");
  const clock = fakeClock(), audio = speakerStub(dom.window), store = createEventStore();
  let ui = { ...app.defaultUi };
  const events = () => store.get(app.list, app.seed);
  const read = () => deriveBus(events());
  const mount = app.mount(stage, { clock, reducedMotion: calm });
  const jump = () => mount.show(events(), null, ui);
  jump();
  return { dom, stage, clock, audio, store, events, read, mount, jump,
    press(event) {
      const { added } = store.append(app.list, event, app.seed);
      mount.show(events(), added.length ? added : null, ui);
    },
    mute(muted) { ui = { muted }; jump(); },
    reset() { store.reset(app.list, app.seed); jump(); },
    close() { mount.destroy(); dom.window.close(); },
  };
}

test("Web Audio: jump is quiet, release and loss stop a held note but leave the same loop", () => {
  const s = stageSession(nightBus);
  const send = (type, role) => s.press(message(s.read(), type, role));
  try {
    const first = s.stage.innerHTML;
    const held = { ...message(s.read(), "hold", "keys"), id: "hold-1" };
    s.mount.show([held], null, {});
    assert.equal(s.audio.contexts.length, 0);
    s.jump();
    s.press(held);
    const [loop, note] = s.audio.sources;
    assert.equal(loop.buffer.getChannelData(0).length, 1400);
    assert.equal(loop.loop, true);
    assert.ok(loop.buffer.getChannelData(0).some((v) => v !== 0));
    assert.deepEqual(loop.starts, [31]);
    assert.deepEqual(note.starts, [31.34]);
    assert.equal(s.audio.contexts.length, 1);
    s.press({ ...held, type: "release" });
    assert.deepEqual(note.stops, [], "duplicate ID leaves even the voice alone");
    s.clock.step(500);
    assert.equal(s.audio.sources.length, 2);
    send("release", "keys");
    assert.ok(note.disconnected);
    assert.deepEqual(loop.stops, []);
    send("hold", "keys");
    const second = s.audio.sources.at(-1);
    send("close", "keys");
    assert.ok(second.disconnected);
    assert.deepEqual(loop.stops, []);
    send("close", "speaker");
    assert.ok(loop.disconnected);
    const n = s.audio.sources.length;
    send("turn", "filter");
    assert.equal(s.audio.sources.length, n);
    assert.match(s.stage.innerHTML, /silent/i);
    s.reset();
    assert.equal(s.stage.innerHTML, first);
  } finally { s.close(); }
});

test("Web Audio: dial handover does not retrigger a phrase; mute, reset, pagehide and destroy silence all voices", () => {
  const s = stageSession(patchCables, true);
  const play = () => s.press(message(s.read(), "phrase", "keys"));
  const live = () => s.audio.sources.filter((source) => !source.disconnected);
  let listeners = 0;
  const win = s.dom.window;
  const remove = win.removeEventListener.bind(win);
  win.removeEventListener = (name, fn) => { if (name === "pagehide") listeners++; remove(name, fn); };
  try {
    play();
    const [bed, ...phrase] = s.audio.sources;
    assert.equal(phrase.length, 4);
    assert.deepEqual(phrase.map((n) => Math.round(n.starts[0] * 100)), [3134, 3168, 3202, 3236]);
    const dial = nextPerson(s.read(), "filter");
    s.press({ type: "plug", role: "filter", actor: dial });
    assert.equal(s.read().saved.filter, 50);
    assert.equal(s.audio.filter.length, 1);
    assert.deepEqual(live(), [bed, ...phrase]);
    s.mute(true);
    assert.equal(live().length, 0);
    play();
    s.mute(false);
    assert.equal(live().length, 0, "unmute and silent replay do not start a voice");
    play();
    assert.equal(live().length, 5);
    s.reset();
    assert.equal(live().length, 0);
    play();
    win.dispatchEvent(new win.Event("pagehide"));
    assert.equal(live().length, 0);
    play();
    s.mount.destroy();
    s.mount.destroy();
    assert.equal(live().length, 0);
    assert.equal(listeners, 1);
    assert.equal(s.audio.contexts[0].state, "closed");
    assert.equal(s.clock.pending(), 0);
    assert.equal(s.stage.innerHTML, "");
  } finally { s.close(); }
});

test("unplugged playing makes a visible mark without creating Web Audio", () => {
  const s = stageSession(patchCables);
  try {
    const actor = s.read().jobs.keys.actor;
    s.press({ type: "pull", role: "keys" });
    s.press(message(s.read(), "phrase", "keys", actor));
    s.clock.step(500);
    assert.match(s.stage.innerHTML, /data-note/);
    assert.match(s.stage.innerHTML, /without a keys cable/);
    assert.equal(s.audio.contexts.length, 0);
  } finally { s.close(); }
});

test("the stage distinguishes a dark phone from a retired permission and cancels motion on destroy", () => {
  const s = stageSession(nightBus);
  try {
    s.press(message(s.read(), "hold", "keys"));
    s.press(message(s.read(), "dark", "keys"));
    assert.match(s.stage.innerHTML, /Permission \d+ still valid/);
    assert.match(s.stage.innerHTML, /Note held until notice/);
    s.press(s.read().pendingClose);
    assert.match(s.stage.innerHTML, /No key held/);
    assert.doesNotMatch(s.stage.innerHTML, /still valid/);
    s.clock.step(500);
    s.press(s.read().retired);
    assert.match(s.stage.innerHTML, /Permission \d+ refused/);
    assert.equal(s.clock.pending(), 1);
    s.mount.destroy();
    assert.equal(s.clock.pending(), 0);
    assert.equal(s.stage.innerHTML, "");
  } finally { s.close(); }
});

function auditLabels(svg) {
  assert.equal(svg.getAttribute("viewBox"), "0 0 560 400");
  const boxes = [...svg.querySelectorAll("text")].map((el) => {
    const x = Number(el.getAttribute("x")), y = Number(el.getAttribute("y"));
    const size = Number(el.getAttribute("font-size"));
    const w = size * 0.56 * el.textContent.length;
    const left = el.getAttribute("text-anchor") === "middle" ? x - w / 2 : x;
    assert.ok(size >= 12.5);
    assert.ok(left >= 8 && left + w <= 552 && y - size >= 8 && y + size / 4 <= 392, el.textContent);
    return { left, right: left + w, top: y - 0.8 * size, bottom: y + size / 4, name: el.textContent };
  });
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
    assert.ok(!(a.left < b.right - 2 && b.left < a.right - 2 &&
      a.top < b.bottom - 2 && b.top < a.bottom - 2), `${a.name} / ${b.name}`);
  }
}

test("both stages agree at every prefix of the same 180-press walk, even with interrupted motion", () => {
  const dom = new JSDOM("<main></main>");
  const main = dom.window.document.querySelector("main");
  const set = () => main.appendChild(dom.window.document.createElement("section"));
  const views = [nightBus, patchCables].map((app) => {
    const live = set(), jump = set(), calm = set(), settled = set();
    const clock = fakeClock(), still = fakeClock(), oneStep = fakeClock();
    return { live, jump, calm, settled, clock, still, oneStep,
      play: app.mount(live, { clock }),
      skip: app.mount(jump, { clock: still }),
      reduce: app.mount(calm, { clock: still, reducedMotion: true }),
      finish: app.mount(settled, { clock: oneStep }),
    };
  });
  const store = createEventStore(), get = () => store.get(nightBus.list, nightBus.seed);
  let n = 0x5eeda, added = [];
  let flights = 0, interrupts = 0;
  try {
    for (let i = 0; i <= 180; i++) {
      const events = get(), ui = { muted: i % 9 === 0 };
      for (const v of views) {
        const event = added.length ? added : null;
        const wasMoving = v.clock.pending();
        v.play.show(events, event, ui);
        v.skip.show(events, null, ui);
        v.reduce.show(events, event, ui);
        v.finish.show(events, event, ui);
        v.oneStep.step(500);
        assert.equal(v.settled.innerHTML, v.jump.innerHTML, `played prefix ${i}`);
        assert.equal(v.calm.innerHTML, v.jump.innerHTML, `calm prefix ${i}`);
        assert.equal(v.still.pending(), 0);
        if (wasMoving) {
          interrupts++;
          assert.equal(v.live.innerHTML, v.jump.innerHTML, `interrupted prefix ${i}`);
          assert.equal(v.clock.pending(), 0);
        }
        if (v.clock.pending()) {
          flights++;
          assert.notEqual(v.live.innerHTML, v.jump.innerHTML, `travelling prefix ${i}`);
        }
        if (i % 3 !== 1 || !v.clock.pending()) {
          v.clock.step(500);
          assert.equal(v.live.innerHTML, v.jump.innerHTML, `finished prefix ${i}`);
        } else {
          v.clock.step(120);
        }
        auditLabels(v.jump.firstElementChild);
      }
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      const app = (n >>> 12) & 1 ? nightBus : patchCables;
      const controls = app.controls(events, ui).filter((c) => !c.disabled);
      added = store.append(app.list, controls[(n >>> 18) % controls.length].event, app.seed).added;
    }
    assert.ok(flights >= 100);
    assert.ok(interrupts >= 20);
  } finally {
    for (const v of views) {
      v.play.destroy(); v.skip.destroy(); v.reduce.destroy(); v.finish.destroy();
      assert.equal(v.clock.pending(), 0);
    }
    dom.window.close();
  }
});

function room() {
  let events = [];
  return {
    get events() { return events; },
    get state() { return deriveBus(events); },
    press(app, label) {
      const control = app.controls(events, {}).find((c) => c.label.startsWith(label) && !c.disabled);
      assert.ok(control, `${label} can be pressed`);
      events = [...events, { id: `e${events.length}`, ...control.event }];
    },
  };
}

test("when everybody has left, somebody can come back and take a cable", () => {
  const r = room();
  for (let i = 0; i < 2; i++) { r.press(nightBus, "Lose the keys phone"); r.press(nightBus, "Connect replacement keys"); }
  r.press(nightBus, "Lose the keys phone");
  r.press(patchCables, "Pull the dial cable");
  r.press(patchCables, "Plug the keys to Rue");
  r.press(nightBus, "Lose the keys phone");
  assert.deepEqual(Object.keys(r.state.live), ["Speaker"]);
  r.press(patchCables, "Reconnect");
  assert.match(patchCables.report(r.events), /connected again.*no cable/);
  r.press(patchCables, "Plug the keys");
  assert.ok(r.state.jobs.keys);
});

test("both apps keep something to do and a true picture on 200 shared walks", () => {
  for (let seed = 1; seed <= 200; seed++) {
    let n = seed * 7919, events = [];
    const roll = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (let i = 0; i < 120; i++) {
      const s = deriveBus(events);
      const open = [nightBus, patchCables].map((app) => {
        const all = app.controls(events, {});
        assert.equal(new Set(all.map((c) => c.label)).size, all.length, "every button says something else");
        const enabled = all.filter((c) => !c.disabled);
        assert.ok(enabled.length, `${app.slug} is stuck, walk ${seed}, step ${i}`);
        return enabled;
      });
      const valid = s.dark && s.jobs.keys?.permission === s.pendingClose.permission;
      if (!valid) assert.doesNotMatch(drawNightBus(s, {}), /still valid/);
      if (!s.jobs.keys) {
        const joined = deriveBus([...events, { type: "join", role: "keys", actor: replacement(s) }]);
        assert.ok(joined.jobs.keys, "a replacement can always connect");
      }
      const choices = open[Math.floor(roll() * 2)];
      events = [...events, { id: `w${i}`, ...choices[Math.floor(roll() * choices.length)].event }];
    }
  }
});

test("a refused late key makes room for the next phone to go dark", () => {
  const r = room();
  r.press(nightBus, "Lose the keys phone"); r.press(nightBus, "Connect replacement keys");
  r.press(nightBus, "Send a late key");
  assert.equal(r.state.last.kind, "refused");
  r.press(nightBus, "Lose keys before the close notice");
  assert.ok(r.state.dark);
});

test("a buffered key after the cable moved is shown as refused", () => {
  const r = room();
  r.press(nightBus, "Lose keys before the close notice");
  r.press(patchCables, "Hand the keys to");
  assert.match(drawNightBus(r.state, {}), /Permission 6 has ended/);
  r.press(nightBus, "Send a buffered key");
  assert.match(drawNightBus(r.state, {}), /Permission 6 refused/);
});

test("without any connection both stages draw the object hollow", () => {
  const s = { ...deriveBus([]), live: {}, jobs: { keys: null, filter: null, speaker: null } };
  assert.match(drawPatch(s, {}), /cx="280.0" cy="34.0" r="15.0" fill="var\(--bg\)"/);
  assert.match(drawNightBus(s, {}), /cx="280.0" cy="145.0" r="50.0" fill="var\(--bg\)"/);
});

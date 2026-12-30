import assert from "node:assert/strict";
import test from "node:test";
import { createEventStore } from "../events.js";
import { getAppsForExample } from "./registry.js";
import { JSDOM } from "jsdom";

const examples = ["kv", "control", "meta", "stream"];
const apps = examples.flatMap(getAppsForExample);
const random = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const colors = new Set(["bg", "blue", "dim", "ink", "inv", "mid", "red", "ring", "soft", "sub"]);
function clock() {
  let t = 0, id = 0;
  const pending = new Map();
  return {
    now: () => t, raf: (f) => (pending.set(++id, f), id), cancelRaf: (i) => pending.delete(i),
    size: () => pending.size,
    step(ms) {
      t += ms;
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((f) => f(t));
    },
  };
}

// Only the SVG operations mountSession uses. String comparisons do not involve layout or a renderer.
function node(tag, document) {
  const attributes = new Map(), children = [];
  let parent, markup = "";
  const self = {
    ownerDocument: document,
    classList: { add(value) { attributes.set("class", value); } },
    setAttribute(key, value) { attributes.set(key, value); },
    append(child) { children.push(child); child.attach(children); },
    attach(list) { parent = list; },
    remove() {
      if (parent) parent.splice(parent.indexOf(self), 1);
      parent = null;
    },
    set innerHTML(value) { markup = value; children.length = 0; },
    get innerHTML() { return markup + children.map((child) => child.serialize()).join(""); },
    serialize() { return JSON.stringify([tag, [...attributes], self.innerHTML]); },
  };
  return self;
}

function mounted(app, reducedMotion, defaultView) {
  const dom = { defaultView, createElementNS: (_, tag) => node(tag, dom) };
  const stage = node("stage", dom), ticks = clock();
  return { ticks, stage, run: app.mount(stage, { clock: ticks, reducedMotion }) };
}

function pictureMatches(app, s, markup) {
  switch (app.slug) {
    case "egg-price":
      assert.deepEqual([...markup.matchAll(/data-receipt="(\d*)"/g)].map((m) => m[1]), s.receipts.map((r) => String(r?.edition ?? "")));
      if (s.last?.kind === "read") assert.ok(s.report.includes(`€${s.receipts[s.last.reader].price}, edition ${s.receipts[s.last.reader].edition}`));
      break;
    case "print-the-delay": {
      const times = s.copies.map((c) => `18:${String((c * 7) % 60).padStart(2, "0")}`);
      assert.ok(markup.includes(times[0] === times[1] ? times[0] : times.join(" / ")));
      assert.equal(markup.includes('data-mismatch="true"'), times[0] !== times[1]);
      if (s.frozen) assert.ok(s.report.includes(times[0]) && s.report.includes(times[1]));
      break;
    }
    case "evening-mode": {
      const speed = !s.online ? 8 : s.copies[1] % 2 ? 12 : 20;
      assert.ok(markup.includes(`data-bike="2" data-speed="${speed}" data-parked="${!s.riding}"`));
      if (s.last?.kind === "unlock") assert.equal(s.report.includes("stayed locked"), !s.riding);
      if (s.last?.kind === "link" && !s.online) assert.match(s.report, /8 km\/h/);
      break;
    }
    case "missing-note": {
      const high = [...markup.matchAll(/data-high="(true|false)" data-edition="(\d+)"/g)];
      assert.deepEqual(high.map((m) => +m[2]), s.copies.map((v) => v + 1));
      for (const [, sounding, edition] of high) assert.equal(sounding === "true", +edition % 2 === 1);
      if (s.last?.kind === "pass" || s.last?.kind === "play")
        assert.ok(s.report.includes(`${high.filter((m) => m[1] === "true").length} of four`));
      break;
    }
    case "forty-windows": {
      const shades = [...markup.matchAll(/data-window="(\d+)" data-shade="(\d)" data-handle="(true|false)"/g)];
      assert.equal(shades.length, 40);
      for (const [, window, shade, handle] of shades) {
        const i = Number(window) - 1;
        assert.equal(Number(shade), s.readings[i]);
        assert.equal(handle === "true", Boolean(s.handles[s.places.indexOf(i)]));
      }
      if (s.last?.ok === false) assert.match(s.report, /refused|does not count/);
      break;
    }
    case "dub-the-film": {
      assert.equal([...markup.matchAll(new RegExp(`data-frame="${s.cue + 1}"`, "g"))].length, 2);
      if (s.last?.kind === "next") for (const [, caption] of s.report.matchAll(/“([^”]+)”/g)) assert.ok(markup.includes(caption));
      break;
    }
    case "first-broken-page":
      assert.equal([...markup.matchAll(/data-surplus-sheet/g)].length, s.produced - s.delivered);
      assert.ok(markup.includes(`${s.produced - s.delivered} past the rollers`));
      if (s.stopped === "broken") assert.ok(s.report.includes(`broken page ${s.delivered}`));
      break;
    case "infinite-postcard":
      if (s.torn) {
        assert.ok(markup.includes(s.report.match(/“([^”]+)”/)[1].split(" ").at(-1)));
        assert.ok(s.report.includes(`${s.produced - s.delivered} already composed words`));
      }
  }
}

test("exactly two simulations per example, Use it first, each with a private list", () => {
  assert.equal(apps.length, 8);
  assert.equal(new Set(apps.map((a) => a.list)).size, 8);
  for (const id of examples) assert.deepEqual(getAppsForExample(id).map((a) => [a.use, a.kind]), [["use", "simulation"], ["bend", "simulation"]]);
});

for (const app of apps) {
  test(`${app.slug}: 100 × 80 presses; every prefix agrees in play, jump, interruption and reduced motion`, () => {
    const jump = mounted(app, false), play = mounted(app, false), quick = mounted(app, false), reduced = mounted(app, true);
    const stages = [jump, play, quick, reduced];
    let interruptions = 0;
    jump.run.show([], null);
    const start = jump.stage.innerHTML;
    for (let seed = 1; seed <= 100; seed++) {
      const roll = random(seed), store = createEventStore();
      let events = store.get(app.list, app.seed);
      for (const stage of stages) stage.run.show(events, null);
      let newest;
      for (let step = 0; step < 80; step++) {
        const controls = app.controls(events), enabled = controls.filter((c) => !c.disabled);
        assert.ok(controls.length <= 4 && enabled.length > 0);
        assert.ok(controls[0].primary && !controls[0].disabled);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length);
        const action = enabled[Math.floor(roll() * enabled.length)].event();
        ({ events, added: newest } = store.append(app.list, action));
        assert.equal(newest.length, 1);
        const s = app.view(events), { markup, label } = app.draw(s);
        pictureMatches(app, s, markup);
        assert.ok(s.report.length > 10 && s.report.length < 260);
        assert.ok(label.includes(s.report), "the SVG alternative describes the same outcome");
        assert.doesNotMatch(markup, /undefined|NaN|#[0-9a-f]{3,8}\b|rgb\(|gradient/i);
        assert.ok([...markup.matchAll(/<text\b/g)].length <= 6);
        for (const [, n] of markup.matchAll(/font-size="([\d.]+)"/g)) assert.ok(Number(n) >= 13);
        for (const [, c] of markup.matchAll(/var\(--([\w-]+)\)/g)) assert.ok(colors.has(c), c);

        jump.run.show(events, null);
        play.run.show(events, newest);
        play.ticks.step(1500);
        reduced.run.show(events, newest);
        const interrupted = quick.ticks.size() > 0;
        quick.run.show(events, newest);
        if (interrupted) {
          interruptions++;
          assert.equal(quick.ticks.size(), 0, "an interruption cuts straight to the newest frame");
          assert.equal(quick.stage.innerHTML, jump.stage.innerHTML);
        } else {
          // A separate clock advances this same prefix past movement; leave quick in flight
          // so the next control also tests interruption before the animation settles.
          quick.ticks.step(20);
        }
        assert.equal(play.stage.innerHTML, jump.stage.innerHTML);
        assert.equal(reduced.stage.innerHTML, jump.stage.innerHTML);
        assert.equal(play.ticks.size(), 0);
        assert.equal(reduced.ticks.size(), 0);

        if (step % 17 === 0) {
          const before = quick.stage.innerHTML;
          const dupe = store.append(app.list, { ...action, type: "ignored repeat" });
          assert.deepEqual(dupe.events, events);
          assert.deepEqual(dupe.added, []);
          const ui = { lastDuplicateId: action.id };
          quick.run.show(dupe.events, null, ui);
          assert.equal(quick.stage.innerHTML, before);
          assert.match(app.report(events, ui), /arrived twice.*changed nothing/);
          assert.deepEqual(app.view([...events, { ...action, type: "ignored repeat" }]), s);
        }
      }
      for (const stage of stages) {
        const reset = store.reset(app.list, app.seed);
        stage.run.show(reset, null);
        assert.equal(stage.stage.innerHTML, start);
        assert.equal(stage.ticks.size(), 0);
      }
    }
    assert.ok(interruptions > 0);
    for (const stage of stages) {
      stage.run.show(newestEvent(app), newestEvent(app));
      stage.run.destroy();
      stage.run.destroy();
      assert.equal(stage.stage.innerHTML, "");
      assert.equal(stage.ticks.size(), 0);
      stage.run.show([], null);
      assert.equal(stage.stage.innerHTML, "");
    }
  });
}

function newestEvent(app) { return [app.controls([])[0].event()]; }

test("real SVG parsing in jsdom: first press changes each stage and gives an accessible description", () => {
  const dom = new JSDOM("<!doctype html><main></main>");
  const stage = dom.window.document.querySelector("main");
  for (const app of apps) {
    const run = app.mount(stage, { reducedMotion: true });
    run.show([], null);
    const initial = stage.querySelector("svg").innerHTML, events = newestEvent(app);
    run.show(events, events);
    const svg = stage.querySelector("svg");
    assert.notEqual(svg.innerHTML, initial);
    assert.equal(svg.getAttribute("viewBox"), "0 0 560 400");
    assert.equal(svg.getAttribute("role"), "img");
    assert.ok(svg.getAttribute("aria-label").includes(app.report(events)));
    run.destroy();
    assert.equal(stage.children.length, 0);
    const jump = app.mount(stage, { reducedMotion: true });
    jump.show(events, null, { lastDuplicateId: events[0].id });
    assert.ok(stage.querySelector("svg").getAttribute("aria-label"), "reopening after a duplicate still paints");
    jump.destroy();
  }
  dom.window.close();
});

test("the primary path exposes each app’s point in three presses or fewer", () => {
  const expected = [
    /resend posted.*old copy/, /froze the mismatch.*simulated/,
    /marked bike 2 stolen.*keeps riding/, /1 of four still sounds beat three/,
    /wrong window was refused before/, /my mark.*my alibi/,
    /broken page 2.*past the rollers/, /basil, I\..*already composed/,
  ];
  for (const [i, app] of apps.entries()) {
    const store = createEventStore();
    const reports = [];
    for (let press = 0; press < 3; press++) {
      const e = app.controls(store.get(app.list))[0].event();
      reports.push(app.report(store.append(app.list, e).events));
    }
    assert.ok(reports.some((s) => expected[i].test(s)), app.slug);
  }
});

test("only the bandstand schedules sound; mute, Reset and leaving stop all voices", () => {
  const app = apps.find((a) => a.slug === "missing-note");
  let contexts = 0, closed = 0, starts = [], voices = [];
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class AudioContext {
    state = "running";
    currentTime = 27;
    destination = {};
    constructor() { contexts++; }
    createGain() { return { gain: param(), connect() {}, disconnect() {} }; }
    createOscillator() {
      const osc = { stopped: false, off: false, frequency: param(),
        connect() {}, disconnect() { osc.off = true; },
        start(at) { starts.push(at); },
        stop(at) { if (at === undefined) osc.stopped = true; },
      };
      voices.push(osc);
      return osc;
    }
    close() { this.state = "closed"; closed++; return Promise.resolve(); }
  }
  const window = { AudioContext };
  for (const silent of apps.filter((a) => a !== app)) {
    const stage = mounted(silent, false, window);
    const first = newestEvent(silent);
    stage.run.show(first, first);
    stage.run.destroy();
  }
  const stage = mounted(app, false, window);
  const first = newestEvent(app);
  stage.run.show(first, null);
  stage.run.show([], null);
  assert.equal(contexts, 0);
  stage.run.show(first, first);
  assert.equal(contexts, 1);
  assert.equal(starts.length, 30, "two loops, one stolen beat each");
  assert.ok(starts.every((at) => at > 27));
  assert.ok(starts.at(-1) - starts[0] > 1.8);
  stage.run.show(first, null, app.options({ muted: false })[0].patch);
  assert.ok(voices.every((v) => v.stopped && v.off && !v.onended));
  const second = [...first, app.controls(first)[0].event()];
  stage.run.show(second, second.slice(-1), { muted: true });
  assert.equal(starts.length, 30);
  stage.run.show(second, null, { muted: false });
  const third = [...second, app.controls(second)[0].event()];
  stage.run.show(third, third.slice(-1));
  assert.equal(starts.length, 56);
  stage.run.show([], null);
  assert.ok(voices.every((v) => v.stopped && v.off && !v.onended));
  stage.run.show(first, first);
  assert.equal(starts.length, 86);
  stage.run.destroy();
  assert.equal(closed, 1);
  assert.ok(voices.every((v) => v.stopped && v.off && !v.onended));
  assert.equal(stage.ticks.size(), 0);
});

import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../events.js";
import { getAppsForExample } from "./registry.js";
import { antennaView } from "./out/one-antenna.js";
import { listenerView } from "./out/first-listener.js";
import { roofView } from "./load/loud-roof.js";
import { addressView } from "./load/forwarding-address.js";
import { cartridgeView } from "./tenants/sound-cartridges.js";
import { corpseView } from "./tenants/exquisite-corpse.js";

const apps = ["out", "load", "tenants"].flatMap(getAppsForExample);
const views = [antennaView, listenerView, roofView, addressView, cartridgeView, corpseView];
const dice = (seed) => () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
};

function frames() {
  let time = 0, id = 0;
  const pending = new Map();
  return {
    now: () => time, raf: (f) => (pending.set(++id, f), id),
    cancelRaf: (id) => pending.delete(id), count: () => pending.size,
    step(ms) {
      time += ms;
      const callbacks = [...pending.values()];
      pending.clear();
      for (const f of callbacks) f(time);
    },
  };
}

// Test the actual mount API at scale without parsing 200,000 copies of SVG.
// The fake DOM preserves SVG strings and attribute order; jsdom tests below parse real elements.
function fixture() {
  const document = { createElementNS: (_, tag) => node(tag) };
  function node(tag) {
    let markup = "";
    const children = [], attrs = new Map();
    return {
      ownerDocument: document, parent: null, children, attrs,
      classList: { add(value) { attrs.set("class", value); } },
      setAttribute: (key, value) => attrs.set(key, String(value)),
      append(child) { children.push(child); child.parent = this; },
      remove() {
        if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
        this.parent = null;
      },
      get innerHTML() { return markup + children.map((c) => c.outerHTML).join(""); },
      set innerHTML(next) {
        markup = next;
        for (const child of children) child.parent = null;
        children.length = 0;
      },
      get outerHTML() {
        const attr = [...attrs].map(([k, v]) => ` ${k}="${v.replaceAll('"', "&quot;")}"`).join("");
        return `<${tag}${attr}>${this.innerHTML}</${tag}>`;
      },
    };
  }
  return node("div");
}

const assertions = [
  (s, art, text) => {
    assert.ok(art.includes(`data-link="${s.link}" data-listeners="${s.listeners}"`));
    if (s.link === "open") assert.match(art, />One line</);
    if (s.last?.kind === "break") assert.match(text, /waits \d+ beats?/);
    if (s.last?.kind === "leave-one") assert.match(text, new RegExp(
      { open: "line open", opening: "call going", waiting: "retry booked" }[s.link]));
    if (s.last?.kind === "join" && s.link === "opening") assert.match(text, /same opening/);
  },
  (s, art, text) => {
    assert.ok(art.includes(`data-power="${s.power}" data-heard="${s.noticed}" data-actual="${s.actual}"`));
    assert.ok(art.includes(s.power ? ">Tone on<" : ">Power off<"));
    if (s.last?.kind === "expired") {
      assert.equal(s.power, false); assert.ok(s.noticed > 0);
      assert.match(text, /went dark.*hub still counts/);
    }
  },
  (s, art, text) => {
    assert.ok(art.includes(`data-writer="${s.writer ?? "none"}" data-waiting="${s.queue}"`));
    if (s.queue) assert.match(art, /Two neighbours wait/);
    if (s.phase === "sealed") assert.match(text, /cannot write before the copy/);
    if (s.phase === "apart") assert.equal(s.writer, "annex");
  },
  (s, art, text) => {
    assert.equal([...art.matchAll(/data-stop=/g)].length, s.diary.length);
    assert.ok(art.includes(`data-hops="${s.card ? s.hops : "unposted"}" data-owner="${s.owner}"`));
    if (s.card) {
      assert.equal([...art.matchAll(/<circle [^>]+stroke="var\(--blue\)"/g)].length, s.hops);
      assert.ok(art.includes(`>${s.hops} ${s.hops === 1 ? "hop" : "hops"}<`));
    }
    if (s.last?.kind === "shortened") assert.match(text, /one hop.*every stop/);
  },
  (s, art, text) => {
    assert.ok(art.includes(`data-ejected="${s.stopped}"`));
    if (s.stopped) {
      assert.equal(s.run.filter((r) => !r.stopped).length, 2);
      assert.match(art, /data-voices="2"/);
      assert.match(text, /played on.*lack the handles/);
    }
  },
  (s, art, text) => {
    assert.equal([...art.matchAll(/data-strip=/g)].length, s.strips.length);
    if (s.last?.kind === "refused") {
      assert.match(art, /data-refused="true"/);
      assert.match(text, /refused.*still intact/);
    }
  },
];

test("the six registered titles, reuse order, independent lists, and thumbnail compositions", () => {
  assert.deepEqual(apps.map((a) => a.use), ["use", "bend", "use", "bend", "use", "bend"]);
  assert.equal(new Set(apps.map((a) => a.list)).size, 6);
  for (const a of apps) {
    assert.equal(a.list.split(":")[1], a.slug);
    assert.match(a.thumb(), /width="44" height="44"/);
  }
  const shapes = apps.map((a) => [...a.thumb().matchAll(/<(\w+)/g)].map((m) => m[1]).join(" "));
  assert.equal(new Set(shapes).size, 6);
});

for (const [which, app] of apps.entries()) {
  test(`${app.slug}: 100 × 80 presses, all prefixes agree on settled, interrupted and reduced SVG`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const store = createEventStore(), roll = dice(seed * 93827 + which * 571);
      const stages = [fixture(), fixture(), fixture(), fixture()];
      const clocks = stages.map(frames);
      const mounted = stages.map((s, i) => app.mount(s, { clock: clocks[i], reducedMotion: i === 3 }));
      let events = store.get(app.list, app.seed), ui = { ...app.defaultUi }, newest = null;
      const [play, interrupted, jump, reduced] = mounted;
      jump.show(events, null, ui);
      const first = stages[2].innerHTML;
      for (let press = 0; press <= 80; press++) {
        const controls = app.controls(events, ui), options = app.options(ui);
        const enabled = controls.filter((c) => !c.disabled);
        assert.ok(enabled.length && controls.length <= 4);
        assert.ok(enabled[0].primary);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length);
        const wasMoving = clocks[1].count() > 0;
        mounted.forEach((m, i) => m.show(events, i === 2 ? null : newest, ui));
        clocks[0].step(800);
        assert.equal(clocks[0].count(), 0);
        const svg = stages[2].innerHTML;
        assert.equal(stages[0].innerHTML, svg);
        assert.equal(stages[3].innerHTML, svg);
        assert.equal(clocks[3].count(), 0);
        if (wasMoving) assert.equal(stages[1].innerHTML, svg);
        // Check the currently interrupted prefix settles too, without draining the
        // continuously interrupted player: the next show must cancel any old overlay.
        if (press % 2 === 0) clocks[1].step(73);
        if (clocks[1].count()) {
          assert.equal(stages[1].children[0].children.length, 1);
          const overlay = stages[1].children[0].children[0].outerHTML;
          assert.equal(stages[1].innerHTML.replace(overlay, ""), svg);
        } else assert.equal(stages[1].innerHTML, svg);
        const report = app.report(events, ui);
        assert.equal(stages[2].children[0].attrs.get("aria-label"), report);
        assertions[which](views[which](events), svg, report);
        if (press === 80) break;
        if (options.length && roll() < 0.08) {
          ui = { ...ui, ...options[0].patch };
          newest = null;
        } else {
          const r = store.append(app.list, enabled[Math.floor(roll() * enabled.length)].event(), app.seed);
          assert.equal(r.added.length, 1);
          events = r.events;
          newest = r.added;
        }
      }
      const last = events.at(-1), before = stages[2].innerHTML;
      const duplicate = store.append(app.list, { ...last, type: "not-the-original-message" }, app.seed);
      assert.equal(duplicate.added.length, 0);
      assert.deepEqual(duplicate.events, events);
      assert.match(app.report(events, { lastDuplicateId: last.id }), /twice.*nothing changed/);
      jump.show([...events, { ...last, type: "not-the-original-message" }], null, { lastDuplicateId: last.id });
      assert.equal(stages[2].innerHTML, before);
      jump.show(store.reset(app.list, app.seed), null, ui);
      assert.equal(stages[2].innerHTML, first);
      mounted.forEach((m, i) => {
        m.destroy(); m.destroy();
        clocks[i].step(1000);
        assert.equal(clocks[i].count(), 0);
        assert.equal(stages[i].innerHTML, "");
      });
    }
  });
}

test("real SVG markup: first press changes each drawing; labels fit and do not touch", () => {
  const dom = new JSDOM("<!doctype html><body></body>");
  try {
    for (const app of apps) {
      const stage = dom.window.document.createElement("div");
      const player = app.mount(stage, { reducedMotion: true });
      const store = createEventStore(), roll = dice(53576);
      let events = store.get(app.list, app.seed);
      player.show(events, null);
      const first = stage.firstChild.innerHTML;
      const step = (control) => {
        const next = store.append(app.list, control.event(), app.seed);
        events = next.events;
        player.show(events, next.added);
      };
      step(app.controls(events)[0]);
      assert.notEqual(stage.firstChild.innerHTML, first, app.slug);
      for (let i = 0; i < 80; i++) {
        const labels = [...stage.querySelectorAll("text")];
        assert.ok(labels.length <= 6, app.slug);
        const rects = labels.map((text) => {
          const size = +text.getAttribute("font-size"), w = text.textContent.length * size * 0.56;
          assert.ok(size >= 13, app.slug);
          let x = +text.getAttribute("x"), y = +text.getAttribute("y");
          for (let g = text.parentElement; g !== stage; g = g.parentElement) {
            const m = g.getAttribute("transform")?.match(/^translate\(([-.\d]+) ([-.\d]+)\)$/);
            if (m) { x += +m[1]; y += +m[2]; }
          }
          const anchor = text.getAttribute("text-anchor");
          const left = x - (anchor === "end" ? w : anchor === "middle" ? w / 2 : 0);
          const box = [left, y - size, left + w, y + size * 0.18];
          for (const width of [390, 560]) {
            const scale = width / 560;
            assert.ok(box[0] * scale >= 0 && box[2] * scale <= width &&
              box[1] * scale >= 0 && box[3] * scale <= 400 * scale, text.textContent);
          }
          if (text.getAttribute("fill") === "var(--inv)") {
            const backing = {
              Roof: [77, 273, 146, 302], Hub: [239, 167, 293, 217],
              "Tone on": [151, 164, 400, 211], "Street object": [119, 321, 305, 351],
              Annex: [392, 322, 511, 355],
            }[text.textContent];
            assert.ok(backing && box[0] >= backing[0] && box[1] >= backing[1] &&
              box[2] <= backing[2] && box[3] <= backing[3], `dark backing on ${text.textContent}`);
          }
          return box;
        });
        for (const [j, a] of rects.entries()) for (const b of rects.slice(j + 1))
          assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], app.slug);
        const enabled = app.controls(events).filter((c) => !c.disabled);
        step(enabled[Math.floor(roll() * enabled.length)]);
      }
      player.destroy();
    }
  } finally { dom.window.close(); }
});

function soundMock(win) {
  const made = [];
  win.AudioContext = class {
    state = "running";
    currentTime = 31;
    destination = {};
    constructor() { made.push(this); this.oscs = []; }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, disconnect() { this.detached = true; } };
    }
    createOscillator() {
      const osc = { stops: [], onended: null,
        frequency: { setValueAtTime(value, t) { osc.hz = value; osc.tunedAt = t; } },
        connect(gain) { this.gain = gain; return gain; },
        disconnect() { this.detached = true; },
        start(at) { this.at = at; },
        stop(at) { this.stops.push(at); },
      };
      this.oscs.push(osc);
      return osc;
    }
    close() { this.state = "closed"; return Promise.resolve(); }
  };
  return made;
}

test("only the two instruments start audio on a press; mute, reset and destroy disconnect every note", () => {
  const dom = new JSDOM("<!doctype html><body></body>");
  try {
    const made = soundMock(dom.window);
    for (const [i, app] of apps.entries()) {
      const stage = dom.window.document.createElement("div"), clock = frames();
      const mount = app.mount(stage, { clock });
      const store = createEventStore();
      let current = store.get(app.list, app.seed);
      const start = made.length;
      const live = (control) => {
        const next = store.append(app.list, control.event(), app.seed);
        current = next.events;
        mount.show(current, next.added);
      };
      mount.show(current, null);
      assert.equal(made.length, start);
      live(app.controls(current)[0]);
      if (i !== 1 && i !== 4) {
        assert.equal(made.length, start);
        mount.destroy();
        continue;
      }
      assert.equal(made.length, start + 1);
      const audio = made.at(-1);
      assert.deepEqual(audio.oscs.map((o) => o.hz), i === 1 ? [1380, 110] : [164.81, 164.81, 220]);
      assert.ok(audio.oscs.every((o, n, all) => o.at >= 31.02 && o.at === o.tunedAt && (!n || o.at > all[n - 1].at)));
      const count = audio.oscs.length;
      mount.show(current, null, { lastDuplicateId: current.at(-1).id });
      mount.show([...current, { ...current.at(-1) }], [current.at(-1)], { lastDuplicateId: current.at(-1).id });
      assert.equal(audio.oscs.length, count);
      assert.ok(audio.oscs.every((o) => !o.detached));
      mount.show(current, null, { muted: true });
      assert.ok(audio.oscs.every((o) => o.detached && o.gain.detached && o.onended === null));
      current = store.reset(app.list, app.seed);
      mount.show(current, null);
      live(app.controls(current)[0]);
      mount.show(store.reset(app.list, app.seed), null);
      assert.ok(audio.oscs.every((o) => o.detached));
      current = store.get(app.list, app.seed);
      live(app.controls(current)[0]);
      mount.destroy(); mount.destroy();
      assert.equal(audio.state, "closed");
      assert.equal(clock.count(), 0);
      assert.ok(audio.oscs.every((o) => o.detached && o.gain.detached && o.onended === null));
    }
  } finally { dom.window.close(); }
});

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";

import {
  HIB_LIST,
  AUDIENCE_BUILDING,
  AUDIENCE_WORDS,
  seedHibCity,
  deriveCity,
  deriveSaveFile,
} from "./model.js";
import sleepingCity from "./sleeping-city.js";
import saveFile from "./save-file.js";
import { createEventStore } from "../../events.js";

function openBuiltPage(hash) {
  const html = readFileSync(new URL("../../dist/Durable-Objects-07-Gallery.html", import.meta.url), "utf8");
  const errors = [];
  const requests = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    if (!/Not implemented/.test(e.message)) errors.push(e);
  });
  let now = 0;
  let id = 0;
  const frames = new Map();
  const dom = new JSDOM(html, {
    url: "https://study.test/" + hash,
    runScripts: "dangerously",
    virtualConsole: vc,
    pretendToBeVisual: true,
    beforeParse(w) {
      const ctx = new Proxy({}, {
        get: (t, k) =>
          k in t
            ? t[k]
            : k === "measureText"
              ? (s) => ({ width: String(s).length * 7 })
              : k === "createLinearGradient"
                ? () => ({ addColorStop() {} })
                : k === "createImageData" || k === "getImageData"
                  ? (a, b, c, d) => ({ data: new Uint8ClampedArray(4 * (c ?? a) * (d ?? b)), width: c ?? a, height: d ?? b })
                  : () => {},
        set: (t, k, v) => ((t[k] = v), true),
      });
      w.HTMLCanvasElement.prototype.getContext = () => ctx;
      Object.defineProperty(w.HTMLElement.prototype, "clientWidth", { get: () => 800 });
      Object.defineProperty(w.HTMLElement.prototype, "clientHeight", { get: () => 600 });
      w.HTMLElement.prototype.checkVisibility = function () { return !this.closest("[hidden]"); };
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.Path2D = class { constructor() { const self = new Proxy({}, { get: () => () => self }); return self; } };
      w.DOMMatrix = w.Path2D;
      w.scrollTo = () => {};
      w.ResizeObserver = class { observe() {} disconnect() {} };
      w.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} };
      w.matchMedia = (q) => ({ media: q, matches: false, addEventListener() {}, removeEventListener() {} });
      w.performance.now = () => now;
      w.requestAnimationFrame = (f) => (frames.set(++id, f), id);
      w.cancelAnimationFrame = (i) => frames.delete(i);
      w.fetch = (u) => { requests.push(u); return Promise.reject(new Error("no network")); };
    },
  });
  const w = dom.window;
  const $ = (s) => w.document.querySelector(s);
  const settle = () => new Promise((r) => setTimeout(r, 12));
  return {
    w,
    $,
    errors,
    requests,
    row: (slug) => $(`.gallery-row[data-app-slug="${slug}"]`),
    button: (text) => [...w.document.querySelectorAll(".gallery-panel button")].find((b) => b.textContent.startsWith(text)),
    async click(el) { el.focus(); el.click(); await settle(); },
    close: () => w.close(),
  };
}

function createControlledClock() {
  let now = 0;
  let nextId = 1;
  const callbacks = new Map();
  return {
    now: () => now,
    raf(fn) {
      const id = nextId++;
      callbacks.set(id, fn);
      return id;
    },
    cancelRaf(id) {
      callbacks.delete(id);
    },
    step(ms) {
      now += ms;
      const pending = [...callbacks.entries()];
      callbacks.clear();
      for (const [, fn] of pending) fn(now);
    },
    drain(stepMs = 60, maxSteps = 30) {
      for (let i = 0; i < maxSteps && callbacks.size > 0; i += 1) {
        this.step(stepMs);
      }
      assert.equal(callbacks.size, 0, "animation did not settle within maxSteps");
    },
    pendingCount: () => callbacks.size,
  };
}

function withDom(fn) {
  const dom = new JSDOM(`<!DOCTYPE html><body><div id="stage"></div></body>`);
  const prevDoc = globalThis.document;
  globalThis.document = dom.window.document;
  try {
    return fn(dom.window.document.getElementById("stage"));
  } finally {
    globalThis.document = prevDoc;
    dom.window.close();
  }
}

function auditSvgGeometry(label, svg) {
  const texts = [...svg.querySelectorAll("text")].map((el) => {
    const x = parseFloat(el.getAttribute("x") || "0");
    const y = parseFloat(el.getAttribute("y") || "0");
    const size = parseFloat(el.getAttribute("font-size") || "14");
    const anchor = el.getAttribute("text-anchor") || "start";
    const content = el.textContent || "";
    assert.ok(size >= 12.5, `${label} label "${content}" font-size ${size} < 12.5`);
    const w = content.length * size * 0.56;
    const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    const right = left + w;
    const top = y - size * 0.8;
    const bottom = y + size * 0.25;
    return { content, left, right, top, bottom };
  });

  for (const box of texts) {
    assert.ok(
      box.left >= 8 && box.right <= 552,
      `${label} label "${box.content}" overflows X (${box.left.toFixed(1)}..${box.right.toFixed(1)})`,
    );
    assert.ok(
      box.top >= 8 && box.bottom <= 392,
      `${label} label "${box.content}" overflows Y (${box.top.toFixed(1)}..${box.bottom.toFixed(1)})`,
    );
  }

  for (let i = 0; i < texts.length; i += 1) {
    for (let j = i + 1; j < texts.length; j += 1) {
      const a = texts[i];
      const b = texts[j];
      const overlapX = a.left < b.right - 2 && b.left < a.right - 2;
      const overlapY = a.top < b.bottom - 2 && b.top < a.bottom - 2;
      assert.ok(
        !(overlapX && overlapY),
        `${label} label collision between "${a.content}" and "${b.content}"`,
      );
    }
  }
}

// --- 1. Pure model invariants ---

test("pure model: seed produces 4 buildings with distinct initial states", () => {
  const s = deriveCity(seedHibCity());
  assert.equal(s.buildings.length, 4);
  const elm = s.byId.get("b0");
  const oak = s.byId.get("b1");
  const ash = s.byId.get("b2");
  const bay = s.byId.get("b3");

  assert.equal(elm.awake, false);
  assert.equal(elm.memory, null);
  assert.equal(elm.storage.name, "Elm");
  assert.equal(elm.phones.filter((p) => p.open).length, 2);

  assert.equal(oak.awake, true);
  assert.equal(oak.memory, "1 ring");
  assert.deepEqual(oak.phones.map((p) => p.note), AUDIENCE_WORDS);

  assert.equal(ash.awake, true);
  assert.equal(ash.memory, "2 rings");

  assert.equal(bay.awake, false);
  assert.equal(bay.phones.filter((p) => p.open).length, 0);
});

test("pure model: sleep then wake leaves memory empty, storage and open notes complete", () => {
  const events = [
    ...seedHibCity(),
    { id: "q1", type: "quiet" },
    { id: "r1", type: "ring", building: "b1" },
  ];
  const s = deriveCity(events);
  const oak = s.byId.get("b1");
  assert.equal(oak.awake, true);
  assert.equal(oak.memory, "1 ring", "it forgot the earlier rings and remembers the one that woke it");
  assert.equal(oak.wokeJustNow, true);
  assert.equal(oak.storage.name, "Oak");
  assert.deepEqual(oak.phones.map((p) => p.note), AUDIENCE_WORDS);
  assert.equal(s.byId.get("b0").awake, false);
  assert.equal(s.byId.get("b2").awake, false);
  assert.equal(s.byId.get("b3").awake, false);
});

test("a closing connection wakes a sleeping object, with empty memory", () => {
  const s = deriveCity([...seedHibCity(), { id: "q", type: "quiet" }, { id: "h", type: "hangup", building: "b1", slot: 1 }]);
  assert.equal(s.byId.get("b1").awake, true);
  assert.equal(s.byId.get("b1").memory, null);
  assert.equal(s.byId.get("b2").awake, false);
});

test("while the object sleeps, nobody has put the sentence together", () => {
  const read = (events) => {
    const { window } = new JSDOM("<body></body>");
    globalThis.document = window.document;
    const stage = window.document.createElement("div");
    const app = saveFile.mount(stage, { reducedMotion: true });
    app.show(events, null, { mode: "attachment-only" });
    const line = [...stage.querySelectorAll("text")].filter((t) => t.getAttribute("font-size") === "18").map((t) => t.textContent);
    app.destroy();
    return line;
  };
  const asleep = [...seedHibCity(), { id: "q", type: "quiet" }];
  assert.deepEqual(read(asleep), []);
  assert.deepEqual(read([...asleep, { id: "r", type: "ring", building: "b1", reason: "read" }]), AUDIENCE_WORDS);
});

test("the rule on the page produces the gap it talks about", () => {
  const notes = [{ slot: 0, word: "Doors" }, null, { slot: 2, word: "open" }, { slot: 3, word: "tonight" }];
  const code = saveFile.rule([], { mode: "attachment-only" }).replace("ws.serializeAttachment({ slot, word });", "");
  const run = new Function(`${code}\nreturn line;`);
  const ctx = { getWebSockets: () => notes.map((n) => ({ deserializeAttachment: () => n })) };
  assert.deepEqual(run.call({ ctx }), ["Doors", null, "open", "tonight"]);
});

test("someone who moves into Oak brings no word", () => {
  const events = [...seedHibCity(), { id: "h", type: "hangup", building: "b1", slot: 1 }];
  const move = sleepingCity.controls(events, { building: "b1" }).find((c) => c.label === "Move someone in");
  assert.equal(deriveCity([...events, { id: "m", ...move.event() }]).byId.get("b1").phones[1].note, null);
});

test("pure model: ringing one building wakes no other building", () => {
  const events = [
    ...seedHibCity(),
    { id: "q1", type: "quiet" },
    { id: "r0", type: "ring", building: "b0" },
  ];
  const s = deriveCity(events);
  assert.equal(s.byId.get("b0").awake, true);
  assert.equal(s.byId.get("b1").awake, false);
  assert.equal(s.byId.get("b2").awake, false);
  assert.equal(s.byId.get("b3").awake, false);
});

test("pure model: close one phone, sleep, wake -> exactly that word is missing; with storage -> nothing missing", () => {
  const events = [
    ...seedHibCity(),
    { id: "h1", type: "hangup", building: AUDIENCE_BUILDING, slot: 1 },
    { id: "q1", type: "quiet" },
    { id: "r1", type: "ring", building: AUDIENCE_BUILDING, reason: "read" },
  ];

  const attachOnly = deriveSaveFile(events, { mode: "attachment-only" });
  assert.deepEqual(attachOnly.words, ["Doors", null, "open", "tonight"]);
  assert.deepEqual(attachOnly.missingSlots, [1]);

  const withStorage = deriveSaveFile(events, { mode: "with-storage" });
  assert.deepEqual(withStorage.words, ["Doors", "stay", "open", "tonight"]);
  assert.deepEqual(withStorage.missingSlots, []);
  assert.equal(withStorage.slots[1].source, "storage");
  assert.equal(withStorage.slots[1].open, false);
});

test("pure model: a phone that comes back has a new connection without the word", () => {
  const events = [
    ...seedHibCity(),
    { id: "h1", type: "hangup", building: AUDIENCE_BUILDING, slot: 1 },
    { id: "q1", type: "quiet" },
    { id: "rc1", type: "reconnect", building: AUDIENCE_BUILDING, slot: 1 },
    { id: "r1", type: "ring", building: AUDIENCE_BUILDING, reason: "read" },
  ];
  const sf = deriveSaveFile(events, { mode: "attachment-only" });
  assert.equal(sf.slots[1].open, true);
  assert.equal(sf.slots[1].note, null);
  assert.equal(sf.slots[1].reconnectedBlank, true);
  assert.deepEqual(sf.words, ["Doors", null, "open", "tonight"]);
});

test("pure model: repeated event id changes nothing, and reset restores first state", () => {
  const store = createEventStore();
  const initial = store.get(HIB_LIST, seedHibCity);
  const first = store.append(HIB_LIST, { id: "dup-1", type: "hangup", building: "b1", slot: 2 }, seedHibCity);
  const second = store.append(HIB_LIST, { id: "dup-1", type: "hangup", building: "b1", slot: 2 }, seedHibCity);
  assert.equal(first.added.length, 1);
  assert.equal(second.added.length, 0);
  assert.deepEqual(deriveCity(first.events), deriveCity(second.events));

  const withRawDup = [...first.events, { id: "dup-1", type: "hangup", building: "b1", slot: 2 }];
  assert.deepEqual(deriveCity(first.events), deriveCity(withRawDup));

  const afterReset = store.reset(HIB_LIST, seedHibCity);
  assert.deepEqual(deriveCity(afterReset), deriveCity(initial));
});

// --- 2. Visual structure, four distinct drawings, thumbnails, and metadata ---

test("visual distinction: sleeping with open connections vs no connections, and 4 distinct drawings", () => {
  withDom((stage) => {
    const inst = sleepingCity.mount(stage, { reducedMotion: true, clock: createControlledClock() });
    const events = [
      ...seedHibCity(),
      { id: "h1", type: "hangup", building: "b1", slot: 1 },
    ];
    inst.show(events, null, { building: "b1" });
    const svg = stage.querySelector("svg");
    const markup = svg.innerHTML;

    // 1. Memory: dashed circle (<circle ... stroke-dasharray="3 2.5">)
    assert.ok(
      [...svg.querySelectorAll("circle")].some((c) => c.getAttribute("stroke-dasharray") === "3 2.5"),
      "Memory must be drawn as a dashed circle",
    );
    // 2. Storage: solid plaque rect with mono text ("Elm", "Oak", "Ash", "Bay")
    const monoLabels = [...svg.querySelectorAll("text.op-mono")].map((t) => t.textContent);
    assert.deepEqual(monoLabels, ["Elm", "Oak", "Ash", "Bay"]);
    // 3. Connection note: folded-corner paper tag (<path> with 5-point corner fold)
    assert.ok(
      [...svg.querySelectorAll("path")].filter((p) => p.getAttribute("d")?.includes("L")).length > 4,
      "Connection notes must be drawn as folded-corner tags",
    );
    // 4. Closed connection: snipped dashed wire stub (<line stroke-dasharray="2 3">)
    assert.ok(
      [...svg.querySelectorAll("line")].some((l) => l.getAttribute("stroke-dasharray") === "2 3"),
      "Closed connection must be drawn as a snipped stub",
    );

    // Sleeping with open connections (Elm, cx=86) has vertical wire lines below street (y1=265),
    // whereas Bay (cx=476, sleeping with 0 connections) has ZERO wire lines below street.
    const wireLines = [...svg.querySelectorAll("line")].filter(
      (l) => parseFloat(l.getAttribute("y1")) >= 265,
    );
    const elmWires = wireLines.filter((l) => {
      const x = parseFloat(l.getAttribute("x1"));
      return x >= 42 && x <= 130;
    });
    const bayWires = wireLines.filter((l) => {
      const x = parseFloat(l.getAttribute("x1"));
      return x >= 433 && x <= 519;
    });
    assert.ok(elmWires.length >= 2, "Sleeping building Elm must keep its open phone lines");
    assert.equal(bayWires.length, 0, "Empty sleeping building Bay must have zero phone lines");
    assert.ok(markup.length > 0);
    inst.destroy();
  });
});

test("metadata, controls, thumbnails, and purity rules", () => {
  for (const app of [sleepingCity, saveFile]) {
    assert.ok(app.line.length <= 140, `${app.slug} line exceeds 140 chars: ${app.line.length}`);
    assert.ok(app.controls(seedHibCity(), app.defaultUi).length <= 5, `${app.slug} has > 5 controls`);
    assert.equal(app.controls(seedHibCity(), app.defaultUi)[0].primary, true, `${app.slug} first control must be primary`);

    const thumb = app.thumb();
    const colors = [...thumb.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]);
    for (const c of colors) {
      assert.ok(
        c === "currentColor" || c === "var(--blue)" || c === "none",
        `${app.slug} thumb used disallowed color: ${c}`,
      );
    }
    assert.ok(colors.includes("var(--blue)"), `${app.slug} thumb must include var(--blue)`);
  }
  assert.notEqual(sleepingCity.thumb(), saveFile.thumb(), "Thumbnails must differ");

  // Source purity: no Math.random(), no Date.now() in apps/hib/*.js (ignoring comments)
  for (const file of ["./model.js", "./sleeping-city.js", "./save-file.js"]) {
    const raw = readFileSync(new URL(file, import.meta.url), "utf8");
    const codeOnly = raw.replace(/\/\/[^\n]*/g, "");
    assert.equal(/Math\.random\s*\(/.test(codeOnly), false, `${file} must not use Math.random()`);
    assert.equal(/Date\.now\s*\(/.test(codeOnly), false, `${file} must not use Date.now()`);
  }
});

// --- 3. Geometry & label collision audit across all states ---

test("SVG geometry & label collision audit across initial and stressed states", () => {
  withDom((stage) => {
    const scenarios = [
      { label: "sleeping-city:initial", app: sleepingCity, ui: { building: "b1" }, extra: [] },
      { label: "sleeping-city:all-asleep", app: sleepingCity, ui: { building: "b0" }, extra: [{ id: "q1", type: "quiet" }] },
      { label: "sleeping-city:wake-oak", app: sleepingCity, ui: { building: "b1" }, extra: [{ id: "q1", type: "quiet" }, { id: "r1", type: "ring", building: "b1" }] },
      { label: "sleeping-city:bay-full", app: sleepingCity, ui: { building: "b3" }, extra: [
        { id: "c0", type: "connect", building: "b3" },
        { id: "c1", type: "connect", building: "b3" },
        { id: "c2", type: "connect", building: "b3" },
        { id: "c3", type: "connect", building: "b3" },
        { id: "r3", type: "ring", building: "b3" },
      ] },
      { label: "save-file:initial", app: saveFile, ui: { mode: "attachment-only" }, extra: [] },
      { label: "save-file:asleep", app: saveFile, ui: { mode: "attachment-only" }, extra: [{ id: "q1", type: "quiet" }] },
      { label: "save-file:hole-and-return", app: saveFile, ui: { mode: "attachment-only" }, extra: [
        { id: "h1", type: "hangup", building: "b1", slot: 1 },
        { id: "h2", type: "hangup", building: "b1", slot: 2 },
        { id: "q1", type: "quiet" },
        { id: "rc1", type: "reconnect", building: "b1", slot: 1 },
        { id: "r1", type: "ring", building: "b1", reason: "read" },
      ] },
      { label: "save-file:with-storage", app: saveFile, ui: { mode: "with-storage" }, extra: [
        { id: "h1", type: "hangup", building: "b1", slot: 1 },
        { id: "q1", type: "quiet" },
        { id: "r1", type: "ring", building: "b1", reason: "read" },
      ] },
    ];

    for (const sc of scenarios) {
      stage.replaceChildren();
      const inst = sc.app.mount(stage, { reducedMotion: true, clock: createControlledClock() });
      inst.show([...seedHibCity(), ...sc.extra], null, sc.ui);
      auditSvgGeometry(sc.label, stage.querySelector("svg"));
      inst.destroy();
    }
  });
});

// --- 4. Prefix equivalence, interrupted movement, reduced motion, and destroy() cleanup ---

const LONG_SEQUENCE = [
  { id: "e01", type: "quiet" },
  { id: "e02", type: "ring", building: "b0", reason: "doorbell" },
  { id: "e03", type: "ring", building: "b0", reason: "doorbell" },
  { id: "e04", type: "hangup", building: "b1", slot: 1 },
  { id: "e05", type: "ring", building: "b1", reason: "read" },
  { id: "e06", type: "connect", building: "b3" },
  { id: "e07", type: "connect", building: "b3" },
  { id: "e08", type: "quiet" },
  { id: "e09", type: "reconnect", building: "b1", slot: 1 },
  { id: "e10", type: "hangup", building: "b1", slot: 2 },
  { id: "e11", type: "quiet" },
  { id: "e12", type: "ring", building: "b1", reason: "read" },
  { id: "e13", type: "hangup", building: "b0", slot: 0 },
  { id: "e14", type: "hangup", building: "b0", slot: 1 },
  { id: "e15", type: "quiet" },
  { id: "e16", type: "ring", building: "b2", reason: "doorbell" },
  { id: "e17", type: "connect", building: "b2" },
  { id: "e18", type: "ring", building: "b2", reason: "doorbell" },
  { id: "e19", type: "reconnect", building: "b1", slot: 2 },
  { id: "e20", type: "hangup", building: "b3", slot: 0 },
  { id: "e21", type: "quiet" },
  { id: "e22", type: "ring", building: "b3", reason: "doorbell" },
  { id: "e23", type: "ring", building: "b1", reason: "read" },
  { id: "e24", type: "quiet" },
];

test("prefix equivalence: jumping equals playing, interrupted movement, and reduced motion", () => {
  const base = seedHibCity();

  for (const [app, ui] of [
    [sleepingCity, { building: "b1" }],
    [saveFile, { mode: "attachment-only" }],
    [saveFile, { mode: "with-storage" }],
  ]) {
    withDom((stage) => {
      const jumpHost = stage.ownerDocument.createElement("div");
      const playHost = stage.ownerDocument.createElement("div");
      const interruptHost = stage.ownerDocument.createElement("div");
      const calmHost = stage.ownerDocument.createElement("div");
      stage.append(jumpHost, playHost, interruptHost, calmHost);

      const playClock = createControlledClock();
      const interruptClock = createControlledClock();
      const calmClock = createControlledClock();

      const jumpInst = app.mount(jumpHost, { reducedMotion: false, clock: createControlledClock() });
      const playInst = app.mount(playHost, { reducedMotion: false, clock: playClock });
      const interruptInst = app.mount(interruptHost, { reducedMotion: false, clock: interruptClock });
      const calmInst = app.mount(calmHost, { reducedMotion: true, clock: calmClock });

      // Initial state
      jumpInst.show(base, null, ui);
      playInst.show(base, null, ui);
      interruptInst.show(base, null, ui);
      calmInst.show(base, null, ui);

      for (let i = 0; i < LONG_SEQUENCE.length; i += 1) {
        const prefix = [...base, ...LONG_SEQUENCE.slice(0, i + 1)];
        const newest = LONG_SEQUENCE[i];

        // 1. Jump directly to finished state
        jumpInst.show(prefix, null, ui);
        const expected = jumpHost.querySelector("svg").innerHTML;

        // 2. Play smoothly to completion
        playInst.show(prefix, newest, ui);
        playClock.drain();
        assert.equal(
          playHost.querySelector("svg").innerHTML,
          expected,
          `${app.slug} prefix ${i + 1}: playing must equal jumping`,
        );

        // 3. Interrupt mid-flight: advance only 120ms, then jump/finish on final step
        interruptInst.show(prefix, newest, ui);
        interruptClock.step(120);
        // Now immediately interrupt with null (jump) to verify mid-flight cancellation lands cleanly
        interruptInst.show(prefix, null, ui);
        assert.equal(interruptClock.pendingCount(), 0, `${app.slug} prefix ${i + 1}: jump must cancel in-flight raf`);
        assert.equal(
          interruptHost.querySelector("svg").innerHTML,
          expected,
          `${app.slug} prefix ${i + 1}: interrupted movement must land on exact finished state`,
        );

        // 4. Reduced motion: completes immediately with zero rafs
        calmInst.show(prefix, newest, ui);
        assert.equal(calmClock.pendingCount(), 0, `${app.slug} prefix ${i + 1}: reduced motion must schedule 0 rafs`);
        assert.equal(
          calmHost.querySelector("svg").innerHTML,
          expected,
          `${app.slug} prefix ${i + 1}: reduced motion must equal jumping`,
        );
      }

      // destroy() cleans up every pending raf and removes svg
      playInst.show([...base, LONG_SEQUENCE[0]], LONG_SEQUENCE[0], ui);
      assert.ok(playClock.pendingCount() > 0, "sanity: animation scheduled a raf");
      playInst.destroy();
      assert.equal(playClock.pendingCount(), 0, "destroy() must cancel pending raf");
      assert.equal(playHost.querySelector("svg"), null, "destroy() must remove svg");
      playInst.show(base, LONG_SEQUENCE[0], ui);
      assert.equal(playClock.pendingCount(), 0, "show() after destroy() must be a no-op");

      jumpInst.destroy();
      interruptInst.destroy();
      calmInst.destroy();
    });
  }
});

// --- 5. Full built offline page integration in jsdom ---

test("real built page: shared hib:city list connects Sleeping city and Save file, reset restores first picture", async () => {
  const p = openBuiltPage("#hib/sleeping-city");
  try {
    await new Promise((r) => setTimeout(r, 15));
    const initialCitySvg = p.$(".app-stage-svg").innerHTML;

    // Switch to Save file and close Phone 2 ("stay"), then sleep, then wake and read
    await p.click(p.row("save-file"));
    assert.equal(p.w.location.hash, "#hib/save-file");
    await p.click(p.button("Close phone 2"));
    await p.click(p.button("Let it get quiet"));
    await p.click(p.button("Wake and read"));

    const status = p.$("[data-study-status]").textContent;
    assert.match(status, /3 of 4 words/);
    assert.doesNotMatch(p.$(".app-stage-svg").innerHTML, />stay</);

    // Switch to Sleeping city: Oak's window 2 is now dark/shuttered with a closed stub
    const countBeforeSwitch = p.w.__studyGallery.getStore().get(HIB_LIST).length;
    await p.click(p.row("sleeping-city"));
    assert.equal(
      p.w.__studyGallery.getStore().get(HIB_LIST).length,
      countBeforeSwitch,
      "switching views adds 0 events",
    );
    assert.ok(
      p.$(".app-stage-svg").innerHTML.includes('stroke-dasharray="2 3"'),
      "closing Phone 2 in save-file darkens and snips Oak's connection in sleeping-city",
    );

    // Reset restores the exact first picture
    await p.click(p.button("Reset"));
    assert.equal(p.$(".app-stage-svg").innerHTML, initialCitySvg);

    assert.deepEqual(p.errors.map((e) => e.detail?.stack ?? e.message), []);
    assert.deepEqual(p.requests, []);
  } finally {
    p.close();
  }
});

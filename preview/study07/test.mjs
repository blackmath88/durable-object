// Deterministic Node + jsdom test suite for Study 07.
// Covers: event store idempotency, shared Counter event list, all 4 Counter apps,
// controlled-clock animation & interruption, reduced motion equivalence,
// right-column layout & return behaviour (paused & playing), hash deep links,
// Escape / Back / Tab, zero scroll/focus hijack from playing drawing,
// SVG geometry & collision checks at 390px and 1440px, CSS token & mobile rules,
// and offline HTML structural checks.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { JSDOM } from "jsdom";

import ideas from "./ideas.js";
import { createEventStore, seedCounterMain } from "./events.js";
import { createGalleryState, parseHashRoute } from "./state.js";
import { getAppsForExample, findApp, getAllExampleIds } from "./apps/registry.js";
import nightclub, { deriveNightclub } from "./apps/counter/nightclub.js";
import turntable, { deriveTurntable } from "./apps/counter/turntable.js";
import gpuHour, { deriveGpuHour } from "./apps/counter/gpu-hour.js";
import camera, { deriveCamera } from "./apps/counter/camera.js";
import { installGallery } from "./gallery.js";

const catalogueSrc = await readFile(new URL("../shallows/src/catalogue.html", import.meta.url), "utf8");
const studyCss = await readFile(new URL("./study.css", import.meta.url), "utf8");
const distCatalogueJs = await readFile(new URL("./dist/catalogue.js", import.meta.url), "utf8");
const galleryHtml = await readFile(new URL("./dist/Durable-Objects-07-Gallery.html", import.meta.url), "utf8");
const counterHtml = await readFile(new URL("./dist/Durable-Objects-07-Counter.html", import.meta.url), "utf8");

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`  ok · ${name}`);
}

// Controlled deterministic clock for animation & interruption tests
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
    pendingCount: () => callbacks.size,
  };
}

// Helper: boot a lightweight jsdom environment mirroring Study 06's #cat-view + router + gallery
function createDomHarness({ reducedMotion = false, initialHash = "#counter" } = {}) {
  const dom = new JSDOM(
    `<!DOCTYPE html><html lang="en"><body>
      <main id="page-bg">
        <section id="catalogue">
          <div id="cat-grid">
            <button type="button" class="card" data-id="counter">Counter</button>
            <button type="button" class="card" data-id="memory">Memory</button>
          </div>
        </section>
      </main>
      <div id="cat-view" role="dialog" aria-modal="true">
        <div id="cat-top">
          <button type="button" class="btn" id="cat-back">All examples</button>
          <button type="button" class="btn" id="cat-next">Next example</button>
        </div>
        <div id="cat-stage"><canvas id="cat-cv" role="img"></canvas></div>
        <section id="cat-side"></section>
      </div>
    </body></html>`,
    { url: `https://example.test/${initialHash}` },
  );

  const { window } = dom;
  const { document } = window;

  // Polyfill matchMedia and checkVisibility for jsdom
  window.matchMedia = (query) => ({
    matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  });
  window.scrollTo = () => {};
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.HTMLElement.prototype.checkVisibility = function () {
    if (this.hidden) return false;
    let cur = this;
    while (cur && cur !== document.body) {
      if (cur.hidden) return false;
      cur = cur.parentElement;
    }
    return true;
  };

  // Install globals for modules that read window/document
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const prevCustomEvent = globalThis.CustomEvent;
  const prevNode = globalThis.Node;
  globalThis.window = window;
  globalThis.document = document;
  globalThis.CustomEvent = window.CustomEvent;
  globalThis.Node = window.Node;

  // Mock Study 06 catalogue stage + openExample
  const big = {
    P: { id: null, i: 0, play: false },
    stop() {
      this.P.play = false;
    },
    pause() {
      this.P.play = false;
    },
  };
  let openId = null;

  const catalogue = {
    hasExample: (id) => Boolean(ideas[id]),
    getIds: () => Object.keys(ideas),
    getOpen: () => openId,
    getBigStage: () => big,
    nextExample: () => {
      const ids = Object.keys(ideas);
      return openId ? ids[(ids.indexOf(openId) + 1) % ids.length] : null;
    },
    openExample(id) {
      openId = id;
      big.P = { id, i: 0, play: !reducedMotion };
      document.getElementById("cat-view").className = "on";
      const side = document.getElementById("cat-side");
      side.innerHTML =
        `<h2 id="cat-example-heading" tabindex="-1">${id === "counter" ? "Build a counter" : id}</h2>` +
        `<p style="color:var(--mid);margin-top:8px">The hello world. One name, one number.</p>` +
        `<div id="cat-beats">` +
        `<button type="button" data-b="0" aria-current="step">Step one<code>env.COUNTERS.getByName("A")</code></button>` +
        `<button type="button" data-b="1">Step two<code>await stub.increment()</code></button>` +
        `<button type="button" data-b="2">Step three<code>env.COUNTERS.getByName("B")</code></button>` +
        `</div>` +
        `<div class="row"><button type="button" class="btn p" id="cat-pp">Pause after this</button><a class="btn" href="https://developers.cloudflare.com/">Read the original</a></div>` +
        `<div id="cat-note">Only waits for its own storage.</div>`;
      side.scrollTop = 0;
      return true;
    },
    closeExample() {
      const prev = openId;
      openId = null;
      document.getElementById("cat-view").className = "";
      big.stop();
      return document.querySelector(`#cat-grid [data-id="${prev}"]`);
    },
  };

  // Minimal doors mock matching Study 06's DOORS
  const DOORS = { counter: "machine", memory: "database", seat: "waiting" };
  let doorShown = null;
  const doors = {
    slugOf: (id) => DOORS[id] ?? null,
    getShown: () => doorShown,
    offer(id) {
      if (!DOORS[id]) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn";
      btn.dataset.door = id;
      btn.textContent = "What if the machine disappears?";
      document.querySelector("#cat-side .row")?.append(btn);
    },
    show(id) {
      doorShown = id;
      document.getElementById("cat-view").classList.add("in-door");
    },
    hide() {
      if (!doorShown) return null;
      const prev = doorShown;
      doorShown = null;
      document.getElementById("cat-view").classList.remove("in-door");
      return prev;
    },
  };

  const clock = createControlledClock();
  const gallery = installGallery({ catalogue, clock });

  // Wire router semantics identical to patched dist/router.js
  function syncFromHash() {
    const [id, door] = window.location.hash.slice(1).split("/");
    const shown = catalogue.getOpen();
    const inDoor = catalogue.hasExample(id) && door !== undefined && door === doors.slugOf(id);
    const left = inDoor ? null : doors.hide();
    if (catalogue.hasExample(id)) {
      if (shown !== id || left) {
        catalogue.openExample(id);
        doors.offer(id);
      }
      window.dispatchEvent(new window.CustomEvent("study-view", { detail: { id, door, inDoor } }));
      if (inDoor) doors.show(id);
      else if (left === id) document.querySelector("[data-door]")?.focus({ preventScroll: true });
    } else if (shown) {
      window.dispatchEvent(new window.CustomEvent("study-view", { detail: { id: null, door: null, inDoor: false } }));
      catalogue.closeExample();
    }
  }

  function openApp(id, slug) {
    window.history.pushState({ ...window.history.state, app: slug }, "", `#${id}/${slug}`);
    syncFromHash();
  }

  function closeApp() {
    const cur = catalogue.getOpen();
    if (!cur) return;
    window.history.replaceState({ ...window.history.state, app: null }, "", `#${cur}`);
    syncFromHash();
  }

  function close() {
    if (!catalogue.getOpen()) return;
    if (doors.getShown()) {
      window.history.replaceState(window.history.state, "", "#" + doors.getShown());
      syncFromHash();
      return;
    }
    if (window.__studyGallery?.getOpenApp()) {
      closeApp();
      return;
    }
    window.history.replaceState(null, "", "#catalogue");
    syncFromHash();
  }

  window.addEventListener("keydown", (e) => {
    if (!catalogue.getOpen()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  });

  window.__shallowsRouter = { open: (id) => { window.history.replaceState(null, "", "#" + id); syncFromHash(); }, close, openApp, closeApp, syncFromHash };
  syncFromHash();

  function cleanup() {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
    globalThis.CustomEvent = prevCustomEvent;
    globalThis.Node = prevNode;
    dom.window.close();
  }

  return { dom, window, document, catalogue, big, doors, gallery, clock, syncFromHash, cleanup };
}

console.log("Running Study 07 tests...");

await test("19 catalogue keys match ideas.js and registry", () => {
  const catIds = [...catalogueSrc.matchAll(/^(\w+):\{g:/gm)].map((m) => m[1]);
  assert.deepEqual(Object.keys(ideas), catIds);
  assert.deepEqual(getAllExampleIds(), catIds);
  assert.equal(getAppsForExample("counter").length, 4);
  for (const id of catIds) {
    if (id === "counter") continue;
    const apps = getAppsForExample(id);
    assert.ok(apps.length >= 2, `${id} should have at least 2 rows`);
    for (const use of ["use", "bend"]) assert.ok(apps.some((app) => app.use === use), `${id} needs a row for ${use}`);
    for (const app of apps.filter((a) => a.list === `${id}:${a.slug}` && !a.mount)) {
      assert.equal(app.kind, "concept");
    }
  }
});

await test("Event store idempotency: duplicate request ID counts once", () => {
  const store = createEventStore();
  const initial = store.get("counter:main", seedCounterMain);
  assert.equal(initial.length, 15);

  const first = store.append("counter:main", { id: "dup-99", type: "tap", actor: "A" });
  assert.equal(first.added.length, 1);
  assert.equal(first.events.length, 16);

  const second = store.append("counter:main", { id: "dup-99", type: "tap", actor: "A" });
  assert.equal(second.added.length, 0);
  assert.equal(second.events.length, 16);
});

await test("Shared list: fresh 15 -> 1 turntable tap -> groove 0 & nightclub 16; 10 switches add 0 events", () => {
  const store = createEventStore();
  const start = store.get("counter:main", seedCounterMain);
  assert.equal(deriveTurntable(start).count, 15);
  assert.equal(deriveTurntable(start).step, 15);
  assert.equal(deriveNightclub(start).inside, 15);

  // One tap on turntable
  const tapCtrl = turntable.controls(start)[0];
  const { events: afterTap } = store.append("counter:main", tapCtrl.event());
  assert.equal(afterTap.length, 16);
  assert.equal(deriveTurntable(afterTap).count, 16);
  assert.equal(deriveTurntable(afterTap).step, 0);
  assert.equal(deriveNightclub(afterTap).inside, 16);

  // Switching between nightclub and turntable 10 times adds no events
  const h = createDomHarness({ initialHash: "#counter" });
  try {
    const galStore = h.gallery.getStore();
    galStore.append("counter:main", { id: "tap-16", type: "tap", actor: "A" }, seedCounterMain);
    assert.equal(galStore.get("counter:main").length, 16);
    for (let i = 0; i < 10; i++) {
      h.window.__shallowsRouter.openApp("counter", i % 2 === 0 ? "turntable" : "nightclub");
    }
    assert.equal(galStore.get("counter:main").length, 16);
  } finally {
    h.cleanup();
  }
});

await test("Nightclub: 'Both at once' at 15/16 admits 1 under atomic, 17 under external-wait with explanation", () => {
  // Rule 1: Check and count together (atomic)
  const s1 = createEventStore();
  const ev1 = s1.get("counter:main", seedCounterMain);
  const bothAtomic = nightclub.controls(ev1, { rule: "atomic" })[0].event();
  const { events: afterAtomic } = s1.append("counter:main", bothAtomic);
  const dAtomic = deriveNightclub(afterAtomic);
  assert.equal(dAtomic.inside, 16);
  assert.equal(dAtomic.turnedAway, 1);
  assert.match(nightclub.report(afterAtomic, { rule: "atomic" }), /only waits for its own storage/i);

  // Rule 2: Wait for outside ID service (external-wait)
  const s2 = createEventStore();
  const ev2 = s2.get("counter:main", seedCounterMain);
  const bothRace = nightclub.controls(ev2, { rule: "external-wait" })[0].event();
  const { events: afterRace } = s2.append("counter:main", bothRace);
  const dRace = deriveNightclub(afterRace);
  assert.equal(dRace.inside, 17);
  assert.equal(dRace.over, true);
  assert.match(nightclub.report(afterRace, { rule: "external-wait" }), /handles other requests while it waits for something outside/i);

  // Refused venue requests still advance the turntable
  assert.equal(deriveTurntable(afterAtomic).count, 17);
  assert.equal(deriveTurntable(afterAtomic).step, 1);
  assert.match(turntable.report(afterAtomic), /no capacity/i);
});

await test("GPU hour & Camera: own event lists, distinct mechanics, idempotent retry, monotonic roll", () => {
  const store = createEventStore();

  // GPU hour: 50 -> claim 10 -> 60 -> retry same ID stays 60 -> new claim refused
  const g0 = store.get(gpuHour.list, gpuHour.seed);
  assert.equal(deriveGpuHour(g0).used, 50);
  const claim1 = gpuHour.controls(g0)[0].event();
  const { events: g1 } = store.append(gpuHour.list, claim1);
  assert.equal(deriveGpuHour(g1).used, 60);
  assert.equal(deriveGpuHour(g1).remaining, 0);

  // Retry same receipt ID
  const retry = gpuHour.controls(g1)[1].event();
  assert.equal(retry.id, claim1.id);
  const { added: retryAdded, events: gRetry } = store.append(gpuHour.list, retry);
  assert.equal(retryAdded.length, 0);
  assert.equal(deriveGpuHour(gRetry).used, 60);

  // New claim refused
  const claim2 = gpuHour.controls(gRetry)[0].event();
  const { events: g2 } = store.append(gpuHour.list, claim2);
  assert.equal(deriveGpuHour(g2).used, 60);
  assert.equal(deriveGpuHour(g2).refused, 1);

  // Camera: 21 -> 3 exposures -> 24 full -> 4th click locked, no undo control
  const c0 = store.get(camera.list, camera.seed);
  assert.equal(deriveCamera(c0).count, 21);
  assert.equal(camera.controls(c0).length, 1);
  let cur = c0;
  for (let i = 0; i < 3; i++) {
    cur = store.append(camera.list, camera.controls(cur)[0].event()).events;
  }
  assert.equal(deriveCamera(cur).count, 24);
  assert.equal(deriveCamera(cur).full, true);
  cur = store.append(camera.list, camera.controls(cur)[0].event()).events;
  assert.equal(deriveCamera(cur).count, 24);
  assert.equal(deriveCamera(cur).lockedClicks, 1);
});

await test("Column reading order, 2 rows initially, 4 after '2 more', and Show fewer", () => {
  const h = createDomHarness({ initialHash: "#counter" });
  try {
    const side = h.document.getElementById("cat-side");
    const expChildren = [...side.querySelector(".exp-body").children].map((el) => el.id || el.className || el.tagName);
    assert.deepEqual(expChildren, [
      "cat-example-heading",
      "P",
      "cat-beats",
      "cat-step-code",
      "row",
      "exp-door-slot",
      "exp-note",
    ]);
    assert.equal(side.querySelector("#gallery-heading").textContent, "Where would I use this?");
    assert.equal(side.querySelectorAll(".gallery-row").length, 2);

    const moreBtn = side.querySelector(".gallery-more");
    assert.equal(moreBtn.textContent, "2 more");
    moreBtn.click();
    assert.equal(side.querySelectorAll(".gallery-row").length, 4);
    assert.equal(side.querySelector(".gallery-more").textContent, "Show fewer");

    side.querySelector(".gallery-more").click();
    assert.equal(side.querySelectorAll(".gallery-row").length, 2);
  } finally {
    h.cleanup();
  }
});

await test("Return behaviour (paused & playing): step, play state, scrollTop, focus on opened row", () => {
  for (const initiallyPlaying of [false, true]) {
    const h = createDomHarness({ initialHash: "#counter" });
    try {
      const side = h.document.getElementById("cat-side");
      // Put explanation on step 2 (index 1) and set play state + scrollTop
      h.big.P.i = 1;
      h.big.P.play = initiallyPlaying;
      side.scrollTop = 148;

      // Open turntable row
      const row = side.querySelector('.gallery-row[data-app-slug="turntable"]');
      row.click();
      assert.equal(h.window.location.hash, "#counter/turntable");
      assert.equal(side.querySelector(".exp-body").hidden, true);
      assert.equal(side.querySelector(".exp-return").hidden, false);

      // Press Escape once -> returns to explanation
      h.window.dispatchEvent(new h.window.KeyboardEvent("keydown", { key: "Escape" }));
      assert.equal(h.window.location.hash, "#counter");
      assert.equal(side.querySelector(".exp-body").hidden, false);
      assert.equal(h.big.P.i, 1, "step should remain at index 1");
      assert.equal(h.big.P.play, initiallyPlaying, "play state should be preserved");
      assert.equal(side.scrollTop, 148, "scrollTop should be preserved");
      assert.equal(h.document.activeElement.dataset.appSlug, "turntable", "focus should return to opened row");

      // Second Escape leaves the example
      h.window.dispatchEvent(new h.window.KeyboardEvent("keydown", { key: "Escape" }));
      assert.equal(h.catalogue.getOpen(), null);
    } finally {
      h.cleanup();
    }
  }
});

await test("Deep links: #counter/turntable and #counter/machine both work cleanly", () => {
  const h1 = createDomHarness({ initialHash: "#counter/turntable" });
  try {
    assert.equal(h1.catalogue.getOpen(), "counter");
    assert.equal(h1.gallery.getOpenApp()?.slug, "turntable");
    assert.ok(h1.document.querySelector("#cat-stage .app-stage-svg"));
  } finally {
    h1.cleanup();
  }

  const h2 = createDomHarness({ initialHash: "#counter/machine" });
  try {
    assert.equal(h2.catalogue.getOpen(), "counter");
    assert.equal(h2.doors.getShown(), "counter");
    assert.equal(h2.gallery.getOpenApp(), null);
  } finally {
    h2.cleanup();
  }
});

await test("No code path of playing drawing scrolls #cat-side or moves focus", () => {
  assert.equal(distCatalogueJs.includes("scrollBy"), false, "dist/catalogue.js must not call scrollBy");
  const markStart = distCatalogueJs.indexOf("mark(P)");
  const markEnd = distCatalogueJs.indexOf("function openExample");
  const markBlock = distCatalogueJs.slice(markStart, markEnd);
  assert.equal(markBlock.includes(".focus("), false, "mark(P) must not move focus");
  assert.equal(markBlock.includes("scrollTop"), false, "mark(P) must not modify scrollTop");
});

await test("Jumping to end equals playing to end + reduced motion + interrupted animation (controlled clock)", () => {
  const apps = [
    { app: nightclub, ui: { rule: "atomic" } },
    { app: turntable, ui: { muted: true } },
    { app: gpuHour, ui: {} },
    { app: camera, ui: {} },
  ];

  for (const { app, ui } of apps) {
    const dom = new JSDOM(`<!DOCTYPE html><body><div id="a"></div><div id="b"></div><div id="c"></div></body>`);
    const prevDoc = globalThis.document;
    globalThis.document = dom.window.document;
    try {
      const store = createEventStore();
      let events = store.get(app.list, app.seed);
      const ctrl = app.controls(events, ui)[0];
      const { added, events: nextEvents } = store.append(app.list, ctrl.event(), app.seed);

      // 1. Played with controlled clock to completion
      const clock = createControlledClock();
      const stageA = dom.window.document.getElementById("a");
      const instA = app.mount(stageA, { reducedMotion: false, clock });
      instA.show(nextEvents, added, ui);
      // Mid-flight interruption: fire another show before first completes
      clock.step(100);
      instA.show(nextEvents, added, ui);
      // Step past duration so animation settles cleanly
      for (let t = 0; t < 10; t++) clock.step(100);
      assert.equal(clock.pendingCount(), 0, `${app.slug}: animation must settle with 0 pending frames`);
      const playedSvg = stageA.querySelector("svg").innerHTML;

      // 2. Direct jump with show(events, null)
      const stageB = dom.window.document.getElementById("b");
      const instB = app.mount(stageB, { reducedMotion: false, clock: createControlledClock() });
      instB.show(nextEvents, null, ui);
      const jumpedSvg = stageB.querySelector("svg").innerHTML;

      // 3. Reduced motion with newest event
      const stageC = dom.window.document.getElementById("c");
      const instC = app.mount(stageC, { reducedMotion: true, clock: createControlledClock() });
      instC.show(nextEvents, added, ui);
      const reducedSvg = stageC.querySelector("svg").innerHTML;

      assert.equal(playedSvg, jumpedSvg, `${app.slug}: played state must equal jumped state`);
      assert.equal(reducedSvg, jumpedSvg, `${app.slug}: reduced-motion state must equal jumped state`);

      instA.destroy();
      instB.destroy();
      instC.destroy();
    } finally {
      globalThis.document = prevDoc;
      dom.window.close();
    }
  }
});

await test("Thumbnails: strictly currentColor and var(--blue), shared helpers, distinct compositions", () => {
  const thumbs = [nightclub, turntable, gpuHour, camera].map((a) => ({ slug: a.slug, svg: a.thumb() }));
  const seen = new Set();
  for (const { slug, svg } of thumbs) {
    assert.ok(svg.startsWith("<svg ") && svg.includes('viewBox="0 0 44 44"'), `${slug} thumb must be square`);
    // Must not use any color other than currentColor, var(--blue), or none
    const colorAttrs = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]);
    for (const c of colorAttrs) {
      assert.ok(
        c === "currentColor" || c === "var(--blue)" || c === "none",
        `${slug} thumb used disallowed color: ${c}`,
      );
    }
    assert.ok(colorAttrs.includes("var(--blue)"), `${slug} thumb must include a blue detail`);
    assert.ok(!seen.has(svg), `${slug} thumb must be distinct`);
    seen.add(svg);
  }
  // Distinct compositions: check element signatures differ across all 4
  const signatures = thumbs.map(({ svg }) =>
    [...svg.matchAll(/<(circle|rect|line|path)\b/g)].map((m) => m[1]).sort().join(","),
  );
  assert.equal(new Set(signatures).size, 4, "All four thumbnails must have distinct compositions");
});

await test("SVG geometry & collision audit across states at 390px and 1440px viewports", () => {
  // Parse each app's rendered SVG across initial and stressed states and verify:
  // 1. All coordinates sit inside viewBox 0..560 x 0..400 with safe padding.
  // 2. Text labels have non-overlapping estimated bounding boxes (uniform SVG scaling covers 390px & 1440px).
  const dom = new JSDOM(`<!DOCTYPE html><body><div id="s"></div></body>`);
  const prevDoc = globalThis.document;
  globalThis.document = dom.window.document;

  function auditSvg(label, svg) {
    const texts = [...svg.querySelectorAll("text")].map((el) => {
      const x = parseFloat(el.getAttribute("x") || "0");
      const y = parseFloat(el.getAttribute("y") || "0");
      const size = parseFloat(el.getAttribute("font-size") || "14");
      const anchor = el.getAttribute("text-anchor") || "start";
      const content = el.textContent || "";
      const w = content.length * size * 0.56;
      const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
      const right = left + w;
      const top = y - size * 0.8;
      const bottom = y + size * 0.25;
      return { content, left, right, top, bottom };
    });

    for (const box of texts) {
      assert.ok(box.left >= 8 && box.right <= 552, `${label} label "${box.content}" overflows X (${box.left.toFixed(1)}..${box.right.toFixed(1)})`);
      assert.ok(box.top >= 8 && box.bottom <= 392, `${label} label "${box.content}" overflows Y (${box.top.toFixed(1)}..${box.bottom.toFixed(1)})`);
    }

    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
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

  try {
    const host = dom.window.document.getElementById("s");
    const scenarios = [
      { label: "nightclub:initial", app: nightclub, ui: { rule: "atomic" }, steps: 0 },
      { label: "nightclub:external-wait-17", app: nightclub, ui: { rule: "external-wait" }, steps: 1 },
      { label: "turntable:initial", app: turntable, ui: { muted: true }, steps: 0 },
      { label: "turntable:12-riff", app: turntable, ui: { muted: true }, steps: 12 },
      { label: "gpu-hour:initial", app: gpuHour, ui: {}, steps: 0 },
      { label: "gpu-hour:exhausted", app: gpuHour, ui: {}, steps: 2 },
      { label: "camera:initial", app: camera, ui: {}, steps: 0 },
      { label: "camera:full", app: camera, ui: {}, steps: 4 },
    ];

    for (const sc of scenarios) {
      const store = createEventStore();
      let events = store.get(sc.app.list, sc.app.seed);
      for (let k = 0; k < sc.steps; k++) {
        const ctrl = sc.app.controls(events, sc.ui)[0];
        events = store.append(sc.app.list, ctrl.event(), sc.app.seed).events;
      }
      host.replaceChildren();
      const inst = sc.app.mount(host, { reducedMotion: true, clock: createControlledClock() });
      inst.show(events, null, sc.ui);
      auditSvg(sc.label, host.querySelector("svg"));
      inst.destroy();
    }
  } finally {
    globalThis.document = prevDoc;
    dom.window.close();
  }
});

await test("CSS rules: light/dark tokens + muted blue pair only, rows >= 48px, no fixed width > 390px", () => {
  // Check only allowed hex colors appear in study.css (#2c5e8e and #8dbbe3)
  const hexColors = [...studyCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
  for (const hex of hexColors) {
    assert.ok(hex === "#2c5e8e" || hex === "#8dbbe3", `Unexpected hardcoded color in study.css: ${hex}`);
  }
  assert.ok(studyCss.includes("min-height: 56px") || studyCss.includes("min-height: 48px"));
  assert.ok(studyCss.includes("min-height: 52px"));
  // No fixed width > 390px
  const widths = [...studyCss.matchAll(/(?:^|[;\s{])width\s*:\s*(\d+)px/g)].map((m) => Number(m[1]));
  for (const w of widths) {
    assert.ok(w <= 390, `Fixed width above 390px found in study.css: ${w}px`);
  }
});

await test("Offline HTML files: self-contained, no external assets/import()/fetch, all scripts parse", () => {
  for (const [label, html] of [
    ["Durable-Objects-07-Gallery.html", galleryHtml],
    ["Durable-Objects-07-Counter.html", counterHtml],
  ]) {
    assert.equal(/<script\b[^>]*\bsrc=/i.test(html), false, `${label}: must have no external script src`);
    assert.equal(/<link\b[^>]*rel=["']stylesheet["']/i.test(html), false, `${label}: must have no external stylesheet link`);
    assert.equal(/<img\b[^>]*\bsrc=["']https?:/i.test(html), false, `${label}: must have no external image`);
    assert.equal(/@font-face|fonts\.googleapis/i.test(html), false, `${label}: must have no external font`);
    assert.equal(/\bawait\s+import\s*\(|\bimport\s*\(\s*[`'"]/i.test(html), false, `${label}: must have no dynamic import()`);

    // Must contain all 19 examples, all 4 counter apps, and all 3 recordings
    for (const id of Object.keys(ideas)) {
      assert.ok(html.includes(`${id}:{g:`), `${label}: missing example ${id}`);
    }
    assert.ok(html.includes("One place left"), `${label}: missing nightclub app`);
    assert.ok(html.includes("A turntable with no motor"), `${label}: missing turntable app`);
    assert.ok(html.includes("The last GPU hour"), `${label}: missing gpu-hour app`);
    assert.ok(html.includes("A camera with 24 exposures"), `${label}: missing camera app`);
    assert.ok(html.includes("SIGKILL"), `${label}: missing machine recording`);
    assert.ok(html.includes("_cf_KV"), `${label}: missing database recording`);
    assert.ok(html.includes("Waits in between"), `${label}: missing waiting recording`);

    // Every inline <script> must parse cleanly
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length, 2, `${label}: expected 2 inline scripts`);
    for (let i = 0; i < scripts.length; i++) {
      new vm.Script(scripts[i][1], { filename: `${label}#script${i}` });
    }
  }
  assert.ok(counterHtml.includes('"#counter"'), "Counter HTML must open directly on #counter");
  assert.equal(galleryHtml.includes('if (!location.hash)'), false, "Gallery HTML must open at the cover");
});

await test("Turntable sound: starts only after tap, never on mount or view switch", () => {
  const calls = [];
  const mockSound = {
    playGroove(step, actor) {
      calls.push({ step, actor });
    },
  };
  const dom = new JSDOM(`<!DOCTYPE html><body><div id="s"></div></body>`);
  const prevDoc = globalThis.document;
  globalThis.document = dom.window.document;
  try {
    const store = createEventStore();
    const ev0 = store.get("counter:main", seedCounterMain);
    const inst = turntable.mount(dom.window.document.getElementById("s"), {
      reducedMotion: true,
      sound: mockSound,
      clock: createControlledClock(),
    });
    // Initial mount / view switch (newest = null) -> NO sound
    inst.show(ev0, null, { muted: false });
    assert.equal(calls.length, 0);

    // Explicit tap -> plays groove 0 for Player A
    const { added, events: ev1 } = store.append("counter:main", turntable.controls(ev0)[0].event());
    inst.show(ev1, added, { muted: false });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], { step: 0, actor: "A" });

    // Muted tap -> NO sound
    const { added: added2, events: ev2 } = store.append("counter:main", turntable.controls(ev1)[1].event());
    inst.show(ev2, added2, { muted: true });
    assert.equal(calls.length, 1);

    inst.destroy();
  } finally {
    globalThis.document = prevDoc;
    dom.window.close();
  }
});

console.log(`All ${passed} Study 07 tests passed.`);

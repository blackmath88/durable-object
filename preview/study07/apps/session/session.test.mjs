import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import { installGallery } from "../../gallery.js";
import workshop, { deriveWorkshop, drawWorkshop, workshopView } from "./workshop.js";
import camera, { deriveRelayCamera, drawRelayCamera, relayCameraView } from "./relay-camera.js";

function play(app, store = createEventStore()) {
  const events = () => store.get(app.list, app.seed);
  const send = (event) => store.append(app.list, event, app.seed);
  return {
    events, send, reset: () => store.reset(app.list, app.seed),
    press(label) {
      const control = app.controls(events()).find((c) => c.label === label);
      assert.ok(control && !control.disabled, `available control: ${label}`);
      return send(control.event());
    },
  };
}

test("the job keeps going with both watchers absent; the phone reads the exact recorded list and next line", () => {
  const p = play(workshop);
  p.press("Close the laptop");
  p.press("Let it work on");
  p.press("Let it work on");
  const dark = workshopView(p.events());
  assert.deepEqual(dark.watchers, { laptop: null, phone: null });
  assert.deepEqual(dark.saved.map((r) => r.text), ["Read the brief", "Make the edit"]);
  p.press("Open the phone");
  const open = workshopView(p.events());
  assert.deepEqual(open.watchers.phone, dark.saved);
  assert.deepEqual(open.rows, dark.rows);
  assert.match(open.report, /Check the result/);
  p.press("Let it work on");
  const updated = workshopView(p.events());
  assert.deepEqual(updated.watchers.phone, updated.saved);
  assert.deepEqual(updated.saved.slice(0, 2), dark.saved);
});

test("replacement restarts only the unfinished step; late and duplicate receipts cannot change the finished list", () => {
  const p = play(workshop);
  p.press("Let it work on");
  const before = workshopView(p.events());
  const lost = workshop.controls(p.events())[0].event();
  p.press("Lose the machine");
  assert.deepEqual(workshopView(p.events()).saved, before.saved);
  assert.deepEqual(workshopView(p.events()).rows, before.rows);
  const restart = workshop.controls(p.events())[0].event();
  assert.equal(restart.step, lost.step);
  assert.notEqual(restart.machine, lost.machine);
  assert.notEqual(restart.id, lost.id);
  const recorded = p.press("Let it work on").added[0];
  const after = deriveWorkshop(p.events()).saved;
  assert.deepEqual(p.press("Send the lost machine’s receipt").added, [lost]);
  assert.deepEqual(deriveWorkshop(p.events()).saved, after);
  assert.match(workshop.report(p.events()), /late receipt changes nothing/);
  assert.equal(p.press("Send the last receipt again").added.length, 0);
  assert.equal(p.send(lost).added.length, 0);
  p.press("Let it work on");
  p.press("Let it work on");
  const finished = p.events();
  assert.equal(p.send(recorded).added.length, 0);
  p.send({ ...lost, id: "another-late-delivery" });
  const job = deriveWorkshop(p.events());
  assert.deepEqual(job.saved, deriveWorkshop(finished).saved);
  assert.deepEqual(job.saved.map((r) => r.step), [0, 1, 2, 3]);
  assert.deepEqual(job.saved.map((r) => r.machine), [1, 2, 2, 2]);
  p.press("Close the laptop");
  assert.match(workshop.report(p.events()), /finished list stays put/);
  assert.deepEqual(deriveWorkshop(p.events()).saved, job.saved);
});

test("stale, skipped and forged repeated receipts cannot get ahead of the plan", () => {
  const p = play(workshop);
  const old = workshop.controls(p.events())[0].event();
  p.press("Lose the machine");
  p.send(old);
  p.send({ type: "receipt", id: "ahead", step: 1, machine: 2 });
  assert.equal(deriveWorkshop(p.events()).saved.length, 0);
  const { added: [record] } = p.press("Let it work on");
  const events = p.events();
  assert.deepEqual(deriveWorkshop([...events, { ...record, step: 1 }]), deriveWorkshop(events));
  assert.deepEqual(deriveWorkshop(p.reset()), deriveWorkshop([]));
});

test("all three original devices can leave before doing any work, and only one shutter release counts", () => {
  const p = play(camera);
  const originals = deriveRelayCamera([]).jobs.map((j) => j.device.id);
  const phases = [relayCameraView([]).phase];
  const performers = [];
  for (const [i, label] of ["Frame the shot", "Release the shutter", "Develop the photo"].entries()) {
    const obsolete = camera.controls(p.events())[0].event();
    p.press("Disconnect the device");
    const paused = relayCameraView(p.events());
    assert.equal(paused.phase, phases.at(-1));
    assert.equal(paused.next, i);
    p.send(obsolete);
    assert.equal(deriveRelayCamera(p.events()).next, i);
    p.press("Let another take over");
    p.send(obsolete);
    assert.equal(deriveRelayCamera(p.events()).next, i);
    p.press(label);
    const s = relayCameraView(p.events());
    performers.push(s.jobs[i].doneBy);
    phases.push(s.phase);
    if (i === 1) {
      p.press("Try a second release");
      const refused = relayCameraView(p.events());
      assert.equal(refused.next, 2);
      assert.equal(refused.exposure, s.exposure);
      assert.equal(refused.phase, s.phase);
      assert.equal(refused.photoRef, s.photoRef);
      assert.match(refused.report, /already been exposed/);
    }
  }
  assert.equal(new Set(performers).size, 3);
  assert.ok(performers.every((id) => !originals.includes(id)));
  assert.equal(new Set(phases).size, 4);
  const done = deriveRelayCamera(p.events());
  p.press("Try the shutter again");
  const refused = deriveRelayCamera(p.events());
  assert.equal(refused.photoRef, "object-storage/shot/print");
  assert.deepEqual({ ...refused, last: done.last }, done);
  assert.deepEqual(deriveRelayCamera(p.reset()), deriveRelayCamera([]));
});

test("the named lists are independent and duplicate transport IDs are ignored in direct replay too", () => {
  const store = createEventStore();
  const job = play(workshop, store);
  const shot = play(camera, store);
  const ev = { id: "same-message-id", type: "do", job: 0, device: "device-0-0" };
  shot.send(ev);
  job.send({ id: ev.id, type: "laptop" });
  assert.equal(deriveWorkshop(job.events()).laptop, false);
  assert.equal(deriveRelayCamera(shot.events()).next, 1);
  assert.equal(shot.send({ ...ev, job: 1, device: "device-1-0" }).added.length, 0);
  assert.deepEqual(deriveRelayCamera([...shot.events(), { ...ev, job: 1, device: "device-1-0" }]),
    deriveRelayCamera(shot.events()));
  job.reset();
  assert.equal(deriveRelayCamera(shot.events()).next, 1);
});

function manualClock() {
  let now = 0, id = 0;
  const pending = new Map();
  return {
    now: () => now,
    raf: (f) => { pending.set(++id, f); return id; },
    cancelRaf: (id) => pending.delete(id),
    queued: () => pending.size,
    snapshot: () => [...pending.values()],
    step(ms) {
      now += ms;
      const callbacks = [...pending.values()];
      pending.clear();
      for (const f of callbacks) f(now);
    },
  };
}

for (const app of [workshop, camera]) {
  test(`${app.slug}: every prefix of a fixed 180-event walk settles to the same SVG`, () => {
    const { window } = new JSDOM("<main><div></div><div></div></main>");
    const [stage, still] = window.document.querySelectorAll("div");
    const clock = manualClock();
    const sound = new Proxy({}, { get: () => () => assert.fail("sessions have no sound") });
    const live = app.mount(stage, { clock, sound });
    const jump = app.mount(still, { reducedMotion: true, clock, sound });
    let bits = 0xdeca91, effects = 0, interrupts = 0;
    const next = () => {
      bits ^= bits << 13; bits ^= bits >>> 17; bits ^= bits << 5;
      return bits >>> 0;
    };
    const events = [];
    try {
      live.show(events, null);
      jump.show(events, null);
      assert.equal(stage.innerHTML, still.innerHTML);
      for (let i = 0; i < 180; i++) {
        const enabled = app.controls(events).filter((c) => !c.disabled);
        const primary = enabled.find((c) => c.primary);
        const others = enabled.filter((c) => !c.primary);
        // Hold steps open for more churn rather than finishing at the start of the walk.
        const milestone = (app === workshop ? [30, 75, 120, 161] : [35, 92, 145]).includes(i);
        const setup = app === camera && [34, 91, 144].includes(i);
        const control = milestone ? primary ?? others[0] : others[next() % others.length] ?? primary;
        const raw = setup
          ? primary?.label === "Let another take over" ? primary.event() : { type: "idle" }
          : control.event();
        const event = !milestone && !setup && events.length && next() % 6 === 0
          ? { ...events[next() % events.length] }
          : { id: `walk-${i}`, ...raw };
        events.push(event);
        live.show(events, [event]);
        const inMotion = clock.queued() > 0;
        jump.show(events, [event]); // Even an explicit action cannot animate in reduced motion.
        assert.equal(still.querySelector("[data-session-motion]"), null);
        if (inMotion) {
          effects++;
          clock.step(83);
          assert.ok(stage.querySelector("[data-session-motion]"));
          if (next() % 3 === 0) {
            interrupts++;
            const stale = clock.snapshot();
            live.show(events, null);
            stale.forEach((f) => f(clock.now() + 100)); // even an already-dispatched callback is harmless
            assert.equal(clock.queued(), 0);
          } else {
            clock.step(800);
          }
        }
        assert.equal(clock.queued(), 0);
        assert.equal(stage.innerHTML, still.innerHTML, `prefix ${i + 1}`);
      }
      assert.ok(effects >= 3);
      assert.ok(interrupts > 0);
      if (app === workshop) assert.equal(deriveWorkshop(events).saved.length, 4);
      else assert.ok(deriveRelayCamera(events).photoRef);
      // Interrupt an active movement with a *new* action, not just a jump.
      const p = play(app);
      const a = p.press(app === workshop ? "Close the laptop" : "Disconnect the device");
      live.show(a.events, a.added);
      const b = p.press(app === workshop ? "Let it work on" : "Let another take over");
      assert.equal(clock.queued(), 1);
      live.show(b.events, b.added);
      jump.show(b.events, null);
      assert.equal(stage.innerHTML, still.innerHTML);
      assert.equal(clock.queued(), 0);
      const c = p.press(app === workshop ? "Open the phone" : "Frame the shot");
      live.show(c.events, c.added);
      assert.equal(clock.queued(), 1);
      const stale = clock.snapshot();
      live.destroy();
      live.destroy();
      live.show(c.events, c.added);
      stale.forEach((f) => f(clock.now() + 100));
      assert.equal(clock.queued(), 0);
      assert.equal(stage.innerHTML, "");
    } finally {
      live.destroy(); jump.destroy(); window.close();
    }
  });
}

test("the frame, viewfinder, latent exposure and print are structurally distinct in both token palettes", () => {
  const { window } = new JSDOM("<div></div>");
  const stage = window.document.querySelector("div");
  const clock = manualClock();
  const instance = camera.mount(stage, { clock, reducedMotion: true });
  const p = play(camera);
  const snap = () => {
    instance.show(p.events(), null);
    return stage.querySelector("[data-picture]");
  };
  const css = readFileSync(new URL("../../../shallows/src/styles.css", import.meta.url), "utf8");
  const palette = (token) => {
    const match = css.match(new RegExp(`--${token}: light-dark\\((#[\\da-f]+), (#[\\da-f]+)\\)`));
    assert.ok(match, token);
    return match.slice(1);
  };
  try {
    const empty = snap();
    p.press("Frame the shot"); const framed = snap();
    p.press("Release the shutter"); const latent = snap();
    p.press("Try a second release"); const refused = snap();
    p.press("Develop the photo"); const print = snap();
    assert.deepEqual([empty, framed, latent, print].map((e) => e.getAttribute("data-picture")), ["0", "1", "2", "3"]);
    assert.equal(new Set([empty, framed, latent, print].map((e) => e.innerHTML)).size, 4);
    assert.equal(empty.querySelector("svg"), null);
    assert.equal(latent.querySelector("svg"), null, "no visible scene is hidden behind the shutter");
    assert.ok(framed.querySelector("svg"));
    assert.ok(print.querySelector("svg"));
    assert.ok(print.querySelectorAll("svg line").length > framed.querySelectorAll("svg line").length);
    assert.equal(latent.innerHTML, refused.innerHTML);
    const [, emptyToken] = empty.querySelector("rect").getAttribute("fill").match(/var\(--(.+)\)/);
    const [, latentToken] = latent.querySelectorAll("rect")[1].getAttribute("fill").match(/var\(--(.+)\)/);
    for (const i of [0, 1]) {
      const shade = (token) => parseInt(palette(token)[i].slice(1, 3), 16);
      assert.ok(Math.abs(shade(emptyToken) - shade(latentToken)) >= 120);
    }
    p.reset(); assert.equal(snap().innerHTML, empty.innerHTML);
  } finally { instance.destroy(); window.close(); }
});

test("stage labels stay in bounds and clear of each other in a 390px structural audit", () => {
  const { window } = new JSDOM("<div></div>");
  const stage = window.document.querySelector("div");
  const scale = 390 / 560;
  // Deliberately approximate system-sans advances; this does not render fonts.
  const advance = (c) => /[ilI:.,’]/.test(c) ? 0.28 : /[MWmw]/.test(c) ? 0.84 :
    /[A-Z]/.test(c) ? 0.68 : c === " " ? 0.32 : 0.55;
  for (const app of [workshop, camera]) {
    const p = play(app);
    const instance = app.mount(stage, { reducedMotion: true });
    const actions = app === workshop ? ["Close the laptop", "Let it work on", "Open the phone", "Lose the machine",
      "Let it work on", "Send the lost machine’s receipt", "Let it work on", "Let it work on"] :
      ["Disconnect the device", "Let another take over", "Frame the shot", "Disconnect the device",
        "Let another take over", "Release the shutter", "Try a second release", "Disconnect the device",
        "Let another take over", "Develop the photo", "Try the shutter again"];
    try {
      for (const action of [null, ...actions]) {
        if (action) p.press(action);
        instance.show(p.events(), null);
        const boxes = [...stage.querySelectorAll("text")].map((el) => {
          const x = +el.getAttribute("x"), y = +el.getAttribute("y"), size = +el.getAttribute("font-size");
          const name = el.textContent;
          const width = [...name].reduce((n, c) => n + advance(c), 0) * size;
          const left = el.getAttribute("text-anchor") === "middle" ? x - width / 2 : x;
          assert.ok(size >= 12.5, name);
          const box = { name, left: left * scale, right: (left + width) * scale, top: (y - size * 0.8) * scale, bottom: (y + size * 0.2) * scale };
          assert.ok(box.left >= 0 && box.right <= 390 && box.top >= 0 && box.bottom <= 400 * scale, name);
          return box;
        });
        for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
          assert.ok(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom,
            `${app.slug} after ${action}: ${a.name} / ${b.name}`);
        }
      }
    } finally { instance.destroy(); }
  }
  window.close();
});

test("the gallery keeps the same phone ledger, keyboard controls, receipt and first drawing after reset", () => {
  const { window } = new JSDOM(`<div id="cat-view">
    <div id="cat-stage"></div><section id="cat-side"><h2 id="cat-example-heading">Session</h2></section>
  </div>`);
  const prev = { window: globalThis.window, document: globalThis.document };
  Object.assign(globalThis, { window, document: window.document });
  window.matchMedia = () => ({ matches: true, addEventListener() {} });
  const $ = (s) => window.document.querySelector(s);
  const $$ = (s) => [...window.document.querySelectorAll(s)];
  const button = (label) => $$(".gallery-panel button").find((b) => b.textContent === label);
  const press = (label) => {
    const b = button(label);
    assert.ok(b, label);
    b.focus(); b.click();
    assert.equal(window.document.activeElement, b, label);
  };
  try {
    const g = installGallery({ clock: manualClock() });
    function open(door) {
      window.dispatchEvent(new window.CustomEvent("study-view", { detail: { id: "session", door } }));
    }
    open();
    assert.deepEqual($$(".gallery-row").map((b) => b.dataset.appSlug), ["workshop", "relay-camera"]);
    open("workshop");
    const stage = $("#cat-stage"), initial = stage.innerHTML;
    press("Close the laptop");
    press("Let it work on");
    press("Open the phone");
    function list(attr) {
      return $$([`[${attr}]`, "[data-step]"].join(" ")).map((el) => [el.textContent, el.dataset.step]);
    }
    assert.deepEqual(list("data-phone-list"), list("data-session-list"));
    const current = stage.innerHTML;
    const log = g.getStore().get(workshop.list);
    press("Send the last receipt again");
    assert.deepEqual(g.getStore().get(workshop.list), log);
    assert.equal(stage.innerHTML, current);
    assert.ok($$(".gallery-panel button").length <= 5, "including gallery Reset");
    open("relay-camera");
    const empty = stage.innerHTML;
    press("Frame the shot");
    assert.equal($("[data-picture]").getAttribute("data-picture"), "1");
    press("Reset");
    assert.equal(stage.innerHTML, empty);
    open("workshop");
    assert.equal(stage.innerHTML, current);
    press("Reset");
    assert.equal(stage.innerHTML, initial);
    open();
    assert.equal(stage.innerHTML, "");
  } finally {
    Object.assign(globalThis, prev);
    window.close();
  }
});

test("letters drawn on a shape stay on that shape, even in a wide typeface", () => {
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  // 0.56 em per letter, the same estimate test.mjs uses; wider than Noto Sans Bold here.
  const texts = (markup) => [...markup.matchAll(/<text\b[^>]*>[^<]*<\/text>/g)].map(([tag]) => {
    const size = Number(attr(tag, "font-size"));
    const words = tag.replace(/<[^>]*>/g, "");
    const w = words.length * size * 0.56;
    const x = Number(attr(tag, "x"));
    const left = attr(tag, "text-anchor") === "start" ? x : x - w / 2;
    return { words, left, right: left + w, y: Number(attr(tag, "y")), size };
  });
  const frame = { type: "do", job: 0, device: "device-0-0" };
  const release = { type: "do", job: 1, device: "device-1-0" };
  const develop = { type: "do", job: 2, device: "device-2-0" };
  for (const events of [[], [frame], [frame, release], [frame, release, release], [frame, release, develop], [frame, release, develop, release]]) {
    const view = camera.report(events);
    const all = texts(drawRelayCamera(relayCameraView(events)).markup);
    const caption = all.find((t) => t.y === 281);
    const half = Math.sqrt(145 ** 2 - (285 - 164) ** 2);
    assert.ok(caption.left >= 280 - half && caption.right <= 280 + half, `${caption.words} leaves the disc`);
    const refused = all.find((t) => t.words === "Shutter refused");
    assert.equal(Boolean(refused), /stays shut/.test(view));
    if (refused) assert.ok(refused.left > 425 && refused.right < 560, "the refusal stands beside the disc");
  }
  let events = [{ id: "p", type: "phone" }];
  for (let i = 0; i < 4; i++) {
    const markup = drawWorkshop(workshopView(events)).markup;
    const rows = texts(markup.slice(markup.indexOf("data-phone-list"))).slice(0, 4);
    assert.equal(rows.length, 4);
    for (const row of rows) assert.ok(row.left >= 11 && row.right <= 145, `${row.words} leaves the phone`);
    events = [...events, workshop.controls(events)[0].event()];
  }
});

test("a machine can be lost again while an old receipt is still out", () => {
  let events = [];
  const press = (label) => { events = [...events, workshop.controls(events).find((c) => c.label === label && !c.disabled).event()]; };
  press("Lose the machine"); press("Let it work on");
  const labels = workshop.controls(events).map((c) => c.label);
  assert.ok(labels.includes("Send the lost machine’s receipt") && labels.includes("Lose the machine"));
  assert.ok(labels.length <= 5);
  press("Lose the machine");
  assert.equal(workshopView(events).machine, 3);
});

test("the finished photograph says where the large file lives", () => {
  const events = [0, 1, 2].map((job) => ({ type: "do", job, device: `device-${job}-0` }));
  assert.match(camera.report(events), /object storage.*reference/);
});

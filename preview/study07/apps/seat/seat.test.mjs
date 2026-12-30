import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { createEventStore } from "../../events.js";
import {
  deriveDibs,
  deriveBookARest,
  HOLD_MINUTES,
  DIBS_RULE,
  BOOK_A_REST_RULE,
} from "./model.js";
import dibs from "./dibs.js";
import bookARest from "./book-a-rest.js";

const { window } = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true });
globalThis.window = window;
globalThis.document = window.document;

function makeClock() {
  let now = 0, id = 0;
  const pending = new Map();
  return {
    now: () => now,
    raf: (fn) => (pending.set(++id, fn), id),
    cancelRaf: (i) => pending.delete(i),
    pending: () => pending.size,
    step(ms) { now += ms; const run = [...pending.values()]; pending.clear(); run.forEach((fn) => fn(now)); },
  };
}

function dice(seed) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

function auditSvgLabels(svg) {
  const texts = [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => {
    const attrs = m[1];
    const x = Number(attrs.match(/x="([\d.-]+)"/)?.[1] ?? 0);
    const y = Number(attrs.match(/y="([\d.-]+)"/)?.[1] ?? 0);
    const size = Number(attrs.match(/font-size="([\d.]+)"/)?.[1] ?? 14);
    const anchor = attrs.match(/text-anchor="(\w+)"/)?.[1] ?? "start";
    const text = m[2];
    const w = text.length * size * 0.56;
    const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    return { text, size, x0, x1: x0 + w, y0: y - size * 0.85, y1: y + size * 0.25 };
  });
  assert.ok(texts.length <= 6, `at most 6 labels, got ${texts.length}: ${texts.map((t) => t.text).join(" | ")}`);
  for (const t of texts) {
    assert.ok(t.size >= 13, `label "${t.text}" font-size ${t.size} < 13`);
    assert.ok(t.x0 >= 2 && t.x1 <= 558, `label "${t.text}" out of x bounds [${t.x0}, ${t.x1}]`);
    assert.ok(t.y0 >= 2 && t.y1 <= 398, `label "${t.text}" out of y bounds [${t.y0}, ${t.y1}]`);
  }
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      assert.equal(!(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0), false, `overlap: "${a.text}" / "${b.text}"`);
    }
  }
}

test("dibs: first claim holds for 5 minutes; other hook refused; expired hold freed inline without alarm", () => {
  const events = [{ id: "1", type: "claim", hand: "L" }];
  let s = deriveDibs(events);
  assert.equal(s.activeHold.holder, "L");
  assert.equal(s.activeHold.until, HOLD_MINUTES);

  events.push({ id: "2", type: "claim", hand: "R" });
  s = deriveDibs(events);
  assert.equal(s.last.kind, "refuse");
  assert.equal(s.activeHold.holder, "L");

  events.push({ id: "3", type: "wait" });
  s = deriveDibs(events);
  assert.equal(s.activeHold, null);
  assert.equal(s.staleTag.holder, "L");
  assert.equal(s.staleTag.alarmRan, false);

  events.push({ id: "4", type: "claim", hand: "R" });
  s = deriveDibs(events);
  assert.equal(s.activeHold.holder, "R");
  assert.equal(s.last.kind, "expired-claim");
  assert.equal(s.last.expiredWithoutAlarm, true);
  assert.equal(s.expiredTakes, 1);
});

test("dibs: executing the rule snippet agrees with deriveDibs", () => {
  assert.match(DIBS_RULE, /row\.until > now/);
  let row = { holder: null, until: 0 };
  let now = 0;
  function claim(hand) {
    if (row.holder !== null && row.until > now) return { ok: false, holder: row.holder };
    row = { holder: hand, until: now + 5 };
    return { ok: true, holder: hand, until: now + 5 };
  }
  assert.equal(claim("L").ok, true);
  assert.equal(claim("R").ok, false);
  now += 5;
  assert.equal(claim("R").ok, true);

  const sim = deriveDibs([
    { id: "1", type: "claim", hand: "L" },
    { id: "2", type: "claim", hand: "R" },
    { id: "3", type: "wait" },
    { id: "4", type: "claim", hand: "R" },
  ]);
  assert.equal(row.holder, sim.activeHold.holder);
  assert.equal(row.until, sim.activeHold.until);
});

test("book-a-rest: two whole passes, one claim wins, change takes effect only at next bar", () => {
  const events = [
    { id: "1", type: "play" },
    { id: "2", type: "play" },
  ];
  let s = deriveBookARest(events);
  assert.equal(s.loopsPlayed, 2);
  assert.equal(s.activeRest, null);

  events.push({ id: "3", type: "race", first: "A" });
  s = deriveBookARest(events);
  assert.equal(s.winner, "A");
  assert.equal(s.activeRest, null);
  assert.equal(s.pendingRest.owner, "A");
  assert.equal(s.refusedPlayer, "B");

  events.push({ id: "4", type: "play" });
  s = deriveBookARest(events);
  assert.equal(s.pendingRest, null);
  assert.equal(s.activeRest.owner, "A");
  assert.equal(s.last.activated, true);
  assert.match(BOOK_A_REST_RULE, /active_from_pass/);
});

test("book-a-rest: Web Audio plays 8 notes whole, then 7 notes after rest activates, respects mute and destroy", () => {
  const batches = [];
  let currentBatch = [];
  let closed = false;
  const prevAudio = window.AudioContext;
  window.AudioContext = class FakeAudio {
    constructor() { this.currentTime = 2.0; this.state = "running"; this.destination = {}; }
    createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect(x) { return x; }, disconnect() {} }; }
    createOscillator() {
      const osc = {
        type: "triangle",
        frequency: { setValueAtTime(hz) { osc.hz = hz; } },
        connect(x) { return x; },
        disconnect() {},
        start(t) { currentBatch.push({ hz: osc.hz, t }); },
        stop() {},
      };
      return osc;
    }
    close() { closed = true; return Promise.resolve(); }
  };
  try {
    const stage = document.createElement("div");
    const inst = bookARest.mount(stage, { reducedMotion: true, clock: makeClock() });
    inst.show([], null, { muted: false });
    assert.equal(currentBatch.length, 0, "no sound on mount");

    // Pass 1 whole -> 8 notes
    currentBatch = [];
    const e1 = [{ id: "p1", type: "play" }];
    inst.show(e1, e1, { muted: false });
    batches.push(currentBatch.length);
    assert.equal(currentBatch.length, 8);

    // Claim + next bar -> 7 notes (one silence!)
    currentBatch = [];
    const e2 = [...e1, { id: "p2", type: "play" }, { id: "c1", type: "claim", player: "A" }, { id: "p3", type: "play" }];
    inst.show(e2, [e2[3]], { muted: false });
    assert.equal(currentBatch.length, 7);

    // Muted -> 0 notes
    currentBatch = [];
    inst.show(e2, [e2[3]], { muted: true });
    assert.equal(currentBatch.length, 0);

    inst.destroy();
    assert.equal(closed, true);
  } finally {
    window.AudioContext = prevAudio;
  }
});

test("seat: duplicate event id changes nothing and ui.lastDuplicateId reports it", () => {
  const e1 = [{ id: "dup", type: "claim", hand: "L" }];
  assert.deepEqual(deriveDibs([...e1, { id: "dup", type: "claim", hand: "R" }]), deriveDibs(e1));
  assert.match(dibs.report(e1, { lastDuplicateId: "dup" }), /dup/);
  const e2 = [{ id: "dup", type: "play" }];
  assert.deepEqual(deriveBookARest([...e2, { id: "dup", type: "play" }]), deriveBookARest(e2));
  assert.match(bookARest.report(e2, { lastDuplicateId: "dup" }), /dup/);
});

for (const app of [dibs, bookARest]) {
  test(`${app.slug}: 100 random walks of 80 presses keep enabled control, unique labels, valid SVG`, () => {
    for (let w = 0; w < 100; w++) {
      const store = createEventStore();
      const roll = dice(4000 + w * 29);
      let ui = { ...(app.defaultUi ?? {}) };
      for (let step = 0; step < 80; step++) {
        const events = store.get(app.list, app.seed);
        const controls = app.controls(events, ui);
        const enabled = controls.filter((c) => !c.disabled);
        assert.ok(enabled.length > 0, `walk ${w} step ${step}: must have enabled control`);
        assert.equal(new Set(controls.map((c) => c.label)).size, controls.length);
        if (step % 20 === 0) {
          const stage = document.createElement("div");
          const inst = app.mount(stage, { reducedMotion: true, clock: makeClock() });
          inst.show(events, null, ui);
          auditSvgLabels(stage.innerHTML);
          inst.destroy();
          assert.equal(stage.innerHTML, "");
        }
        const opts = app.options?.(ui) ?? [];
        if (opts.length && roll() < 0.15) {
          ui = { ...ui, ...opts[Math.floor(roll() * opts.length)].patch };
          continue;
        }
        const c = enabled[Math.floor(roll() * enabled.length)];
        store.append(app.list, c.event(), app.seed);
      }
    }
  });
}

import assert from "node:assert/strict";
import test from "node:test";
import antenna, { antennaStep, antennaView } from "./one-antenna.js";
import relay, { listenerView, relayStep } from "./first-listener.js";

test("the antenna shares the opening, ignores a stale answer, and backs off until a bulletin", () => {
  const step = antennaStep;
  const events = [], expected = antennaView(events);
  const add = (type, fields = {}) => {
    const event = { type, ...fields };
    step(expected, event);
    events.push(event);
    const state = antennaView(events);
    for (const key of ["listeners", "attempt", "link", "now", "due", "failures", "signal"])
      assert.equal(state[key], expected[key], key);
    return state;
  };
  add("join");
  assert.equal(add("join").attempt, 1);
  assert.equal(add("opened", { attempt: 1 }).link, "open");
  assert.equal(add("leave").link, "open");
  assert.equal(antennaView(events).listeners, 1);
  assert.equal(add("join", { many: true }).listeners, 500);
  assert.equal(add("break").due, 1);
  assert.equal(add("clock", { at: 0 }).link, "waiting");
  assert.equal(add("clock", { at: 3 }).attempt, 2);
  assert.equal(add("opened", { attempt: 1 }).link, "opening");
  assert.equal(add("failed", { attempt: 2 }).due, 5);
  assert.equal(add("clock", { at: 5 }).attempt, 3);
  add("opened", { attempt: 3 });
  assert.equal(add("broadcast").failures, 0);
  assert.equal(add("leave", { all: true }).link, "idle");
  add("join");
  add("leave");
  assert.equal(add("opened", { attempt: 4 }).link, "idle");
});

test("the synth's own lease can run out while the hub still counts a missing radio", () => {
  const step = relayStep;
  const events = [], model = { now: 0, until: 0, actual: 0, noticed: 0 };
  const add = (type, fields) => {
    const event = { type, ...fields };
    step(model, event);
    const state = listenerView([...events, event]);
    events.push(event);
    for (const key of Object.keys(model)) assert.equal(state[key], model[key], key);
    return state;
  };
  assert.equal(listenerView([]).actual, 0);
  assert.equal(add("listen").power, true);
  assert.equal(add("gone").noticed, 1);
  assert.equal(add("tick", { at: 3 }).power, true);
  assert.deepEqual([add("tick", { at: 8 }).power, add("tick", { at: 8 }).noticed], [false, 1]);
  assert.equal(add("notice").noticed, 0);
  assert.equal(add("listen").power, true);
  assert.equal(add("leave").power, false);
});

test("the displayed antenna rule dials once for two radios and doubles the wait", async () => {
  const Hub = Function("BEAT", `return class { ${antenna.rule().replace(/^\/\/.*$/m, "")} }`)(1);
  const waits = [], hub = Object.assign(new Hub(), { radios: new Set(), failures: 0, dials: 0, hung: 0,
    dial: async () => { hub.dials++; }, hangUp: () => { hub.hung++; },
    ctx: { storage: { setAlarm: async (at) => { waits.push(Math.round((at - Date.now()) / 1)); } } } });
  await Promise.all([hub.listen("a"), hub.listen("b")]);
  assert.equal(hub.dials, 1);
  hub.leave("a"); assert.equal(hub.hung, 0);
  hub.leave("b"); assert.equal(hub.hung, 1);
  for (let i = 0; i < 7; i++) await hub.lineLost();
  assert.equal(hub.failures, 7); assert.equal(hub.opening, null);
  [1, 2, 4, 8, 16, 32, 32].forEach((want, i) => assert.ok(Math.abs(waits[i] - want) <= 5, `${waits[i]} for ${want}`));
});

test("the displayed synth rule turns off for the last goodbye", async () => {
  const body = relay.rule().split("// on the synth")[0].replace(/^\/\/.*$/m, "");
  const Hub = Function("LEASE", `return class { ${body} }`)(4000);
  const log = [], hub = Object.assign(new Hub(), { radios: new Set(), synth: { stayOnUntil: async () => log.push("on"), off: async () => log.push("off") } });
  await hub.listen("a"); await hub.listen("b"); await hub.leave("a"); assert.deepEqual(log, ["on", "on"]);
  await hub.leave("b"); assert.deepEqual(log, ["on", "on", "off"]);
});

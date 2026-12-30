import assert from "node:assert/strict";
import test from "node:test";
import { handoff, placement } from "./handoff.js";
import roof, { roofView } from "./loud-roof.js";
import { addressSeed, addressView } from "./forwarding-address.js";

test("the street queue waits; the old writer closes and drains before the copy and publication", () => {
  const events = [], expected = placement("street", ["first reading"]);
  const execute = handoff;
  const add = (type) => { events.push({ type }); return roofView(events); };
  assert.equal(add("flood").queue, 2);
  assert.equal(roofView(events).writer, "street");
  assert.equal(add("move").writer, "street");
  const sealed = add("fence");
  assert.equal(sealed.queue, 2);
  assert.equal(sealed.writer, null);
  assert.equal(sealed.data.length, 7);
  assert.equal(execute(expected, "close", "annex"), true);
  assert.equal(execute(expected, "publish"), false);
  expected.data = [...sealed.data];
  assert.equal(execute(expected, "copy"), true);
  assert.equal(expected.writer, null);
  assert.equal(execute(expected, "publish"), true);
  const apart = add("move");
  for (const key of Object.keys(expected)) assert.deepEqual(apart[key], expected[key], key);
  assert.equal(apart.queue, 0);
  assert.equal(apart.quietDone, 2);
  assert.equal(add("write").data.length, 8);
  assert.equal(add("return").writer, null);
  assert.equal(add("return-copy").writer, "street");
  assert.equal(add("flood").queue, 2);
  assert.equal(handoff(expected, "publish"), false);
});

test("a card pays for every old address; short notes do not erase the diary", () => {
  const events = addressSeed();
  const add = (type, fields) => { events.push({ type, ...fields }); return addressView(events); };
  assert.deepEqual(add("send").card, [1, 2, 3, 4]);
  assert.deepEqual(add("move", { to: 5 }).card, [1, 2, 3, 4], "the delivered card stays put");
  assert.deepEqual(add("send").card, [1, 2, 3, 4, 5]);
  const short = add("shorten");
  assert.deepEqual(short.card, [1, 5]);
  assert.equal(short.hops, 1);
  assert.deepEqual(short.diary, [1, 2, 3, 4, 5]);
  assert.equal(add("move", { to: 6 }).writer, 6);
  assert.deepEqual(add("send").card, [1, 5, 6]);
  add("address", { from: 6 });
  assert.deepEqual(add("send").card, [6]);
});

test("the displayed roof rule never leaves two writers", async () => {
  const writers = new Set(["street"]), log = [];
  const place = (name) => new Proxy({}, { get: (_, step) => async () => {
    log.push(`${name}.${step}`);
    if (step === "close") writers.delete(name);
    if (step === "open") writers.add(name);
    assert.ok(writers.size <= 1);
    return ["reading"];
  } });
  const Async = (async () => {}).constructor;
  await new Async("street", "annex", "roof", roof.rule())(place("street"), place("annex"), "loud");
  assert.deepEqual(log, ["street.close", "street.export", "annex.import", "annex.open", "street.forward"]);
  assert.deepEqual([...writers], ["annex"]);
});

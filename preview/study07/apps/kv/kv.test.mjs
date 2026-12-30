import assert from "node:assert/strict";
import test from "node:test";
import egg, { deriveEggPrice } from "./egg-price.js";
import print from "./print-the-delay.js";

const events = (...entries) => entries.map(([type, reader], i) => ({ id: i, type, reader }));

test("egg receipts retain their own read; failed publication is separate from changing the price", () => {
  const steps = events(["set"], ["publish"], ["read", 1], ["publish"], ["read", 0], ["read", 1], ["read", 1]);
  const after = (n) => egg.view(steps.slice(0, n));
  assert.equal(after(1).farm.price, 5);
  assert.equal(after(1).posted.price, 4);
  assert.equal(after(2).posted.edition, 1);
  assert.match(after(2).report, /failed/);
  assert.equal(after(4).posted.edition, 2);
  assert.deepEqual(after(6).receipts.map((r) => r.edition), [2, 1]);
  assert.match(egg.draw(after(6)).markup, /€5 · ed\. 2.*€4 · ed\. 1/);
  assert.deepEqual(after(7).receipts.map((r) => r.edition), [2, 2]);
  const rule = new Function("posted", "farm", "ok", egg.rule());
  for (const n of [2, 4]) assert.deepEqual(rule(after(n-1).posted, after(n-1).farm, after(n).last.ok), after(n).posted);
});

test("one delivery misregisters the timetable and freeze preserves exactly those two editions", () => {
  const steps = events(["change"], ["deliver"], ["freeze"], ["deliver"], ["change"], ["thaw"], ["deliver"]);
  const after = (n) => print.view(steps.slice(0, n));
  assert.deepEqual(after(1).copies, [0, 0]);
  assert.deepEqual(after(2).copies, [1, 0]);
  assert.deepEqual(after(5), after(3));
  assert.match(print.draw(after(5)).markup, /18:07 \/ 18:00/);
  assert.match(after(5).report, /simulated, not measured/);
  assert.deepEqual(after(7).copies, [1, 1]);
});

test("only every second edition fails, and only once", () => {
  let events = [];
  const press = (type) => { events = [...events, { type }]; return deriveEggPrice(events); };
  press("set"); assert.equal(press("publish").last.ok, false); assert.equal(press("publish").last.ok, true);
  press("set"); assert.equal(press("publish").last.ok, true, "the next price goes through at once");
});

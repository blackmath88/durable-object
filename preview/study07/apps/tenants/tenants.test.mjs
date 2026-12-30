import assert from "node:assert/strict";
import test from "node:test";
import cartridges, { cartridgeView } from "./sound-cartridges.js";
import { corpseView } from "./exquisite-corpse.js";

test("the budget stops one cartridge, not the set, and settings remain scoped at either budget", () => {
  const execute = Function(`return (${cartridges.rule()})`)();
  const played = cartridgeView([{ type: "play" }]);
  assert.deepEqual(played.run.map(({ stopped }) => stopped), [false, true, false]);
  assert.deepEqual(played.run.map(({ notes }) => notes), [[164.81, 164.81], [], [220]]);
  for (const [i, maker] of played.makers.entries()) {
    const readOwn = (...args) => { assert.equal(args.length, 0); return { pitch: maker.pitch }; };
    assert.deepEqual(execute(maker.program, maker.allowance, readOwn), played.run[i]);
    assert.ok(execute(maker.program, 100, readOwn).notes.every((pitch) => pitch === maker.pitch));
  }
  assert.deepEqual(cartridgeView([{ type: "swap" }, { type: "play" }]).run.map(({ stopped }) => stopped),
    [false, false, false]);
});

test("only lower seams pass between artists, swaps redraw downwards, and refusal keeps the accepted poster", () => {
  const events = [{ type: "unroll" }];
  const initial = corpseView(events);
  assert.equal(initial.strips.length, 4);
  for (let i = 1; i < 4; i++) {
    const p = initial.strips[i].points;
    assert.deepEqual([p[0][0], p.at(-1)[0]], initial.strips[i - 1].edge);
  }
  events.push({ type: "swap" });
  const swapped = corpseView(events);
  assert.deepEqual(swapped.strips[0], initial.strips[0]);
  for (let i = 1; i < 4; i++) assert.notDeepEqual(swapped.strips[i], initial.strips[i]);
  events.push({ type: "rogue" });
  const refused = corpseView(events);
  assert.equal(refused.last.kind, "refused");
  assert.deepEqual(refused.strips, swapped.strips);
  events.push({ type: "swap" });
  assert.deepEqual(corpseView(events).strips, initial.strips);
});

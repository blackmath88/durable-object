import assert from "node:assert/strict";
import test from "node:test";
import windows from "./forty-windows.js";
import dub from "./dub-the-film.js";

test("a lost handle refuses a reading and a wrong enrolment cannot change it or the shade", () => {
  const types = [
    { type: "swap" }, { type: "read", shade: 0 }, { type: "enroll", claimed: 13 },
    { type: "enroll", claimed: 26 }, { type: "read", shade: 4 }, { type: "restart" },
  ];
  const after = (n) => windows.view(types.slice(0, n));
  assert.equal(after(1).places[13], 26);
  assert.equal(after(1).handles[13], null);
  assert.deepEqual(after(2).readings, after(1).readings);
  assert.deepEqual(after(3).handles, after(2).handles);
  assert.deepEqual(after(3).readings, after(2).readings);
  assert.deepEqual(after(4).handles[13], { context: 26 });
  assert.equal(after(5).readings[26], 4);
  assert.equal(after(6).handles[13], null);
  assert.equal(after(6).readings[26], 4);
  const rule = new Function("assigned", "claimed", windows.rule());
  assert.deepEqual(rule(26, 13), after(3).handles[13]);
  assert.deepEqual(rule(26, 26), after(4).handles[13]);
});

test("six shared cue numbers resolve to twelve different lines, and swapping changes just one reading", () => {
  let events = [];
  const lines = new Set();
  for (let i = 0; i < 6; i++) {
    events.push({ type: "next" });
    const s = dub.view(events);
    assert.equal(s.cue, i);
    const spoken = [...s.report.matchAll(/“([^”]+)”/g)].map((m) => m[1]);
    assert.equal(spoken.length, 2);
    spoken.forEach((line) => lines.add(line));
  }
  assert.equal(lines.size, 12);
  const swapped = dub.view([...events, { type: "swap", handle: 1 }]);
  assert.equal(swapped.cue, 5);
  assert.deepEqual(swapped.handles.map((h) => h.context), [0, 0]);
  assert.equal(dub.view([...events, { type: "next" }]).cue, 0);
});

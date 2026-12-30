import assert from "node:assert/strict";
import test from "node:test";
import evening from "./evening-mode.js";
import notes, { hasNote, struck } from "./missing-note.js";

const list = (...types) => types.map((type, id) => ({ type, id }));

test("the riding copy can lag and the office is checked only at a connected unlock", () => {
  const events = list("publish", "report", "unlock", "park", "link", "unlock", "link", "unlock", "report", "unlock");
  const after = (n) => evening.view(events.slice(0, n));
  assert.deepEqual(after(1).copies, [1, 0, 0, 0]);
  assert.equal(after(3).riding, true);
  assert.equal(after(3).checks, 0);
  assert.equal(after(6).last.result, "offline");
  assert.equal(after(6).checks, 0);
  assert.equal(after(8).last.result, "refused");
  assert.equal(after(8).riding, false);
  assert.equal(after(8).checks, 1);
  assert.equal(after(10).riding, true);
  const rule = new Function("online", "reported", evening.rule());
  for (const n of [6, 8, 10]) {
    const s = after(n);
    assert.equal(rule(s.online, s.reported), s.last.result);
  }
});

test("the crossed-out beat disappears one player at a time and can come back", () => {
  const events = list("edit", "pass", "pass", "pass", "edit", "pass", "pass", "pass");
  const rule = new Function("version", "beat", notes.rule());
  for (let n = 0; n <= 8; n++) {
    const s = notes.view(events.slice(0, n));
    assert.equal(s.copies.filter((v) => hasNote(v, struck)).length, n <= 4 ? 4 - n : n - 4);
    for (const v of s.copies) for (let beat = 0; beat < 4; beat++) assert.equal(rule(v, beat), hasNote(v, beat));
  }
});

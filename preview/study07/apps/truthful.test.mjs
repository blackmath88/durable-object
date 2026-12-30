// Statements a visitor reads must match what just happened. Each case was once wrong.
import test from "node:test";
import assert from "node:assert/strict";
import { toolLibraryView } from "./user/tool-library.js";
import { bookARestControls } from "./seat/book-a-rest.js";
import { JSDOM } from "jsdom";
import dressingRoom from "./ttl/dressing-room.js";
import standby from "./memory/standby.js";
import { deriveApplause } from "./alarm/picture-of-applause.js";
import oneCommit, { deriveOneCommit, drawOneCommit } from "./alarm/one-commit.js";
import carbonPaper from "./memory/carbon-paper.js";
import { oneFoxReport } from "./in/one-fox.js";

test("tool library: sentence, card and button agree on whether an update is still under way", () => {
  const events = [{ type: "borrow", tool: "saw" }, { type: "sync-card" }, { type: "return" }, { type: "borrow", tool: "saw" }];
  const v = toolLibraryView(events, {});
  assert.match(v.report, /waits for its own update/);
  assert.equal(v.cardLagging, true);
  assert.equal(v.controls.find((c) => /card count/i.test(c.label)).disabled, false);
});

test("dressing room: every visit moves the deadline, the next band included", () => {
  assert.match(dressingRoom.report([{ type: "next-band" }], {}), /moves the alarm to 21:00/);
  assert.match(dressingRoom.report([{ type: "visit" }, { type: "next-band" }], {}), /moves the alarm to 22:00/);
});

test("applause: with every seat in time, a late alarm refuses nobody", () => {
  const s = deriveApplause([{ type: "start", seat: 0 }, ...Array(4).fill({ type: "wave" }), { type: "delay" }]);
  assert.equal(s.refused.length, 0);
  assert.equal(s.last.kind, "late-alarm");
});

test("one envelope: 'Save 3 edits' is offered only when three fit", () => {
  const button = oneCommit.controls([{ type: "save", count: 3 }, { type: "save", count: 1 }]).find((c) => c.label === "Save 3 edits");
  assert.equal(button.disabled, true);
});

test("standby: sending a message again leaves the travelling dot alone", () => {
  const { window } = new JSDOM("<body></body>");
  let now = 0; const frames = new Map(); let id = 0;
  const clock = { now: () => now, raf: (f) => (frames.set(++id, f), id), cancelRaf: (i) => frames.delete(i) };
  const inst = standby.mount(window.document.body, { clock });
  const events = [{ id: "a", type: "standby", pos: "fly" }];
  inst.show([], null, {}); inst.show(events, events[0], {});
  now = 120; const f = [...frames.values()]; frames.clear(); f.forEach((g) => g(now));
  const before = window.document.body.innerHTML;
  inst.show(events, null, { lastDuplicateId: "a" });
  assert.equal(window.document.body.innerHTML, before);
  assert.equal(frames.size, 1);
});

test("book a rest: once the gap sounds, no button offers a whole loop", () => {
  const events = [{ id: "0", type: "play" }, { id: "1", type: "claim", player: "B" }, { id: "2", type: "play" }];
  assert.ok(bookARestControls(events).every((c) => !/whole loop/.test(c.label)));
});

test("one envelope: 'sent twice' shows only right after a retry", () => {
  const save = (id) => ({ id, type: "save", count: 1 });
  const events = [save("1"), { id: "2", type: "alarm", loseReceipt: true }, { id: "3", type: "alarm", loseReceipt: false }];
  assert.match(drawOneCommit(deriveOneCommit(events)).markup, /Sent twice, kept once/);
  events.push(save("4"), { id: "5", type: "alarm", loseReceipt: false });
  assert.doesNotMatch(drawOneCommit(deriveOneCommit(events)).markup, /Sent twice/);
});

test("one fox: a parcel of one is one sighting", () => {
  const report = oneFoxReport([{ id: "1", type: "fox" }, { id: "2", type: "flush", loseReceipt: false }], {});
  assert.match(report, /1 sighting to/);
});

test("carbon paper: a cleared sheet is not blamed on an eviction", async () => {
  const src = await import("node:fs").then((fs) => fs.readFileSync(new URL("./memory/carbon-paper.js", import.meta.url), "utf8"));
  assert.match(src, /last\?\.kind === "evict" \? "Blank after eviction"/);
  assert.match(carbonPaper.report([{ id: "1", type: "evict" }, { id: "2", type: "clear" }], {}), /fresh sheet/i);
});

test("book a rest: nothing is for sale before the whole loop was heard", () => {
  const usable = bookARestControls([]).filter((c) => !c.disabled);
  assert.deepEqual(usable.map((c) => c.label), ["Play the whole loop"]);
});

// Statements a visitor reads must match what just happened. Each case was once wrong.
import test from "node:test";
import assert from "node:assert/strict";
import { toolLibraryView } from "./user/tool-library.js";
import { bookARestControls } from "./seat/book-a-rest.js";
import { deriveOneCommit, drawOneCommit } from "./alarm/one-commit.js";
import carbonPaper from "./memory/carbon-paper.js";
import { oneFoxReport } from "./in/one-fox.js";

test("tool library: a card that already agrees is never described as waiting", () => {
  const { report } = toolLibraryView([{ id: "1", type: "borrow", tool: "saw" }, { id: "2", type: "return" }], {});
  assert.doesNotMatch(report, /until its update/);
  assert.match(report, /already reads 0/);
});

test("book a rest: once the gap sounds, no button offers a whole loop", () => {
  const events = [{ id: "1", type: "claim", player: "B" }, { id: "2", type: "play" }];
  assert.ok(bookARestControls(events).every((c) => !/whole/.test(c.label)));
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

// Do the drawings behind the examples show what was recorded? node tests/figures.js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const trace = (n) => JSON.parse(readFileSync(new URL(`../labs/workerd-cluster/traces/${n}.replay.json`, import.meta.url)));

const { RUNS, stateAt } = await import("../preview/shallows/src/figures/waiting.js");
for (const { pause, replies, finalCount } of trace("turns").runs) {
  const drawn = RUNS[pause ? "wait" : "straight"];
  // Callers arrive together, so only the set of answers is fixed.
  assert.deepEqual(replies.map((r) => [r.before, r.after]).sort(), drawn.replies.toSorted());
  assert.equal(finalCount, drawn.saved);
}
for (const key of ["straight", "wait"]) assert.equal(stateAt(key, 1e6).saved, RUNS[key].saved);
console.log("The drawings match the recordings");

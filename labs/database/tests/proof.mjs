import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {evidence, input, interpret} from "../evidence.mjs";
import {story} from "../drawing.mjs";

const name = "traces/memory.replay.json";
const {trace, files} = evidence();
const s = story(trace);
const edit = (f) => {const t = structuredClone(trace); f(t); return t;};
let negative = 0;
// The drawing carries the recording. A changed recording must not match the published one.
const published = readFileSync(new URL("../../../preview/shallows/src/figures/database.js", import.meta.url), "utf8");
const carries = (t) => published.includes(JSON.stringify(t).replace(/</g, "\u003c"));
assert.ok(carries(trace), "The published figure carries another recording");
const reject = (f) => {assert.ok(!carries(edit(f)), "A changed recording went unnoticed"); negative++;};
assert.equal(JSON.stringify(trace, null, 1) + "\n", input(name), "Negative fixtures use the same encoding as the recording");
for (const [i,m] of trace.moments.entries()) {
  if (m.kind !== "answer") continue;
  for (const field of ["saved","field","instance"]) {
    reject((t) => t.moments[i][field] = field === "instance" ? "f00d" : m[field]+1);
  }
}
for (const [i,f] of trace.files.entries()) {
  for (let j=0; j<f.rows[0].hex.length; j+=2) {
    reject((t) => {
      const {hex} = t.files[i].rows[0];
      t.files[i].rows[0].hex = hex.slice(0,j) + "00" + hex.slice(j+2);
    });
  }
  reject((t) => t.files[i].rows[0].value++);
  reject((t) => t.files[i].rows[0].key = "different");
}
assert.throws(() => interpret(edit((t) => t.moments[8].instance = t.moments[3].instance)));
assert.throws(() => interpret(edit((t) => t.moments[8].field++)));
assert.throws(() => interpret(edit((t) => t.moments[8].saved++)));
assert.throws(() => interpret(edit((t) => t.files[1].rows[0].hex = t.files[2].rows[0].hex)));
assert.deepEqual([s.twice.alice.field,s.empty.alice.field,s.again.alice.field,s.killed.alice.field,s.final.alice.field], [2,null,1,null,1]);
assert.deepEqual([s.twice.alice.saved,s.empty.alice.saved,s.again.alice.saved,s.killed.alice.saved,s.final.alice.saved], [2,2,3,3,4]);
assert.equal(files.alice.hex, "ff0f4908");
assert.equal(files.bob.hex, "ff0f4902");
execFileSync(process.execPath, ["build.mjs","--check"], { cwd:fileURLToPath(new URL("../",import.meta.url)), stdio:"inherit" });
console.log(`PASS: event semantics, decoded SQLite rows and generated outputs; ${negative} recording mutations rejected.`);

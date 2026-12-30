import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {deserialize} from "node:v8";

const lab = new URL("../workerd-cluster/", import.meta.url);
export const input = (name) => readFileSync(new URL(name, lab), "utf8");

export function interpret(trace) {
  const m = trace.moments;
  assert.equal(trace.kind, "recorded");
  assert.deepEqual(m.map((e) => e.kind), ["ask","answer","ask","answer","ask","answer","idle","ask","answer","signal","exit","started","ask","answer","signal","exit"]);
  assert.ok(m.every((e, i) => Number.isInteger(e.tMs) && (!i || e.tMs >= m[i-1].tMs)));
  const answers = m.filter((e) => e.kind === "answer");
  const [a1,a2,b1,a3,a4] = answers;
  assert.deepEqual(answers.map((a) => a.name), ["alice","alice","bob","alice","alice"]);
  assert.ok(m.every((e,i) => e.kind !== "ask" || m[i+1].name === e.name));
  assert.deepEqual(answers.map((a) => a.field), [1,2,1,1,1]);
  assert.deepEqual([a2.saved-a1.saved,a3.saved-a2.saved,a4.saved-a3.saved], [1,1,1]);
  assert.equal(a1.saved, a1.field);
  assert.equal(b1.saved, b1.field);
  assert.equal(a1.instance, a2.instance);
  assert.equal(new Set([a1,b1,a3,a4].map((a) => a.instance)).size, 4);
  assert.ok(answers.every(({instance}) => /^[0-9a-f]{4}$/.test(instance)));
  assert.ok(m[6].tMs-m[5].tMs >= m[6].seconds*1000);
  assert.equal(m[9].signal, "SIGKILL");
  assert.deepEqual([m[10].code,m[10].signal], [null,"SIGKILL"]);
  assert.equal(m[14].signal, "SIGTERM");
  assert.deepEqual([m[15].code,m[15].signal], [0,null]);

  const rows = trace.files.map(({ file, schema, rows: [r, ...other] }) => {
    assert.match(file, /^[0-9a-f]{64}\.sqlite$/);
    assert.equal(other.length, 0);
    assert.equal(schema.length, 1);
    const table = /^CREATE TABLE (\w+) \( key TEXT PRIMARY KEY, value BLOB \) WITHOUT ROWID$/.exec(schema[0])?.[1];
    assert.equal(table, "_cf_KV");
    assert.equal(r.key, "count");
    assert.match(r.hex, /^(?:[0-9a-f]{2})+$/);
    assert.equal(deserialize(Buffer.from(r.hex, "hex")), r.value, "The raw BLOB must decode to the recorded value");
    return { file, table, sql: schema[0], ...r };
  });
  assert.equal(rows.length, 3);
  assert.equal(new Set(rows.map(({file}) => file)).size, rows.length);
  assert.equal(new Set(rows.map(({value}) => value)).size, rows.length, "Filename assignments must be unambiguous");
  const alice = rows.find((r) => r.value === a4.saved);
  const bob = rows.find((r) => r.value === b1.saved);
  assert.ok(alice && bob && alice !== bob, "File rows match the two last saved replies");
  const warmup = rows.find((r) => r !== alice && r !== bob);
  return {alice,bob,warmup};
}

export function evidence() {
  const trace = JSON.parse(input("traces/memory.replay.json"));
  return {trace, files: interpret(trace), code: input("memory/index.js")};
}

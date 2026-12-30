import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const match = html.match(/<script\s+id=["']rules["'][^>]*>([\s\S]*?)<\/script>/i);
assert.ok(match, "Expected <script id=\"rules\"> block in index.html");

const sandbox = {};
vm.runInNewContext(
  `${match[1]}\nthis.__exports = { PHOTOS, initialState, step, describeState };`,
  sandbox,
);
const { initialState, step, describeState } = sandbox.__exports;

// 1. Normal path: stop early -> buffered holiday photo lands, Friday night stays on phone, lunch saved.
{
  let s = initialState();
  assert.equal(s.delivered, 1);
  assert.equal(s.produced, 2);
  s = step(s, { type: "next", id: "n1" }); // Ferry on TV, Market on wire
  assert.equal(s.delivered, 2);
  assert.equal(s.produced, 3);
  s = step(s, { type: "next", id: "n2" }); // Market on TV, Dog on wire
  assert.equal(s.delivered, 3);
  assert.equal(s.produced, 4);
  s = step(s, { type: "cancel", id: "c1" });
  assert.equal(s.phase, "cancelling");
  assert.equal(s.observed, "unknown");
  s = step(s, { type: "cancel-ack", id: "a1" });
  assert.equal(s.phase, "stopped");
  assert.equal(s.observed, "stopped");
  assert.equal(s.delivered, 4); // Dog finished crossing the wire
  assert.equal(s.outcome, "saved");
  assert.match(describeState(s), /Friday night stayed on the phone/i);
}

// 2. Late stop path: stop when Friday night is already on the wire -> phone stops, Friday night still lands.
{
  let s = initialState();
  s = step(s, { type: "next", id: "l1" }); // 2 Ferry
  s = step(s, { type: "next", id: "l2" }); // 3 Market
  s = step(s, { type: "next", id: "l3" }); // 4 Dog on TV, 5 Friday night on wire
  assert.equal(s.delivered, 4);
  assert.equal(s.produced, 5);
  s = step(s, { type: "cancel", id: "lc1" });
  s = step(s, { type: "cancel-ack", id: "la1" });
  assert.equal(s.phase, "stopped");
  assert.equal(s.delivered, 5);
  assert.equal(s.outcome, "spoiled-late");
}

// 3. Refusal: asking for another photo after the stream is stopped is refused.
{
  let s = initialState();
  s = step(s, { type: "cancel", id: "rc1" });
  s = step(s, { type: "cancel-ack", id: "ra1" });
  const beforeDelivered = s.delivered;
  s = step(s, { type: "next", id: "rn1" });
  assert.equal(s.last.kind, "refused");
  assert.equal(s.delivered, beforeDelivered);
}

// 4. Loss: a lost cancel leaves observed state unknown and the stream still running.
{
  let s = initialState();
  s = step(s, { type: "cancel", id: "xc1" });
  assert.equal(s.observed, "unknown");
  s = step(s, { type: "cancel-lost", id: "xl1" });
  assert.equal(s.observed, "unknown");
  assert.equal(s.phase, "streaming");
  assert.equal(s.cancelConfirmed, false);
  s = step(s, { type: "next", id: "xn1" });
  assert.equal(s.delivered, 2);
}

// 5. Duplicate message: the same message ID arriving twice changes nothing.
{
  let s = initialState();
  s = step(s, { type: "next", id: "dup-1" });
  assert.equal(s.delivered, 2);
  const s2 = step(s, { type: "next", id: "dup-1" });
  assert.equal(s2.last.kind, "duplicate");
  assert.equal(s2.delivered, 2);
  assert.equal(s2.produced, s.produced);
}

console.log("All rules checks passed.");

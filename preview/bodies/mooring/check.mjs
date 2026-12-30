import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const match = html.match(/<script\s+id="rules"[^>]*>([\s\S]*?)<\/script>/);
assert.ok(match, 'Could not find <script id="rules"> in index.html');

const sandbox = {};
vm.runInNewContext(match[1], sandbox, { filename: "index.html#rules" });

const { createBollard, ask, handle, observe, sleep } = sandbox;
assert.equal(typeof createBollard, "function");
assert.equal(typeof ask, "function");
assert.equal(typeof handle, "function");
assert.equal(typeof observe, "function");
assert.equal(typeof sleep, "function");

// 1. Normal path: claim a free bollard, observe result, then release it.
{
  let s = createBollard("bollard:7");
  assert.equal(s.storage.holder, null);

  const req = ask(s, "ada", "claim", "ada-1");
  s = req.state;
  // Before reply arrives, observed state is unknown (asked != observed).
  assert.equal(s.boats.ada.observed, "unknown");

  const res = handle(s, req.message);
  s = res.state;
  assert.equal(res.reply.ok, true);
  assert.equal(res.reply.holder, "ada");
  assert.equal(s.storage.holder, "ada");

  s = observe(s, res.reply);
  assert.equal(s.boats.ada.observed, "held");
  assert.equal(s.boats.ada.lostTo, null);

  const relReq = ask(s, "ada", "release", "ada-2");
  s = relReq.state;
  const relRes = handle(s, relReq.message);
  s = observe(relRes.state, relRes.reply);
  assert.equal(relRes.reply.ok, true);
  assert.equal(s.storage.holder, null);
  assert.equal(s.boats.ada.observed, "free");
}

// 2. Refusal / loss: two boats reach at once; one place puts them in one order.
{
  let s = createBollard("bollard:7");
  const rNori = ask(s, "nori", "claim", "nori-1");
  s = rNori.state;
  const rAda = ask(s, "ada", "claim", "ada-1");
  s = rAda.state;

  // Nori arrives first, Ada second.
  const h1 = handle(s, rNori.message);
  s = h1.state;
  const h2 = handle(s, rAda.message);
  s = h2.state;

  assert.equal(h1.reply.ok, true);
  assert.equal(h1.reply.holder, "nori");
  assert.equal(h2.reply.ok, false);
  assert.equal(h2.reply.holder, "nori");
  assert.equal(s.storage.holder, "nori");
  assert.equal(s.memory.refused, 1);

  s = observe(s, h1.reply);
  s = observe(s, h2.reply);
  assert.equal(s.boats.nori.observed, "held");
  assert.equal(s.boats.ada.observed, "refused");
  assert.equal(s.boats.ada.lostTo, "nori");

  // Ada cannot release Nori's mooring.
  const badRel = ask(s, "ada", "release", "ada-2");
  const hBadRel = handle(badRel.state, badRel.message);
  assert.equal(hBadRel.reply.ok, false);
  assert.equal(hBadRel.state.storage.holder, "nori");
}

// 3. Same message arriving twice: idempotent confirmation, no refusal, no double booking.
{
  let s = createBollard("bollard:7");
  const req = ask(s, "ada", "claim", "ada-99");
  s = req.state;

  const first = handle(s, req.message);
  s = first.state;
  assert.equal(first.reply.ok, true);
  assert.equal(first.reply.duplicate, false);

  const second = handle(s, req.message);
  s = second.state;
  assert.equal(second.reply.ok, true);
  assert.equal(second.reply.duplicate, true);
  assert.equal(second.reply.holder, "ada");
  assert.equal(s.storage.holder, "ada");
  assert.equal(s.memory.refused, 0);

  // Duplicate release is also idempotent.
  const rel = ask(s, "ada", "release", "ada-100");
  const rel1 = handle(rel.state, rel.message);
  const rel2 = handle(rel1.state, rel.message);
  assert.equal(rel1.reply.ok, true);
  assert.equal(rel1.reply.duplicate, false);
  assert.equal(rel2.reply.ok, true);
  assert.equal(rel2.reply.duplicate, true);
}

// 4. Sleep clears volatile memory while keeping storage intact.
{
  let s = createBollard("bollard:7");
  const r1 = ask(s, "ada", "claim", "ada-1");
  s = handle(r1.state, r1.message).state;
  const r2 = ask(s, "nori", "claim", "nori-1");
  s = handle(r2.state, r2.message).state;
  assert.equal(s.memory.refused, 1);

  s = sleep(s);
  assert.equal(s.awake, false);
  assert.equal(s.memory.refused, 0);
  assert.equal(s.storage.holder, "ada");

  // Next claim wakes the object and still respects storage.
  const r3 = ask(s, "nori", "claim", "nori-2");
  const h3 = handle(r3.state, r3.message);
  assert.equal(h3.state.awake, true);
  assert.equal(h3.reply.ok, false);
  assert.equal(h3.reply.holder, "ada");
  assert.equal(h3.state.memory.refused, 1);
}

console.log("check.mjs passed: normal path, refusal/loss, duplicate delivery, and sleep/storage.");

import test from "node:test";
import assert from "node:assert/strict";
import { createWorld, policies } from "../src/world.js";
import { run, replay, dispatch } from "../src/engine.js";
import { trial, metrics, tune, compare, workload } from "../src/scenarios.js";
const play = (...cmds) =>
  run(cmds.map((c) => (typeof c === "string" ? { type: c } : c)));
const a = tune(0, "Jazz"),
  b = tune(1, "News"),
  k = "Radio/room/Kitchen";
const count = (w, op) => w.events.filter((e) => e.operation === op).length;
test("same address shares, retarget isolates even after eviction", () => {
  const w = play(a, b, "evict", { type: "move", actor: 1, room: "Studio" }, b);
  assert.equal(w.owners[k].saved.revision, 2);
  assert.equal(w.owners[k].memory, null);
  assert.equal(w.owners["Radio/room/Studio"].saved.revision, 1);
  const x = dispatch(w, { type: "read" });
  assert.deepEqual(x.owners[k].saved, { station: "News", revision: 2 });
  assert.equal(x.owners[k].memory.changes, 0);
  assert.equal(x.owners[k].generation, 2);
  assert.equal(w.owners[k].memory, null);
});
test("placements change paths only", () => {
  const a = trial(),
    b = trial({ place: "Tokyo" });
  assert.deepEqual(a.owners, b.owners);
  assert.deepEqual(a.speakers, b.speakers);
  assert.deepEqual(
    compare(a, b).map((x) => x.metrics.remote),
    [2, 7],
  );
});
test("policy preserves intentions, deterministic JSON replay, event counts and ties", () => {
  for (const [i, policy] of policies.entries()) {
    const w = trial({ policy, seed: 42 });
    assert.deepEqual(w.commands, workload);
    assert.deepEqual(w, trial(w.config));
    assert.deepEqual(w, replay(JSON.parse(JSON.stringify(w))));
    const m = metrics(w.events);
    assert.deepEqual(
      [m.owners, m.peak, m.cross, m.conflicts],
      [
        [1, 9, 0, 0],
        [4, 3, 1, 1],
        [8, 2, 5, 5],
        [4, 3, 0, 0],
      ][i],
    );
    assert.equal(m.cross, count(w, "handoff"));
    assert.equal(m.conflicts, count(w, "conflict"));
    assert.equal(
      m.peak,
      w.events.filter(
        (e) => e.operation === "contact" && e.key === m.busiest[0],
      ).length,
    );
    assert.equal(count(w, "contact"), 9);
  }
  assert.throws(() => compare(play(a), play(b)));
  assert.deepEqual(metrics([]).busiest, []);
});
test("equal cardinality changes who observes q9, preferences survive arbitration", () => {
  const watchers = (policy) =>
    trial({ policy })
      .events.filter((e) => e.request === "q9" && e.operation === "observe")
      .map((e) => e.person);
  assert.deepEqual(watchers("room"), ["Ada", "Ben"]);
  assert.deepEqual(watchers("speaker"), ["Cleo", "Dan"]);
  const w = trial({ policy: "person" });
  assert.equal(w.owners["Radio/person/Dan"].saved.station, "Soul");
  assert.equal(w.speakers.S2.reported.station, "Jazz");
});
test("offline targets coalesce, obsolete reports fail, reconnect does not invent extra replies", () => {
  const w = play("offline", a, b);
  assert.equal(count(w, "acknowledge"), 0);
  assert.equal(w.speakers.S1.reported.revision, 0);
  const x = play(
    "offline",
    a,
    b,
    "online",
    "stale",
    "online",
    "chime",
    "chime",
  );
  assert.equal(count(x, "acknowledge"), 1);
  assert.equal(count(x, "reject report"), 1);
  assert.equal(count(x, "ring"), 1);
  assert.equal(x.speakers.S1.reported.station, "News");
});
test("reply loss follows a start, retry stays local, replacement fences completion", () => {
  const w = play("start");
  assert.equal(w.job.status, "unknown");
  assert.equal(count(w, "reply dropped"), 1);
  assert.equal(count(w, "denied"), 0);
  assert.equal(play("start", "retry", "retry").job.starts.length, 1);
  const x = play("start", "retry", "replace", "old");
  assert.equal(x.job.starts.length, 2);
  assert.equal(count(x, "reject completion"), 1);
  assert.equal(count(x, "commit"), 0);
  assert.equal(
    play("start", "replace", "retry", "finish", "finish").events.filter(
      (e) => e.operation === "commit",
    )[0].source,
    "linuc",
  );
  assert.equal(
    count(play("start", "finish", "replace", "finish"), "commit"),
    1,
  );
  assert.equal(play("finish").job.epoch, 0);
  assert.equal(createWorld().job.status, "idle");
});
test("gateway enforces permission on arrival, read remains available", () => {
  const w = play(
    a,
    { ...a, delay: 1 },
    { type: "permission", allow: false },
    b,
    { type: "advance", by: 1 },
  );
  assert.equal(count(w, "denied"), 1);
  assert.equal(w.owners[k].saved.station, "News");
  const x = play(a, { type: "permission", allow: false }, a);
  assert.deepEqual(x.owners, play(a).owners);
  assert.equal(count(x, "contact"), 1);
  assert.equal(count(dispatch(x, { type: "read" }), "read"), 1);
  assert.equal(
    count(play({ type: "connection", allow: false }, a), "contact"),
    0,
  );
  assert.throws(() => play({ type: "tune", actor: 30, station: "Jazz" }));
  assert.throws(() => play({ type: "save", key: k }));
});
test("delayed independent requests reorder, causal links survive replay, drop never arrives", () => {
  const w = play({ ...a, delay: 3 }, b, { type: "advance", by: 3 });
  assert.deepEqual(
    w.events.filter((e) => e.operation === "save").map((e) => e.request),
    ["q2", "q1"],
  );
  assert.equal(w.events.find((e) => e.time === 3).cause, "e1");
  assert.deepEqual(replay(w), w);
  assert.equal(count(play({ ...a, fault: "drop" }), "request"), 0);
  assert.equal(count(play({ ...a, fault: "duplicate" }), "save"), 2);
  const dirty = play(
    "offline",
    { ...a, delay: 2 },
    { type: "permission", allow: false },
    "start",
  );
  assert.deepEqual(createWorld(dirty.config), play());
});
test("local reservation and external await have different boundaries", () => {
  assert.equal(count(play("tickets"), "reserve"), 1);
  assert.equal(count(play({ type: "tickets", split: true }), "reserve"), 2);
  assert.equal(count(play("async"), "reject snapshot"), 1);
});
test("in-flight address stays fixed, current permission is enforced for every dial and bell", () => {
  const change = { type: "move", actor: 0, room: "Studio" };
  const w = play({ ...a, delay: 2 }, change, { type: "advance", by: 2 });
  assert.equal(w.owners[k].saved.station, "Jazz");
  assert.equal(w.speakers.S2.desired.revision, 0);
  const restricted = play(
    { type: "permission", allow: false },
    "chime",
    "async",
    a,
  );
  assert.equal(count(restricted, "denied"), 3);
  assert.deepEqual(restricted.owners, {});
  assert.deepEqual(restricted.speakers, createWorld().speakers);
});
test("mission restart clears status, invalid retries cannot invent bruh receipts", () => {
  const w = play("start", "retry", "replace", "retry", "old");
  assert.equal(
    w.events.filter((e) => e.operation === "reply").at(-1).source,
    "linuc",
  );
  assert.equal(w.job.status, "running");
  assert.deepEqual(createWorld(w.config).job, {
    epoch: 0,
    starts: [],
    status: "idle",
  });
  assert.equal(count(play("retry"), "reply"), 0);
});
test("eviction is idempotent and changing Studio cannot wake Kitchen", () => {
  const w = play(
    a,
    "evict",
    "evict",
    { type: "move", room: "Studio", actor: 1 },
    b,
  );
  assert.equal(count(w, "evict"), 1);
  assert.equal(w.owners[k].memory, null);
  assert.equal(w.owners[k].saved.station, "Jazz");
});
test("repeated offline and reconnection actions preserve device evidence", () => {
  const w = play("offline", a, "offline", b, "online", "online", "offline");
  assert.equal(count(w, "acknowledge"), 1);
  assert.deepEqual(w.speakers.S1.reported, w.speakers.S1.desired);
  assert.equal(w.speakers.S1.online, false);
  assert.equal(count(play("online"), "acknowledge"), 0);
});

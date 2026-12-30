import { bodyStep } from "./body.js";
import { createWorld, address, rooms, stations } from "./world.js";
export function dispatch(previous, command) {
  const w = structuredClone(previous);
  const c = structuredClone(command);
  const { policy, place } = w.config;
  w.commands.push(c);
  let request = "q" + w.commands.length,
    cause = null;
  function emit(operation, source, destination, fields = {}) {
    const id = "e" + (w.events.length + 1);
    w.events.push(
      structuredClone({
        id,
        run: w.id,
        time: w.time,
        request,
        cause,
        mode: "simulation",
        operation,
        source,
        destination,
        ...fields,
      }),
    );
    cause = id;
    return id;
  }
  function activate(key) {
    const o = (w.owners[key] ??= {
      saved: { station: "Quiet", revision: 0 },
      generation: 0,
      memory: null,
    });
    if (!o.memory) {
      o.memory = { instance: key + "#" + ++o.generation, changes: 0 };
      emit("activate", "runtime", key, {
        key,
        after: o.memory,
        saved: o.saved,
      });
    }
    return o;
  }
  function report(id, target) {
    const s = w.speakers[id];
    if (
      !s.online ||
      target.revision !== s.desired.revision ||
      target.station !== s.desired.station
    )
      return emit("reject report", id, s.desired.key ?? "gateway", {
        reason: s.online ? "obsolete revision" : "offline",
        target,
      });
    const before = s.reported;
    s.reported = { ...target };
    emit("acknowledge", id, target.key, { before, after: s.reported });
  }
  function deliver(id) {
    const s = w.speakers[id],
      t = s.desired;
    if (!s.online)
      return emit("pending", t.key, "outbox", {
        speaker: id,
        target: t,
        reason: "offline",
      });
    if (!t.revision || t.revision === s.reported.revision) return;
    emit("set station", t.key, id, { target: t });
    report(id, t);
  }
  function receive({ actor, speaker, station, read, room }) {
    const p = w.clients[actor],
      key = address(policy, { ...p, room: room ?? p.room }, speaker);
    emit("request", p.remote, p.handler, {
      actor: p.name,
      key,
      origin: p.origin,
      worker: p.origin,
      station,
    });
    if (!p.connected || (!read && !p.write))
      return emit("denied", p.handler, p.remote, {
        reason: p.connected ? "write revoked" : "disconnected",
        key,
      });
    emit("contact", p.handler, key, {
      key,
      origin: p.origin,
      worker: p.origin,
      location: place,
      storage: key,
      remote: p.origin !== place,
    });
    const o = activate(key);
    if (read)
      return emit("read", key, p.remote, { saved: o.saved, memory: o.memory });
    const before = o.saved;
    o.saved = { station, revision: before.revision + 1 };
    o.memory.changes++;
    emit("save", key, key, { key, before, after: o.saved, memory: o.memory });
    for (const observer of w.clients.filter(
      (x) => x.connected && address(policy, x) === key,
    ))
      emit("observe", key, observer.remote, {
        person: observer.name,
        after: o.saved,
      });
    for (const id of policy === "building"
      ? Object.keys(w.speakers)
      : [speaker]) {
      const s = w.speakers[id],
        last = s.desired;
      if (last.key && last.key !== key) {
        // A handoff asks the previous controller to yield this device.
        emit("handoff", key, last.key, { speaker: id });
        if (last.station !== station)
          emit("conflict", last.key, key, {
            speaker: id,
            before: last,
            station,
            reason: "different owners, latest arrival wins output only",
          });
      }
      s.desired = { station, revision: last.revision + 1, key };
      emit("target", key, id + " outbox", { before: last, after: s.desired });
      deliver(id);
    }
  }
  function drain(until) {
    while (w.queue.length && w.queue[0].due <= until) {
      const m = w.queue.shift();
      w.time = m.due;
      request = m.request;
      cause = m.cause;
      receive(m.body);
    }
    w.time = until;
  }
  const p = w.clients[c.actor ?? 0],
    s = w.speakers.S1,
    j = w.job;
  if (!p || !Number.isInteger(c.actor ?? 0)) throw Error("Unknown client");
  function start(executor, lost) {
    const op = "042-01",
      epoch = j.epoch;
    const seen = j.starts.some((x) => x.executor === executor && x.op === op);
    if (!seen) j.starts.push({ executor, op, epoch });
    emit(seen ? "duplicate suppressed" : "start", "mission", executor, {
      op,
      epoch,
    });
    j.status = lost ? "unknown" : "running";
    emit(
      lost ? "reply dropped" : "reply",
      executor,
      lost ? "transport" : "mission",
      { op, epoch, after: j.status },
    );
  }
  switch (c.type) {
    case "body": bodyStep(w,c,emit); break;
    case "tune":
    case "read": {
      const { actor = 0, speaker = p.speaker, station, delay = 0, fault } = c;
      if (
        !Object.hasOwn(w.speakers, speaker) ||
        !Number.isSafeInteger(delay) ||
        delay < 0 ||
        (c.type === "tune" && !stations.includes(station))
      )
        throw Error("Invalid request");
      const body = {
        room: p.room,
        actor,
        speaker,
        station: station ?? null,
        read: c.type === "read",
      };
      const due = w.time + delay;
      const sent = emit("send", p.remote, "transport", { body, due });
      if (fault === "drop") {
        emit("dropped", "transport", "discard", {
          reason: "lost before handler",
        });
        break;
      }
      for (let i = 0; i < (fault === "duplicate" ? 2 : 1); i++)
        w.queue.push({ due, request, cause: sent, body });
      w.queue.sort((a, b) => a.due - b.due);
      drain(w.time);
      break;
    }
    case "advance":
      if (!Number.isSafeInteger(c.by) || c.by < 0)
        throw Error("Invalid duration");
      emit("advance", "clock", "transport", { by: c.by });
      drain(w.time + c.by);
      break;
    case "move":
      if (!rooms.includes(c.room)) throw Error("Unknown room");
      emit("retarget", p.remote, c.room, { before: p.room, after: c.room });
      p.room = c.room;
      p.speaker = "S" + (rooms.indexOf(c.room) + 1);
      break;
    case "permission":
    case "connection": {
      const field = c.type === "permission" ? "write" : "connected";
      if (typeof c.allow !== "boolean") throw Error("Expected boolean");
      emit(field, "gateway", p.remote, { before: p[field], after: c.allow });
      p[field] = c.allow;
      break;
    }
    case "evict": {
      const key = address(policy, p),
        o = w.owners[key];
      if (!o?.memory) {
        emit("inactive", "runtime", key);
        break;
      }
      emit("evict", "runtime", key, {
        before: o.memory,
        after: null,
        saved: o.saved,
      });
      o.memory = null;
      break;
    }
    case "offline":
    case "online":
      s.online = c.type === "online";
      emit(c.type, "S1", "gateway");
      if (s.online) deliver("S1");
      break;
    case "stale": {
      // Inject a deliberately invalid report, even if that target was never sent.
      const old = w.events.findLast(
        (e) =>
          e.operation === "target" &&
          e.destination === "S1 outbox" &&
          e.after.revision < s.desired.revision,
      );
      if (!old)
        emit("unavailable", "test harness", "gateway", {
          reason: "need two targets",
        });
      else {
        emit("inject stale report", "test harness", "S1", {
          target: old.after,
        });
        report("S1", old.after);
      }
      break;
    }
    case "chime":
      if (!p.connected || !p.write) {
        emit("denied", p.handler, p.remote, {
          reason: p.connected ? "write revoked" : "disconnected",
        });
        break;
      }
      if (!s.online) {
        emit("unavailable", "gateway", "outbox", { reason: "offline" });
        break;
      }
      if (!s.chimes.includes("bell-1")) {
        s.chimes.push("bell-1");
        emit("ring", "gateway", "S1", { op: "bell-1" });
      } else emit("duplicate suppressed", "gateway", "S1", { op: "bell-1" });
      emit("reply", "S1", "gateway", { op: "bell-1" });
      break;
    case "tickets": {
      // Each trial has fresh inventory.
      w.tickets = {};
      for (const name of ["Ada", "Ben"]) {
        const key = "Tickets/" + (c.split ? name : "last");
        if (w.tickets[key])
          emit("sold out", key, name, { reason: "already reserved" });
        else {
          w.tickets[key] = name;
          emit("reserve", name, key, { after: name });
        }
      }
      if (Object.keys(w.tickets).length > 1)
        emit("conflict", "sellers", "audit", {
          reason: "two promises for one seat",
        });
      break;
    }
    case "async": {
      const key = address(policy, p);
      if (!p.write || !p.connected) {
        emit("denied", p.handler, p.remote, { reason: "no access" });
        break;
      }
      emit("contact", p.handler, key, {
        key,
        origin: p.origin,
        worker: p.origin,
        location: place,
        storage: key,
        remote: p.origin !== place,
      });
      const revision = activate(key).saved.revision;
      emit("await external", key, "forecast", { revision });
      receive({ actor: 1, speaker: w.clients[1].speaker, station: "Folk" });
      const current = w.owners[key].saved.revision;
      emit(
        current === revision ? "still current" : "reject snapshot",
        "forecast",
        key,
        { revision, current },
      );
      break;
    }
    case "start":
    case "retry":
    case "replace":
    case "old":
    case "finish": {
      if (
        j.status === "complete" ||
        (c.type === "start" ? j.epoch !== 0 : !j.epoch) ||
        (c.type === "replace" && j.epoch !== 1)
      ) {
        emit("refused", "mission", "caller", {
          reason: "invalid assignment transition",
        });
        break;
      }
      if (["start", "replace"].includes(c.type)) {
        j.epoch++;
        j.executor = j.epoch === 1 ? "bruh" : "linuc";
        emit("assign", "mission", j.executor, { epoch: j.epoch });
        start(j.executor, c.type === "start");
      } else if (c.type === "retry") start(j.executor, false);
      else {
        const attempt = c.type === "old" ? j.starts[0] : j.starts.at(-1);
        if (attempt.epoch !== j.epoch)
          emit("reject completion", attempt.executor, "mission", {
            ...attempt,
            reason: "expired epoch",
            current: j.epoch,
          });
        else if (c.type === "old")
          emit("refused", "mission", "caller", { reason: "replace first" });
        else {
          j.status = "complete";
          emit("commit", attempt.executor, "mission", attempt);
        }
      }
      break;
    }
    default:
      throw Error("Unknown command");
  }
  return w;
}
export const run = (commands, config) =>
  commands.reduce(dispatch, createWorld(config));
export const replay = (record) => run(record.commands, record.config);

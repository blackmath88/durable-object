// Deterministic local counter Durable Object model.
// The diagram, visible count, and screen-reader text all derive from these events.

export function createCounterModel(name = "counter") {
  const storage = { count: 0 };
  const events = [];
  let seq = 0;

  function increment(senderId, senderLabel) {
    const before = storage.count;
    events.push({
      seq: ++seq,
      kind: "request",
      senderId,
      senderLabel,
      from: senderId,
      to: "counter",
      label: "+1",
      before,
      after: before,
      text: `${senderLabel} asks ${name} to add one.`,
    });

    const after = before + 1;
    storage.count = after;
    events.push({
      seq: ++seq,
      kind: "save",
      senderId,
      senderLabel,
      from: "counter",
      to: "counter",
      label: String(after),
      before,
      after,
      text: `${name} saves ${after}.`,
    });

    events.push({
      seq: ++seq,
      kind: "reply",
      senderId,
      senderLabel,
      from: "counter",
      to: senderId,
      label: String(after),
      before,
      after,
      text: `${senderLabel} receives ${after}.`,
    });

    return after;
  }

  function runTwoPeople() {
    storage.count = 0;
    events.length = 0;
    seq = 0;
    increment("p1", "First person");
    increment("p2", "Second person");
    return {
      name,
      initialCount: 0,
      finalCount: storage.count,
      events: events.map((e) => ({ ...e })),
    };
  }

  return { name, increment, runTwoPeople };
}

export function deriveStateAt(run, completedCount) {
  const clamped = Math.max(0, Math.min(run.events.length, completedCount));
  let count = run.initialCount;
  const replies = { p1: null, p2: null };
  let saves = 0;

  for (let i = 0; i < clamped; i++) {
    const ev = run.events[i];
    if (ev.kind === "save") {
      count = ev.after;
      saves++;
    } else if (ev.kind === "reply") {
      replies[ev.senderId] = ev.after;
    }
  }

  const lastEvent = clamped > 0 ? run.events[clamped - 1] : null;
  const statusText =
    clamped === 0
      ? `Counter ${run.name} starts at ${run.initialCount}.`
      : clamped >= run.events.length
        ? `First person received ${replies.p1}. Second person received ${replies.p2}. Saved count is ${count}.`
        : lastEvent.text;

  return {
    name: run.name,
    count,
    saves,
    replies,
    completedCount: clamped,
    totalEvents: run.events.length,
    done: clamped >= run.events.length,
    statusText,
  };
}

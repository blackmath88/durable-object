// Named append-only event lists.
// Every application derives its state purely from its event list.
// Idempotency: appending an event whose id already exists in the list is a no-op.

export function createEventStore() {
  const lists = new Map();
  const seeds = new Map();
  let seq = 0;

  function ensure(name, seedFn) {
    if (seedFn && !seeds.has(name)) {
      seeds.set(name, seedFn);
    }
    if (!lists.has(name)) {
      const initial = seeds.has(name) ? seeds.get(name)() : [];
      lists.set(name, initial.map((e) => ({ ...e })));
    }
    return lists.get(name);
  }

  function get(name, seedFn) {
    return ensure(name, seedFn).slice();
  }

  function nextId(prefix = "req") {
    seq += 1;
    return `${prefix}-${seq}`;
  }

  // Append one event or an array of events. Duplicate IDs are ignored.
  function append(name, incoming, seedFn) {
    const list = ensure(name, seedFn);
    const items = Array.isArray(incoming) ? incoming : [incoming];
    const added = [];
    for (const raw of items) {
      if (!raw) continue;
      const id = raw.id ?? nextId(name);
      if (list.some((existing) => existing.id === id)) continue;
      const entry = { ...raw, id };
      list.push(entry);
      added.push(entry);
    }
    return {
      added,
      events: list.slice(),
    };
  }

  function reset(name, seedFn) {
    if (seedFn) seeds.set(name, seedFn);
    const initial = seeds.has(name) ? seeds.get(name)() : [];
    const fresh = initial.map((e) => ({ ...e }));
    lists.set(name, fresh);
    return fresh.slice();
  }

  return { get, append, reset, nextId };
}

export function seedCounterMain() {
  return Array.from({ length: 15 }, (_, i) => ({
    id: `seed-${i + 1}`,
    type: "tap",
    actor: "seed",
  }));
}

// Shared pure model for WebSocket Hibernation applications:
//   1. Sleeping city (`sleeping-city`, Use it)
//   2. The audience is the save file (`save-file`, Bend it)
// Both read one append-only event list: `hib:city`.
// No module-level counters, no Math.random(), no Date.now().

export const HIB_LIST = "hib:city";
export const AUDIENCE_BUILDING = "b1";
export const AUDIENCE_WORDS = ["Doors", "stay", "open", "tonight"];

export const BUILDINGS = [
  {
    id: "b0",
    name: "Elm",
    objectId: "bldg:elm",
    shape: "gable",
    slots: 4,
    defaultNotes: ["4B", "2A", "3A", "1B"],
  },
  {
    id: "b1",
    name: "Oak",
    objectId: "bldg:oak",
    shape: "tower",
    slots: 4,
    defaultNotes: [...AUDIENCE_WORDS],
  },
  {
    id: "b2",
    name: "Ash",
    objectId: "bldg:ash",
    shape: "stepped",
    slots: 4,
    defaultNotes: ["3C", "1D", "2C", "4D"],
  },
  {
    id: "b3",
    name: "Bay",
    objectId: "bldg:bay",
    shape: "flat",
    slots: 4,
    defaultNotes: ["1A", "2B", "3B", "4A"],
  },
];

// Deterministic order for closing/reconnecting phones in "The audience is the save file"
// so Phone 2 ("stay") closes first, leaving "Doors  ____  open  tonight".
export const AUDIENCE_SLOT_ORDER = [1, 2, 0, 3];

export function seedHibCity() {
  return [
    { id: "seed-elm-0", type: "connect", building: "b0", slot: 0, note: "4B", seed: true },
    { id: "seed-elm-1", type: "connect", building: "b0", slot: 1, note: "2A", seed: true },
    { id: "seed-elm-sleep", type: "quiet", building: "b0", seed: true },
    { id: "seed-oak-0", type: "connect", building: "b1", slot: 0, note: "Doors", seed: true },
    { id: "seed-oak-1", type: "connect", building: "b1", slot: 1, note: "stay", seed: true },
    { id: "seed-oak-2", type: "connect", building: "b1", slot: 2, note: "open", seed: true },
    { id: "seed-oak-3", type: "connect", building: "b1", slot: 3, note: "tonight", seed: true },
    { id: "seed-oak-ring", type: "ring", building: "b1", seed: true },
    { id: "seed-ash-0", type: "connect", building: "b2", slot: 0, note: "3C", seed: true },
    { id: "seed-ash-1", type: "connect", building: "b2", slot: 1, note: "1D", seed: true },
    { id: "seed-ash-ring1", type: "ring", building: "b2", seed: true },
    { id: "seed-ash-ring2", type: "ring", building: "b2", seed: true },
  ];
}

function makeInitialBuilding(spec) {
  return {
    id: spec.id,
    name: spec.name,
    objectId: spec.objectId,
    shape: spec.shape,
    awake: false,
    ramRings: 0,
    memory: null,
    wokeJustNow: false,
    readFromStorage: false,
    readAttachments: [],
    storage: {
      name: spec.name,
      sentence: spec.id === AUDIENCE_BUILDING ? [...AUDIENCE_WORDS] : null,
    },
    phones: Array.from({ length: spec.slots }, (_, slot) => ({
      slot,
      open: false,
      note: null,
      everClosed: false,
      reconnectedBlank: false,
    })),
  };
}

function specById(id) {
  return BUILDINGS.find((b) => b.id === id) || null;
}

// Pure projection from the shared append-only `hib:city` event list.
export function deriveCity(events) {
  const list = Array.isArray(events) ? events : [];
  const buildings = BUILDINGS.map(makeInitialBuilding);
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const seenIds = new Set();

  let lastAction = null;
  let userEventCount = 0;

  for (const ev of list) {
    if (!ev || typeof ev !== "object") continue;
    if (ev.id != null) {
      if (seenIds.has(ev.id)) continue;
      seenIds.add(ev.id);
    }

    if (!ev.seed) userEventCount += 1;

    if (ev.type === "quiet") {
      const targets = ev.building ? [byId.get(ev.building)].filter(Boolean) : buildings;
      const slept = [];
      for (const b of targets) {
        if (b.awake) {
          b.awake = false;
          b.ramRings = 0;
          b.memory = null;
          b.wokeJustNow = false;
          b.readFromStorage = false;
          b.readAttachments = [];
          slept.push(b.id);
        }
      }
      if (!ev.seed) {
        lastAction = { kind: "quiet", slept };
      }
      continue;
    }

    if (ev.type === "ring") {
      const b = byId.get(ev.building);
      if (!b) continue;
      for (const other of buildings) {
        if (other !== b) {
          other.wokeJustNow = false;
          other.readFromStorage = false;
          other.readAttachments = [];
        }
      }

      if (!b.awake) {
        b.awake = true;
        b.ramRings = 0;
        b.memory = null; // Constructor runs again: ordinary fields start empty.
        if (ev.reason !== "read") {
          // ... and then the ring that woke it is the first thing it remembers.
          b.ramRings = 1;
          b.memory = "1 ring";
        }
        b.wokeJustNow = true;
        b.readFromStorage = true;
        b.readAttachments = b.phones
          .filter((p) => p.open && p.note != null)
          .map((p) => ({ slot: p.slot, note: p.note }));
        if (!ev.seed) {
          lastAction = {
            kind: "wake",
            building: b.id,
            name: b.name,
            reason: ev.reason || "doorbell",
            recoveredCount: b.readAttachments.length,
            openCount: b.phones.filter((p) => p.open).length,
          };
        }
      } else {
        b.wokeJustNow = false;
        b.readFromStorage = false;
        if (ev.reason === "read") {
          b.readAttachments = b.phones
            .filter((p) => p.open && p.note != null)
            .map((p) => ({ slot: p.slot, note: p.note }));
          if (!ev.seed) {
            lastAction = {
              kind: "read",
              building: b.id,
              name: b.name,
              recoveredCount: b.readAttachments.length,
              openCount: b.phones.filter((p) => p.open).length,
            };
          }
        } else {
          b.ramRings += 1;
          b.memory = b.ramRings === 1 ? "1 ring" : `${b.ramRings} rings`;
          b.readAttachments = [];
          if (!ev.seed) {
            lastAction = {
              kind: "ring",
              building: b.id,
              name: b.name,
              ramRings: b.ramRings,
              memory: b.memory,
            };
          }
        }
      }
      continue;
    }

    if (ev.type === "hangup") {
      const b = byId.get(ev.building);
      if (!b) continue;
      let phone = null;
      if (typeof ev.slot === "number" && b.phones[ev.slot]?.open) {
        phone = b.phones[ev.slot];
      } else {
        for (let i = b.phones.length - 1; i >= 0; i -= 1) {
          if (b.phones[i].open) {
            phone = b.phones[i];
            break;
          }
        }
      }
      if (!phone) continue;
      const lostNote = phone.note;
      phone.open = false;
      phone.note = null;
      phone.everClosed = true;
      phone.reconnectedBlank = false;
      // A closing connection is an event too: webSocketClose() runs, so a sleeping object wakes for it.
      const wasAsleep = !b.awake;
      b.awake = true;
      if (wasAsleep) {
        b.ramRings = 0;
        b.memory = null;
      }
      b.wokeJustNow = wasAsleep;
      b.readFromStorage = wasAsleep;
      b.readAttachments = !wasAsleep ? [] : b.phones
        .filter((p) => p.open && p.note != null)
        .map((p) => ({ slot: p.slot, note: p.note }));
      if (!ev.seed) {
        lastAction = {
          kind: "hangup",
          woke: wasAsleep,
          building: b.id,
          name: b.name,
          slot: phone.slot,
          lostNote,
          openRemaining: b.phones.filter((p) => p.open).length,
        };
      }
      continue;
    }

    if (ev.type === "connect") {
      const b = byId.get(ev.building);
      const spec = specById(ev.building);
      if (!b || !spec) continue;
      let phone = null;
      if (typeof ev.slot === "number" && b.phones[ev.slot] && !b.phones[ev.slot].open) {
        phone = b.phones[ev.slot];
      } else {
        phone = b.phones.find((p) => !p.open) || null;
      }
      if (!phone) continue;
      const wasAsleep = !b.awake;
      const note = ev.note !== undefined ? ev.note : spec.defaultNotes[phone.slot];
      phone.open = true;
      phone.note = note;
      phone.everClosed = false;
      phone.reconnectedBlank = false;
      b.awake = true;
      if (wasAsleep) {
        b.ramRings = 0;
        b.memory = null;
        b.wokeJustNow = true;
        b.readFromStorage = true;
        b.readAttachments = b.phones
          .filter((p) => p.open && p.note != null)
          .map((p) => ({ slot: p.slot, note: p.note }));
      } else {
        b.wokeJustNow = false;
        b.readFromStorage = false;
        b.readAttachments = [];
      }
      if (!ev.seed) {
        lastAction = {
          kind: "connect",
          building: b.id,
          name: b.name,
          slot: phone.slot,
          note,
          woke: wasAsleep,
        };
      }
      continue;
    }

    if (ev.type === "reconnect") {
      const b = byId.get(ev.building);
      if (!b) continue;
      let phone = null;
      if (typeof ev.slot === "number" && b.phones[ev.slot] && !b.phones[ev.slot].open) {
        phone = b.phones[ev.slot];
      } else {
        for (const s of AUDIENCE_SLOT_ORDER) {
          if (b.phones[s] && !b.phones[s].open) {
            phone = b.phones[s];
            break;
          }
        }
      }
      if (!phone) continue;
      const wasAsleep = !b.awake;
      phone.open = true;
      phone.note = null; // New connection arrives without the old socket's attachment.
      phone.reconnectedBlank = true;
      b.awake = true;
      if (wasAsleep) {
        b.ramRings = 0;
        b.memory = null;
        b.wokeJustNow = true;
        b.readFromStorage = true;
        b.readAttachments = b.phones
          .filter((p) => p.open && p.note != null)
          .map((p) => ({ slot: p.slot, note: p.note }));
      } else {
        b.wokeJustNow = false;
        b.readFromStorage = false;
        b.readAttachments = [];
      }
      if (!ev.seed) {
        lastAction = {
          kind: "reconnect",
          building: b.id,
          name: b.name,
          slot: phone.slot,
          woke: wasAsleep,
        };
      }
    }
  }

  const awakeCount = buildings.filter((b) => b.awake).length;
  const openConnections = buildings.reduce(
    (sum, b) => sum + b.phones.filter((p) => p.open).length,
    0,
  );

  return {
    buildings,
    byId,
    awakeCount,
    openConnections,
    lastAction,
    userEventCount,
  };
}

// Pure projection for "The audience is the save file" (`save-file`).
export function deriveSaveFile(events, ui = {}) {
  const city = deriveCity(events);
  const mode = ui?.mode === "with-storage" ? "with-storage" : "attachment-only";
  const oak = city.byId.get(AUDIENCE_BUILDING);

  const slots = oak.phones.map((p, i) => {
    const storedWord = oak.storage.sentence[i];
    const attachmentWord = p.open ? p.note : null;
    const word = mode === "with-storage" ? storedWord : attachmentWord;
    const source =
      attachmentWord != null
        ? "attachment"
        : mode === "with-storage"
          ? "storage"
          : "missing";
    return {
      slot: i,
      label: `Phone ${i + 1}`,
      open: p.open,
      note: attachmentWord,
      storedWord,
      word,
      source,
      reconnectedBlank: p.reconnectedBlank,
      everClosed: p.everClosed,
    };
  });

  const missingSlots = slots.filter((s) => s.word == null).map((s) => s.slot);
  const openCount = slots.filter((s) => s.open).length;
  const nextCloseSlot = AUDIENCE_SLOT_ORDER.find((s) => oak.phones[s].open) ?? null;
  const nextReturnSlot = AUDIENCE_SLOT_ORDER.find((s) => !oak.phones[s].open) ?? null;

  return {
    mode,
    awake: oak.awake,
    memory: oak.memory,
    wokeJustNow: oak.wokeJustNow,
    slots,
    words: slots.map((s) => s.word),
    missingSlots,
    openCount,
    nextCloseSlot,
    nextReturnSlot,
    lastAction: city.lastAction,
    userEventCount: city.userEventCount,
  };
}

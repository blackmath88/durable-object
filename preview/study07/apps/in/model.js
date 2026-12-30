// Pure models for `in/one-fox` and `in/one-typewriter`.
// Mirrors Cloudflare's "Fan in (ingestion buffer)" pattern: hash-routed shards,
// primary-key deduplication (ON CONFLICT DO NOTHING), alarm-flushed parcels of
// at most MAX_BATCH = 100, and idempotent backend deduplication on retry.

export const ONE_FOX_LIST = "in:one-fox";
export const ONE_TYPEWRITER_LIST = "in:one-typewriter";

export const MAX_BATCH = 100;

export function shardForEvent(eventId) {
  let h = 0;
  for (let i = 0; i < eventId.length; i++) {
    h = (h * 31 + eventId.charCodeAt(i)) & 0x7fffffff;
  }
  return h % 2;
}

// --- 1. in/one-fox ---

export const seedOneFox = () => [];

export function deriveOneFox(events) {
  const seen = new Set();
  const shards = [
    { id: 0, rows: new Map(), alarmArmed: false },
    { id: 1, rows: new Map(), alarmArmed: false },
  ];
  const logbook = new Map(); // eventId -> { eventId, species, parcelId }
  let burstSeq = 0;
  let parcelSeq = 0;
  let foxArrivals = 0;
  let ignoredRepeats = 0;
  let redeliveries = 0;
  let lostParcel = null; // { parcelId, shardId, ids }
  let last = null;

  function pendingIn(shardId) {
    const out = [];
    for (const row of shards[shardId].rows.values()) {
      if (!row.flushed) out.push(row);
    }
    return out;
  }

  function insertRow(eventId, species) {
    const shardId = shardForEvent(eventId);
    const shard = shards[shardId];
    if (shard.rows.has(eventId)) {
      ignoredRepeats += 1;
      return { inserted: false, shardId };
    }
    shard.rows.set(eventId, { eventId, species, flushed: false });
    shard.alarmArmed = true;
    return { inserted: true, shardId };
  }

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "fox") {
      foxArrivals += 1;
      const { inserted, shardId } = insertRow("fox-14", "fox");
      last = { kind: "fox", arrival: foxArrivals, inserted, shardId, index };
    } else if (ev.type === "burst") {
      // Inject 120 dawn sightings so one shard exceeds MAX_BATCH (100) and requires two parcels.
      burstSeq += 1;
      let added = 0;
      const speciesList = ["owl", "deer", "hare", "badger"];
      // Deterministic ids: 105 land on shard 0, 15 on shard 1 (verified by shardForEvent)
      let s0 = 0;
      let s1 = 0;
      let k = 0;
      while (s0 < 105 || s1 < 15) {
        const eid = `dawn-${burstSeq}-${++k}`;
        const sh = shardForEvent(eid);
        if (sh === 0 && s0 < 105) {
          s0 += 1;
          if (insertRow(eid, speciesList[k % speciesList.length]).inserted) added += 1;
        } else if (sh === 1 && s1 < 15) {
          s1 += 1;
          if (insertRow(eid, speciesList[k % speciesList.length]).inserted) added += 1;
        }
      }
      last = { kind: "burst", added, index };
    } else if (ev.type === "flush") {
      if (lostParcel) {
        // Retry the exact same parcel: logbook already knows its event_ids!
        const { parcelId, shardId, ids } = lostParcel;
        let newlyLogged = 0;
        for (const eid of ids) {
          const row = shards[shardId].rows.get(eid);
          if (!logbook.has(eid)) {
            logbook.set(eid, { eventId: eid, species: row?.species ?? "track", parcelId });
            newlyLogged += 1;
          }
          if (row) row.flushed = true;
        }
        redeliveries += 1;
        const left = pendingIn(shardId).length;
        shards[shardId].alarmArmed = left > 0;
        lostParcel = null;
        last = {
          kind: "retry-ok",
          parcelId,
          shardId,
          size: ids.length,
          newlyLogged,
          left,
          index,
        };
      } else {
        // Pick the shard with the most pending rows (at least 1)
        const p0 = pendingIn(0);
        const p1 = pendingIn(1);
        if (p0.length === 0 && p1.length === 0) continue;
        const shardId = p0.length >= p1.length ? 0 : 1;
        const batch = (shardId === 0 ? p0 : p1).slice(0, MAX_BATCH);
        parcelSeq += 1;
        const parcelId = `p${parcelSeq}`;
        const ids = batch.map((r) => r.eventId);

        // Logbook receives the parcel and deduplicates by event_id
        for (const row of batch) {
          if (!logbook.has(row.eventId)) {
            logbook.set(row.eventId, { eventId: row.eventId, species: row.species, parcelId });
          }
        }

        if (ev.loseReceipt) {
          // Receipt lost BEFORE UPDATE events SET flushed = 1
          lostParcel = { parcelId, shardId, ids };
          shards[shardId].alarmArmed = true;
          last = {
            kind: "lost-receipt",
            parcelId,
            shardId,
            size: batch.length,
            index,
          };
        } else {
          for (const row of batch) row.flushed = true;
          const left = pendingIn(shardId).length;
          shards[shardId].alarmArmed = left > 0;
          last = {
            kind: "flushed",
            parcelId,
            shardId,
            size: batch.length,
            left,
            capped: batch.length === MAX_BATCH && left > 0,
            index,
          };
        }
      }
    }
  }

  const pending0 = pendingIn(0).length;
  const pending1 = pendingIn(1).length;

  return {
    foxArrivals,
    foxInShard: shards[shardForEvent("fox-14")].rows.has("fox-14"),
    foxShard: shardForEvent("fox-14"),
    foxInLogbook: logbook.has("fox-14"),
    ignoredRepeats,
    redeliveries,
    pending: [pending0, pending1],
    totalPending: pending0 + pending1,
    alarms: [shards[0].alarmArmed, shards[1].alarmArmed],
    logbookCount: logbook.size,
    lostParcel: lostParcel ? { ...lostParcel, ids: [...lostParcel.ids] } : null,
    last,
  };
}

export const ONE_FOX_RULE = `// shard: primary key makes duplicate fox-14 a no-op
sql.exec("INSERT INTO events (event_id, payload) VALUES (?, ?) ON CONFLICT DO NOTHING", id, body);
if ((await storage.getAlarm()) === null) await storage.setAlarm(now + 10_000);
// alarm(): send at most 100 rows, then mark flushed (retry is safe if logbook dedupes event_id)
const batch = sql.exec("SELECT rowid, event_id FROM events WHERE flushed = 0 ORDER BY rowid LIMIT 100").toArray();
if (batch.length === 0) return;
await logbook.record(batch); // keeps each event_id once
sql.exec("UPDATE events SET flushed = 1 WHERE flushed = 0 AND rowid <= ?", batch.at(-1).rowid);`;

// --- 2. in/one-typewriter ---

// Two curated 3x3 bursts where BOTH arrival order (rows) and round-robin (columns)
// read as three crisp, everyday, completely different English words!
export const TYPEWRITER_BURSTS = Object.freeze([
  {
    tables: ["TAP", "ICE", "NET"],
    arrival: "TAP ICE NET",
    roundRobin: "TIN ACE PET",
  },
  {
    tables: ["MOW", "ARE", "PET"],
    arrival: "MOW ARE PET",
    roundRobin: "MAP ORE WET",
  },
]);

export const seedTypewriter = () => [];

export function orderBurst(tables, policy) {
  const letters = [];
  if (policy === "round-robin") {
    const len = Math.max(...tables.map((w) => w.length));
    for (let col = 0; col < len; col++) {
      for (let t = 0; t < tables.length; t++) {
        if (col < tables[t].length) {
          letters.push({ ch: tables[t][col], table: t, pos: col });
        }
      }
    }
  } else {
    for (let t = 0; t < tables.length; t++) {
      for (let col = 0; col < tables[t].length; col++) {
        letters.push({ ch: tables[t][col], table: t, pos: col });
      }
    }
  }
  return letters;
}

export function formatPrinted(letters, count) {
  const slice = letters.slice(0, count).map((l) => l.ch);
  const words = [];
  for (let i = 0; i < slice.length; i += 3) {
    words.push(slice.slice(i, i + 3).join(""));
  }
  return words.join(" ");
}

export function deriveTypewriter(events, ui = {}) {
  const seen = new Set();
  const policy = ui?.policy === "round-robin" ? "round-robin" : "arrival";
  let burstIdx = -1;
  let printed = 0;
  let last = null;

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "burst") {
      burstIdx += 1;
      printed = 0;
      last = { kind: "burst", burstNo: burstIdx + 1, index };
    } else if (ev.type === "step" && burstIdx >= 0 && printed < 9) {
      printed += 1;
      last = { kind: "step", printed, index };
    } else if (ev.type === "drain" && burstIdx >= 0 && printed < 9) {
      printed = 9;
      last = { kind: "drain", printed, index };
    }
  }

  const active = burstIdx >= 0 ? TYPEWRITER_BURSTS[burstIdx % TYPEWRITER_BURSTS.length] : null;
  const ordered = active ? orderBurst(active.tables, policy) : [];
  const text = active ? formatPrinted(ordered, printed) : "";
  const otherPolicy = policy === "round-robin" ? "arrival" : "round-robin";
  const otherText = active ? formatPrinted(orderBurst(active.tables, otherPolicy), printed) : "";

  return {
    policy,
    hasBurst: burstIdx >= 0,
    burstNo: burstIdx + 1,
    tables: active ? active.tables : TYPEWRITER_BURSTS[0].tables,
    ordered,
    printed,
    remaining: active ? 9 - printed : 0,
    text,
    otherText,
    last,
  };
}

export const TYPEWRITER_RULE = `// same buffered burst, two drain queries on the typewriter's alarm:
// 1. Order of arrival:
SELECT table_id, ch FROM buffer ORDER BY seq LIMIT 1;
// 2. One letter per table in turn (round-robin):
SELECT table_id, ch FROM buffer ORDER BY letter_index, table_id LIMIT 1;`;

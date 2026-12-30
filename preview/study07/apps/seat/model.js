// Pure models for `seat/dibs` and `seat/book-a-rest`.
// Mirrors Cloudflare's seat booking tutorial: synchronous SQLite check + claim
// inside one Durable Object, with no await between reading and writing.

export const DIBS_LIST = "seat:dibs";
export const BOOK_A_REST_LIST = "seat:book-a-rest";

export const HOLD_MINUTES = 5;

// --- 1. seat/dibs ---

export const seedDibs = () => [];

export function deriveDibs(events) {
  const seen = new Set();
  let now = 0;
  let hold = null; // { holder: "L" | "R", until: number, alarmRan: boolean }
  let claims = 0;
  let refusals = 0;
  let expiredTakes = 0;
  let last = null;

  function tryClaim(hand, index, race = false) {
    const expiredWithoutAlarm = Boolean(hold && hold.until <= now && !hold.alarmRan);
    if (!hold || hold.until <= now) {
      const prevHolder = hold?.holder ?? null;
      hold = { holder: hand, until: now + HOLD_MINUTES, alarmRan: false };
      claims += 1;
      if (expiredWithoutAlarm) expiredTakes += 1;
      last = {
        kind: race ? "race" : expiredWithoutAlarm ? "expired-claim" : "claim",
        hand,
        loser: race ? (hand === "L" ? "R" : "L") : null,
        prevHolder,
        until: hold.until,
        expiredWithoutAlarm,
        index,
      };
    } else {
      refusals += 1;
      last = {
        kind: "refuse",
        hand,
        holder: hold.holder,
        remaining: hold.until - now,
        sameHand: hold.holder === hand,
        index,
      };
    }
  }

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "claim" && (ev.hand === "L" || ev.hand === "R")) {
      tryClaim(ev.hand, index, false);
    } else if (ev.type === "race") {
      // Both hands reach at the same moment; single-threaded check+claim picks first arrival.
      const first = ev.first === "R" ? "R" : "L";
      const second = first === "L" ? "R" : "L";
      if (!hold || hold.until <= now) {
        tryClaim(first, index, true);
        refusals += 1; // the other hook came away empty
      } else {
        refusals += 2;
        last = {
          kind: "refuse",
          hand: second,
          holder: hold.holder,
          remaining: hold.until - now,
          sameHand: false,
          race: true,
          index,
        };
      }
    } else if (ev.type === "wait") {
      if (!hold || hold.until <= now) continue;
      now = hold.until; // 5 minutes pass, NO cleanup alarm runs
      last = { kind: "wait", now, holder: hold.holder, index };
    }
  }

  const activeHold = hold && hold.until > now ? { ...hold, remaining: hold.until - now } : null;
  const staleTag = hold && hold.until <= now ? { ...hold } : null;

  return {
    now,
    hold: hold ? { ...hold } : null,
    activeHold,
    staleTag,
    claims,
    refusals,
    expiredTakes,
    last,
  };
}

export const DIBS_RULE = `// check and claim are synchronous in one step — no alarm needed to free an expired hold
const row = sql.exec("SELECT holder, until FROM lamp WHERE id = 1").one();
if (row.holder !== null && row.until > now) return { ok: false, holder: row.holder };
sql.exec("UPDATE lamp SET holder = ?, until = ? WHERE id = 1", hand, now + 5);
return { ok: true, holder: hand, until: now + 5 };`;

// --- 2. seat/book-a-rest ---

// Two-bar loop: 8 eighth/quarter beats (Bar 1: 0..3, Bar 2: 4..7)
// Frequencies in Hz for a calm, memorable 8-note two-bar motif (D minor / Dorian)
export const LOOP_NOTES = Object.freeze([
  { beat: 0, label: "D4", staffY: 3, hz: 293.66 },
  { beat: 1, label: "F4", staffY: 2, hz: 349.23 },
  { beat: 2, label: "A4", staffY: 1, hz: 440.00 }, // Ada wants the rest here (beat 3)
  { beat: 3, label: "G4", staffY: 1.5, hz: 392.00 },
  { beat: 4, label: "F4", staffY: 2, hz: 349.23 },
  { beat: 5, label: "E4", staffY: 2.5, hz: 329.63 }, // Ben wants the rest here (beat 6)
  { beat: 6, label: "D4", staffY: 3, hz: 293.66 },
  { beat: 7, label: "A3", staffY: 4, hz: 220.00 },
]);

export const ADA_BEAT = 2;
export const BEN_BEAT = 5;

export const seedBookARest = () => [];

export function deriveBookARest(events) {
  const seen = new Set();
  let round = 1;
  let loopsPlayed = 0; // whole passes heard in current round before or after rest
  let pendingRest = null; // { owner: "A" | "B", beat: number } waiting for next bar
  let activeRest = null; // { owner: "A" | "B", beat: number } sounding now
  let refusedPlayer = null; // "A" | "B" | null
  let last = null;

  for (let index = 0; index < events.length; index++) {
    const ev = events[index];
    if (!ev) continue;
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }

    if (ev.type === "play") {
      loopsPlayed += 1;
      let activated = false;
      if (pendingRest && !activeRest) {
        activeRest = { ...pendingRest };
        pendingRest = null;
        activated = true;
      }
      last = {
        kind: "play",
        loopsPlayed,
        activated,
        activeRest: activeRest ? { ...activeRest } : null,
        index,
      };
    } else if ((ev.type === "claim" || ev.type === "race") && loopsPlayed === 0) {
      continue; // the silence is sold only after the loop was heard whole
    } else if (ev.type === "claim" && (ev.player === "A" || ev.player === "B")) {
      const winner = activeRest || pendingRest;
      if (!winner) {
        const beat = ev.player === "A" ? ADA_BEAT : BEN_BEAT;
        pendingRest = { owner: ev.player, beat };
        refusedPlayer = null;
        last = { kind: "claim", owner: ev.player, beat, index };
      } else {
        refusedPlayer = ev.player;
        last = { kind: "refuse", player: ev.player, winner: winner.owner, index };
      }
    } else if (ev.type === "race") {
      const winner = activeRest || pendingRest;
      const first = ev.first === "B" ? "B" : "A";
      const second = first === "A" ? "B" : "A";
      if (!winner) {
        const beat = first === "A" ? ADA_BEAT : BEN_BEAT;
        pendingRest = { owner: first, beat };
        refusedPlayer = second;
        last = { kind: "race", owner: first, loser: second, beat, index };
      } else {
        refusedPlayer = second;
        last = { kind: "refuse", player: second, winner: winner.owner, index };
      }
    } else if (ev.type === "new-round") {
      round += 1;
      loopsPlayed = 0;
      pendingRest = null;
      activeRest = null;
      refusedPlayer = null;
      last = { kind: "new-round", round, index };
    }
  }

  const sold = Boolean(activeRest || pendingRest);

  return {
    round,
    loopsPlayed,
    pendingRest: pendingRest ? { ...pendingRest } : null,
    activeRest: activeRest ? { ...activeRest } : null,
    sold,
    winner: (activeRest || pendingRest)?.owner ?? null,
    refusedPlayer,
    last,
  };
}

export const BOOK_A_REST_RULE = `// one silence for sale; commit synchronously, apply the next time round
const current = sql.exec("SELECT owner, beat FROM rest WHERE id = 1").one();
if (current.owner !== null) return { ok: false, owner: current.owner };
sql.exec("UPDATE rest SET owner = ?, beat = ?, active_from_pass = ? WHERE id = 1",
  player, beat, pass + 1);
broadcastScore({ owner: player, beat, activeFromPass: pass + 1 });`;

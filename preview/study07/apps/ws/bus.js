// The one ordered log. Connections are live memory; settings are the saved values.
export const seedBus = () => [];
export const people = Object.freeze(["Kit", "Rue", "Sol", "Jin"]);
export const roles = Object.freeze(["keys", "filter", "speaker"]);
const levels = [25, 50, 75, 100];
const speakerDevice = "Speaker";

export function message(s, type, role, actor = s.jobs[role]?.actor) {
  const job = s.jobs[role];
  return { type, role, actor, connection: s.live[actor],
    permission: job && job.actor === actor ? job.permission : undefined };
}

export function nextPerson(s, role) {
  const start = people.indexOf(s.jobs[role]?.actor ?? s.lastOwner[role]);
  return people.map((_, i) => people[(start + i + 1) % people.length])
    .find((actor) => s.live[actor] && actor !== s.dark &&
      !roles.some((job) => s.jobs[job]?.actor === actor));
}

// People whose connection has closed. They can always come back.
export const absent = (s) => people.filter((actor) => !s.live[actor]);

export function replacement(s) {
  return [...people].reverse().find((actor) => actor !== s.lastOwner.keys && actor !== s.dark &&
    actor !== s.lastOwner.speaker && !roles.some((job) => s.jobs[job]?.actor === actor)) ??
    s.lastOwner.keys;
}

export function deriveBus(events) {
  const s = {
    live: { Kit: 1, Rue: 2, Sol: 3, Jin: 4, [speakerDevice]: 5 },
    jobs: { keys: { actor: "Kit", permission: 6 }, filter: { actor: "Rue", permission: 7 },
      speaker: { actor: speakerDevice, permission: 8 } },
    lastOwner: { keys: "Kit", filter: "Rue", speaker: speakerDevice },
    saved: { filter: 50, pitch: 60, loop: [36, 43, 39, 43] },
    held: false, dark: null, pendingClose: null, retired: null, last: null, serial: 8,
  };
  const seen = new Set();
  function grant(role, actor) {
    s.jobs[role] = actor ? { actor, permission: ++s.serial } : null;
    if (actor) s.lastOwner[role] = actor;
    if (role === "keys" || role === "speaker") s.held = false;
  }
  function mark(kind, ev, detail = {}) {
    s.last = { kind, event: ev, ...detail };
  }
  for (const ev of events) {
    if (ev.id != null) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
    }
    const { type, role, actor, connection, permission } = ev;
    if (type === "plug" || type === "pull") {
      if (role !== "keys" && role !== "filter") continue;
      if (type === "pull") {
        if (!s.jobs[role]) continue;
        const old = s.jobs[role].actor;
        grant(role, null);
        mark("pull", ev, { actor: old });
      } else if (actor && actor === nextPerson(s, role)) {
        grant(role, actor);
        mark("plug", ev, { actor });
      }
      continue;
    }
    if (type === "return") {
      if (!people.includes(actor) || s.live[actor]) continue;
      s.live[actor] = ++s.serial;
      mark("return", ev, { actor });
      continue;
    }
    if (type === "join") {
      if (s.jobs[role] || (role !== "keys" && role !== "speaker")) continue;
      const expected = role === "keys" ? replacement(s) : s.lastOwner.speaker;
      if (!actor || expected !== actor || actor === s.dark ||
        roles.some((job) => s.jobs[job]?.actor === actor)) continue;
      if (!s.live[actor]) s.live[actor] = ++s.serial;
      grant(role, actor);
      mark("join", ev, { actor });
      continue;
    }
    if (type === "dark" || type === "close") {
      if ((!people.includes(actor) && actor !== speakerDevice) || !s.live[actor] || s.live[actor] !== connection) continue;
      if (type === "dark") {
        if (role !== "keys" || s.dark || s.jobs.keys?.actor !== actor ||
          s.jobs.keys.permission !== permission) continue;
        s.dark = actor;
        s.pendingClose = { ...ev, type: "close" };
        delete s.pendingClose.id;
        mark("dark", ev, { actor });
      } else {
        const job = roles.find((r) => s.jobs[r]?.actor === actor);
        const released = s.held && (job === "keys" || job === "speaker");
        if (job === "keys" || s.dark === actor)
          s.retired = { type: "hold", role: "keys", actor, connection,
            permission: job === "keys" ? s.jobs.keys.permission : s.pendingClose.permission };
        if (s.dark === actor) {
          s.dark = null;
          s.pendingClose = null;
        }
        delete s.live[actor];
        if (job) grant(job, null);
        mark("close", ev, { actor, released });
      }
      continue;
    }
    if (type === "turn" ? role !== "filter" :
      !["hold", "release", "phrase"].includes(type) || role !== "keys") continue;
    if (!people.includes(actor)) continue;
    const job = s.jobs[role];
    if (!s.live[actor] || s.live[actor] !== connection || (permission != null && job?.permission !== permission)) {
      // A late message is late once. After that, the next phone can be lost.
      if (connection === s.retired?.connection) s.retired = null;
      mark("refused", ev, { actor, current: job?.permission });
      continue;
    }
    if (!job || job.actor !== actor || job.permission !== permission) {
      mark("unplugged", ev, { actor });
      continue;
    }
    if (type === "turn") s.saved.filter = levels[(levels.indexOf(s.saved.filter) + 1) % levels.length];
    if (type === "hold") s.held = Boolean(s.jobs.speaker);
    if (type === "release") s.held = false;
    mark(type, ev, { actor });
  }
  return { ...s, silent: !s.jobs.speaker, loopRunning: Boolean(s.jobs.speaker) };
}

export const muteOption = (ui) => [{
  label: ui?.muted ? "Sound: muted" : "Sound: on",
  active: !ui?.muted,
  patch: { muted: !ui?.muted },
}];

export function busReport(s) {
  const a = s.last;
  if (!a) return "The object passes messages on in one order, while the speaker keeps its own beat.";
  const who = a.actor;
  switch (a.kind) {
    case "dark": return `${who}’s phone went dark, but its permission still counts until the object learns the connection closed.`;
    case "close":
      if (a.event.role === "speaker") return "The room is silent because the speaker phone closed its connection.";
      if (a.event.role === "filter") return "The dial phone left, but the job’s filter setting is still saved.";
      return a.released
        ? `${who}’s connection closed, so the held note ended without changing the saved filter or the speaker’s beat.`
        : `${who}’s connection closed, so its permission ended without changing the saved settings.`;
    case "join":
      return a.event.role === "speaker" ? "The speaker reconnected, so it can keep its own beat again." :
        `${who} gets a new permission and the saved filter at ${s.saved.filter}%, but no key is held.`;
    case "return": return `${who} is connected again, but gets no cable back because the old permission ended with the old connection.`;
    case "refused": return a.event.permission == null
      ? `${who}’s message was refused because the connection is no longer current.`
      : `${who}’s message was refused because permission ${a.event.permission} is no longer current.`;
    case "unplugged": return `${who} played without a keys cable, so the speaker received no note.`;
    case "plug": return a.event.role === "filter"
      ? `${who} now has the dial, but the filter stays at ${s.saved.filter}% because the setting belongs to the job.`
      : `${who} now has the keys, so only their new permission can send notes.`;
    case "pull": return a.event.role === "keys"
      ? `${who}’s keys cable came out, so its notes no longer reach the speaker.`
      : `${who}’s dial cable came out, but the job keeps its saved filter at ${s.saved.filter}%.`;
    case "turn": return `${who} turned the dial, so the object saved the filter at ${s.saved.filter}%.`;
    default:
      if (s.silent) return `${who}’s message arrived in order, but there is no sound because the speaker is gone.`;
      if (s.dark === who) return `${who}’s buffered message still counts because the object has not seen the close yet.`;
      if (a.kind === "release") return `${who} let go, so the note ends and the speaker keeps its own beat.`;
      return a.kind === "phrase"
        ? `${who}’s phrase reached the speaker through the keys cable, so it can play on the speaker’s clock.`
        : `${who} held a key, so the speaker received a note to play on its own clock.`;
  }
}

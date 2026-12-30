export const rooms = ["Kitchen", "Studio", "Library", "Loft"];
export const stations = ["Quiet", "Jazz", "News", "Folk", "Soul"];
export const policies = ["building", "room", "person", "speaker"];
export const people = [
  "Ada",
  "Ben",
  "Cleo",
  "Dan",
  "Eve",
  "Finn",
  "Gia",
  "Hugo",
].map((name, i) => ({
  name,
  remote: "R" + (i + 1),
  room: rooms[i >> 1],
  speaker: "S" + (1 + (i >> 1)),
  origin: i < 6 ? "Basel" : "Tokyo",
  handler: "Worker " + (1 + (i % 2)),
}));
export const address = (policy, p, speaker = p.speaker) =>
  "Radio/" +
  policy +
  "/" +
  { building: "House", room: p.room, person: p.name, speaker }[policy];
export function createWorld({
  policy = "room",
  place = "Basel",
  seed = 1,
} = {}) {
  if (
    !policies.includes(policy) ||
    !["Basel", "Tokyo"].includes(place) ||
    !Number.isSafeInteger(seed)
  )
    throw Error("Invalid configuration");
  const config = { policy, place, seed };
  return {
    config,
    id: [seed, policy, place].join("-"),
    time: 0,
    clients: people.map((p) => ({ ...p, write: true, connected: true })),
    speakers: Object.fromEntries(
      rooms.map((room, i) => [
        "S" + (i + 1),
        {
          room,
          online: true,
          desired: { station: "Quiet", revision: 0 },
          reported: { station: "Quiet", revision: 0 },
          chimes: [],
        },
      ]),
    ),
    owners: {},
    queue: [],
    tickets: {},
    job: { epoch: 0, starts: [], status: "idle" },
    events: [],
    commands: [],
  };
}

import { stations, people } from "./world.js";
import { run } from "./engine.js";
export const tune = (actor, station, extra = {}) => ({
  type: "tune",
  actor,
  station,
  ...extra,
});
export const workload = [
  ...people.map((p, i) => tune(i, stations[1 + (i % 4)])),
  tune(0, "Jazz", { speaker: "S2" }),
];
export const trial = (config) => run(workload, config);
export function metrics(events) {
  const loads = {},
    count = (op) => events.filter((e) => e.operation === op).length;
  for (const e of events)
    if (e.operation === "contact") loads[e.key] = (loads[e.key] ?? 0) + 1;
  const peak = Math.max(0, ...Object.values(loads));
  return {
    owners: Object.keys(loads).length,
    busiest: Object.keys(loads).filter((k) => loads[k] === peak),
    peak,
    cross: count("handoff"),
    conflicts: count("conflict"),
    remote: events.filter((e) => e.operation === "contact" && e.remote).length,
  };
}
export function compare(a, b) {
  if (
    JSON.stringify(a.commands) !== JSON.stringify(b.commands) ||
    a.config.seed !== b.config.seed
  )
    throw Error("Different workload");
  return [a, b].map((w) => ({
    config: w.config,
    metrics: metrics(w.events),
    outputs: Object.values(w.speakers).map((s) => s.reported.station),
  }));
}

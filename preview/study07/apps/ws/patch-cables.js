import { thumbSvg, tCircle, tLine } from "../../draw.js";
import { deriveBus, seedBus, message, nextPerson, absent, people, muteOption, busReport } from "./bus.js";
import { mountBus } from "./stage.js";
import { drawPatch, movePatch } from "./drawing.js";

export default {
  slug: "patch-cables",
  title: "Human patch cables",
  line: "Four people share two cables. Move the keys or the dial mid-phrase and see what stays with the job.",
  use: "bend",
  kind: "simulation",
  list: "ws:bus",
  seed: seedBus,
  defaultUi: { muted: false },
  thumb: () => thumbSvg(
    '<path d="M 8 11 C 27 11 15 33 35 33 M 8 31 C 23 31 18 13 34 13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>' +
    tCircle(7, 11, 3.3, { fill: "currentColor" }) + tCircle(7, 31, 3.3, { fill: "currentColor" }) +
    tLine(33, 13, 39, 13, { sw: 4 }) + tLine(34, 33, 39, 33, { sw: 4 }) +
    tCircle(23, 25, 2.8, { fill: "var(--blue)" }),
  ),
  options: muteOption,
  controls(events) {
    const s = deriveBus(events);
    const dial = s.jobs.filter;
    const keys = s.jobs.keys;
    const from = keys?.actor === s.dark ? nextPerson(s, "keys") :
      keys?.actor ?? (s.live[s.lastOwner.keys] && s.lastOwner.keys !== s.dark
        ? s.lastOwner.keys : people.find((actor) => s.live[actor] && actor !== s.dark));
    const gone = absent(s);
    const next = (role, label) => {
      const actor = nextPerson(s, role);
      const back = !actor && gone.shift(); // nobody free: someone who left returns
      if (back) return { label: `Reconnect ${back}`, event: { type: "return", actor: back } };
      return { label: actor ? `${s.jobs[role] ? "Hand" : "Plug"} the ${label} to ${actor}` : `No one free for the ${label}`,
        disabled: !actor, event: { type: "plug", role, actor } };
    };
    return [
      { label: from ? `Play a phrase as ${from}` : "Play a phrase", primary: true, disabled: !from,
        event: message(s, "phrase", "keys", from) },
      next("filter", "dial"),
      next("keys", "keys"),
      { label: keys || !dial ? "Pull the keys cable" : "Pull the dial cable",
        disabled: !keys && !dial, event: { type: "pull", role: keys ? "keys" : "filter" } },
      { label: "Turn the dial", disabled: !dial, event: message(s, "turn", "filter") },
    ];
  },
  report: (events) => busReport(deriveBus(events)),
  rule: () => `jobs[role] = { actor: nextPerson, permission: ++serial };
// Moving a cable leaves saved.filter alone.
if (live[msg.actor] && live[msg.actor] === msg.connection &&
    jobs.keys?.actor === msg.actor &&
    jobs.keys.permission === msg.permission &&
    jobs.speaker) playOnSpeakersClock(msg);`,
  mount: (stage, options) => mountBus(stage, options, drawPatch, movePatch),
};

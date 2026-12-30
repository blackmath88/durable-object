import { thumbSvg, tRect, tCircle, tLine } from "../../draw.js";
import { deriveBus, seedBus, message, replacement, muteOption, busReport } from "./bus.js";
import { mountBus } from "./stage.js";
import { drawNightBus, moveNightBus } from "./drawing.js";

const report = (events) => busReport(deriveBus(events));

export default {
  slug: "night-bus",
  title: "Night Bus",
  line: "One phone plays keys, one makes sound, and one turns the filter. Lose the keys and listen for what stays.",
  use: "use",
  kind: "simulation",
  list: "ws:bus",
  seed: seedBus,
  defaultUi: { muted: false },
  thumb: () => thumbSvg(
    tRect(2, 14, 11, 17, { fill: "currentColor" }) +
    tLine(14, 23, 30, 23) + tCircle(22, 23, 2.8, { fill: "var(--blue)" }) +
    tRect(30, 9, 12, 27, { stroke: "currentColor" }) +
    tCircle(36, 27, 3.2, { fill: "currentColor" }) +
    tCircle(36, 16, 1.8, { fill: "currentColor" }),
  ),
  options: muteOption,
  controls(events) {
    const s = deriveBus(events);
    const keys = s.jobs.keys;
    const filter = s.jobs.filter;
    const speaker = s.jobs.speaker;
    const actions = [
      s.dark ? { label: "Deliver the close notice", event: s.pendingClose } :
        keys ? { label: s.held ? "Let go of the key" : "Hold a key",
          event: message(s, s.held ? "release" : "hold", "keys") } :
          { label: "Connect replacement keys",
            event: { type: "join", role: "keys", actor: replacement(s) } },
      { label: "Turn the filter", disabled: !filter, event: message(s, "turn", "filter") },
      { label: "Lose the keys phone", disabled: !keys || Boolean(s.dark), event: message(s, "close", "keys") },
      speaker ? { label: "Disconnect the speaker", event: message(s, "close", "speaker") } :
        { label: "Bring back the speaker", event: { type: "join", role: "speaker", actor: s.lastOwner.speaker } },
      s.dark ? { label: "Send a buffered key", event: { ...s.pendingClose, type: "hold" } } :
        s.retired ? { label: "Send a late key from the lost phone", event: s.retired } :
          { label: "Lose keys before the close notice", disabled: !keys, event: message(s, "dark", "keys") },
    ];
    actions[0].primary = true;
    return actions;
  },
  report,
  rule: () => `if (!live[actor] || live[actor] !== connection ||
    (permission != null && keys?.permission !== permission)) refuse();
else if (keys?.actor === actor && keys.permission === permission)
  held = pressed && Boolean(jobs.speaker);
// When the object learns that the keys connection closed:
delete live[actor];
if (keys?.actor === actor) { keys = null; held = false; }
// The filter setting and the speaker’s own loop stay as they were.`,
  mount: (stage, options) => mountBus(stage, options, drawNightBus, moveNightBus),
};

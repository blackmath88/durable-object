import { createWorld, policies } from "./world.js";
import { dispatch, replay } from "./engine.js";
import { trial } from "./scenarios.js";
import { lessons, story } from "./lessons.js";
import { inspect, physical, summary, options } from "./inspector.js";
const $ = (id) => document.getElementById(id);
const main = document.querySelector("main");
$("routes").innerHTML = lessons
  .map((l, i) => '<a href="#' + l.id + '">' + (i + 1) + " " + l.title + "</a>")
  .join("");
let route,
  l,
  w,
  baseline,
  policy,
  place,
  mode,
  request,
  entity = "S1",
  scene,
  delay,
  feedback;
let carry = false;
function reset() {
  route = location.hash.slice(1) || "story";
  l = lessons.find((x) => x.id === route) ?? lessons[0];
  scene = 0;
  delay = 0;
  baseline = null;
  policy = "room";
  place = "Basel";
  mode = "Request";
  feedback = "";
  if (!carry) w = route === "evidence" ? trial() : createWorld();
  else feedback = "Continued with the same house and history";
  carry = false;
  request = w.events.at(-1)?.request;
  render();
}
const button = (id, label, disabled = false) =>
  '<button id="' +
  id +
  '" ' +
  (disabled ? "disabled" : "") +
  ">" +
  label +
  "</button>";
function act(commands) {
  const before = w.events.length;
  feedback = "";
  for (let command of commands) {
    if (typeof command === "string") command = { type: command };
    switch (command.type) {
      case "capture":
        baseline = structuredClone(w);
        feedback = "Baseline saved · " + w.config.policy;
        break;
      case "restore":
        w = replay(baseline);
        policy = w.config.policy;
        feedback = "Baseline restored by replay";
        break;
      case "speaker":
        policy = "speaker";
        feedback = "Speaker selected. Replay to apply.";
        break;
      case "basel":
        place = "Basel";
        w = trial({ place });
        feedback = "Ran the same nine intentions in Basel";
        break;
      case "tokyo":
        place = "Tokyo";
        feedback = "Tokyo selected. Replay to apply.";
        break;
      case "trial":
        w = trial({ policy, place });
        feedback =
          "Replayed all nine intentions from an empty house · " +
          policy +
          " · " +
          place;
        break;
      case "delay":
        delay = 2;
        feedback = "Ada will arrive two ticks later";
        break;
      case "normal":
        delay = 0;
        feedback = "Both envelopes travel immediately";
        break;
      case "race":
        for (const c of [
          { type: "tune", actor: 0, station: "Jazz", delay },
          { type: "tune", actor: 1, station: "News" },
          { type: "advance", by: 2 },
        ])
          w = dispatch(w, c);
        break;
      default:
        w = dispatch(w, command);
    }
  }
  const recent = w.events.slice(before);
  const important = recent.filter((e) =>
    [
      "save",
      "denied",
      "evict",
      "activate",
      "read",
      "pending",
      "acknowledge",
      "reject report",
      "assign",
      "start",
      "duplicate suppressed",
      "reply dropped",
      "reply",
      "commit",
      "reject completion",
      "reserve",
      "sold out",
      "conflict",
      "reject snapshot",
      "ring",
      "refused",
      "unavailable",
      "dropped",
    ].includes(e.operation),
  );
  if (recent.at(-1)?.operation === "denied") {
    const refusal = recent.at(-1);
    feedback =
      refusal.source +
      " refused the request · " +
      refusal.reason +
      ". No owner contacted. Saved state unchanged.";
  }
  if (!feedback)
    feedback = (important.length ? important : recent)
      .map(
        (e) =>
          e.operation +
          " · " +
          e.destination +
          (e.after?.station
            ? " " + e.after.station + " r" + e.after.revision
            : "") +
          (e.reason ? " · " + e.reason : ""),
      )
      .join(" / ");
  request = (recent.findLast((e) => e.operation === "save") ?? w.events.at(-1))
    ?.request;
  if (!feedback) feedback = "No delivery due at tick " + w.time;
  mode = "Request";
}
function controls() {
  const boundary = route === "boundary",
    placement = route === "place";
  const fields = boundary
    ? '<label>Next policy <select id="policy">' +
      options(policies, policy) +
      "</select></label> "
    : placement
      ? '<label>Next city <select id="place">' +
        options(["Basel", "Tokyo"], place) +
        "</select></label> "
      : "";
  return (
    fields +
    l.steps
      .map(([label], i) =>
        button(
          "step" + i,
          label,
          boundary && ((i === 1 && !w.events.length) || (i === 4 && !baseline)),
        ),
      )
      .join(" ") +
    (l.extras.length
      ? "<div>Explore · " +
        l.extras.map(([label], i) => button("extra" + i, label)).join(" ") +
        "</div>"
      : "")
  );
}
function render(focus) {
  const intro = route === "story",
    evidence = route === "evidence",
    multi = ["boundary", "place", "evidence"].includes(route);
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.hash === "#" + route
        ? a.setAttribute("aria-current", "page")
        : a.removeAttribute("aria-current"),
    );
  const header = intro
    ? "<h1>Who remembers?</h1><p>Two people want to change the music in one kitchen.</p><p>" +
      (scene
        ? scene + " / 7 · " + story[scene - 1][0]
        : "Follow Ada’s remote through the house.") +
      "</p>" +
      (scene < 7
        ? button("next", scene ? "Next turn" : "Turn the dial")
        : '<a href="#boundary">What constitutes one object?</a>')
    : evidence
      ? '<h1>What actually happened?</h1><p>Executed locally · nine intentions, room policy. Inspect the last request or select an earlier one.</p><a href="#boundary">Change the boundary</a>'
      : "<h1>" +
        l.question +
        "</h1><p>" +
        l.situation +
        " " +
        l.prediction +
        "</p>" +
        controls();
  const current = w.events.length > 0;
  const specific =
    route === "reply"
      ? "<p>Mission 042 · " +
        w.job.status +
        " · epoch " +
        w.job.epoch +
        " · " +
        w.job.starts.length +
        " physical starts · " +
        w.job.starts.map((x) => x.executor + " (" + x.op + ")").join(", ") +
        "</p>"
      : route === "decide"
        ? "<p>Delay for Ada · " +
          delay +
          " ticks. Accepted in order · " +
          w.events
            .filter((e) => e.operation === "save")
            .map(
              (e) =>
                e.request +
                " " +
                e.after.station +
                " r" +
                e.after.revision +
                " @" +
                e.time,
            )
            .join(" → ") +
          "</p>"
        : "";
  main.innerHTML =
    header +
    " " +
    button("reset", "Reset") +
    ' <a href="#inspect" id="jump">Inspect evidence ↓</a><p role="status">' +
    (feedback || "Ready") +
    " · " +
    w.queue.length +
    " in transit</p>" +
    specific +
    (["radio", "memory", "decide"].includes(route)
      ? '<p><a id="carry" href="#' +
        { radio: "memory", memory: "decide", decide: "offline" }[route] +
        '">Keep this radio → ' +
        {
          radio: "What survives?",
          memory: "Who decides?",
          decide: "Go offline",
        }[route] +
        "</a></p>"
      : "") +
    (!intro && !evidence
      ? "<p><b>Notice</b> · " +
        l.notice +
        "</p>" +
        (current
          ? '<details id="why"><summary>' +
            l.idea +
            "</summary><p>" +
            l.explanation +
            "</p><p>" +
            l.transfer +
            ' <a href="' +
            l.source +
            '">Source ↗</a></p></details>'
          : "")
      : "") +
    (multi
      ? "<p>Each run starts fresh. No storage is moved. Building broadcasts. Other policies tune the requested speaker. On conflict the last arrival controls sound. Separate preferences survive.</p>" +
        (current ? summary(w, baseline) : "")
      : "") +
    (evidence ? "" : physical(w, entity)) +
    '<article id="inspect" tabindex="-1">' +
    inspect(w, entity, request, mode) +
    "</article>" +
    (evidence ? physical(w, entity) : "");
  $("announcer").textContent = feedback;
  if (focus === "next" && !$("next")) focus = "reset";
  if (focus) $(focus)?.focus({ preventScroll: true });
}
main.onclick = (e) => {
  const id = e.target.id;
  if (id === "carry" && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    carry = true;
    return;
  }
  if (id === "jump") {
    e.preventDefault();
    $("inspect").focus();
    $("inspect").scrollIntoView();
    return;
  }
  if (id === "reset") {
    reset();
    $("reset").focus();
    return;
  }
  if (id === "next") act(story[scene++].slice(1));
  else if (/^step|^extra/.test(id))
    act(
      (id.startsWith("step") ? l.steps : l.extras)[Number(id.at(-1))].slice(1),
    );
  else return;
  render(id);
};
main.onchange = (e) => {
  const { id, value } = e.target;
  if (id === "entity") entity = value;
  if (id === "mode") mode = value;
  if (id === "request") request = value;
  if (id === "policy") {
    policy = value;
    feedback = "Selected " + policy + ". Replay to apply.";
  }
  if (id === "place") {
    place = value;
    feedback = "Selected " + place + ". Replay to apply.";
  }
  render(id);
};
window.onhashchange = () => {
  reset();
  window.scrollTo(0, 0);
};
reset();

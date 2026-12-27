import { run } from "./engine.js";
import { workload } from "./scenarios.js";
import { dials } from "./body.js";
import { draw } from "./draw.js";
import { cases } from "./atlas.js";
const $ = (id) => document.getElementById(id);
const chapters = {
  phone: "Unplug the phone",
  body: "Give me a body",
  swap: "Change the object",
  button: "The red button",
  owners: "What gets a name?",
};
const links = {
  atlas: "Atlas",
  code: "Code",
  lab: "Lab",
  mission: "The missing reply",
  original: "Original Atlas",
  north: "Original story",
  prototype: "Prototype",
};
const studies = {
  code: [
    "design/catalogue/index.html#kv",
    "Related Cloudflare source examples · illustrated",
  ],
  original: ["design/atlas/index.html", "18 illustrated cases"],
  north: ["design/north-star/index.html", "Original illustration"],
  mission: ["story.html#mission", "Executable Mission"],
  prototype: ["prototype/index.html", "Original prototype"],
  lab: ["lab.html#boundary", "Eight simulations"],
};
const roles = ["Remote", "Keyboard", "Only player"];
const steps = [
  "radio",
  "A",
  "screen",
  "knob",
  "turn",
  "play",
  "report",
  "remove",
  "turn",
  "try",
  "B",
  "late",
  "play",
  "report",
];
const prompts = [
  "Add speaker A",
  "Add a display",
  "Add a knob",
  "Turn to Harbour",
  "Play on A",
  "Receive A’s report",
  "Disconnect A",
  "Turn to Pines",
  "Try screen as speaker",
  "Bind speaker B",
  "Deliver A’s old report",
  "Play on B",
  "Receive B’s report",
  "Keep the body →",
];
const command = (action, choice) => ({ type: "body", action, choice });
const button = (id, label, primary = false, extra = "") =>
  `<button class="btn ${primary ? "p" : ""}" data-do="${id}" ${extra}>${label}</button>`;
const options = (items, active) =>
  '<div class="seg">' +
  items
    .map((x) => button(x, x, false, 'aria-pressed="' + (x === active) + '"'))
    .join("") +
  "</div>";
let state, world, scene, trace, hold, timer;
const legacy = [
  "radio",
  "memory",
  "decide",
  "boundary",
  "place",
  "offline",
  "reply",
  "permission",
  "story",
  "evidence",
];
const route = () => location.hash.slice(1) || "phone";
function initial(page) {
  return {
    page,
    commands:
      page === "phone"
        ? [command("begin", roles[0])]
        : page === "button"
          ? [command("drum")]
          : page === "body"
            ? [command("radio")]
            : page === "swap"
              ? [...steps.map((x) => command(x))]
              : [],
    case: 0,
  };
}
function save(next, replace = false) {
  history[replace ? "replaceState" : "pushState"](next, "", "#" + next.page);
  load();
}
function load() {
  clearTimeout(timer);
  scene = route();
  if (legacy.includes(scene)) {
    location.replace("lab.html#" + scene);
    return;
  }
  if (!Object.hasOwn(chapters, scene) && !Object.hasOwn(links, scene))
    scene = "phone";
  state = history.state?.page === scene ? history.state : initial(scene);
  if (!history.state?.page) history.replaceState(state, "");
  if (!studies[scene]) {
    sessionStorage.setItem("living-" + scene, JSON.stringify(state));
    if (scene !== "atlas") sessionStorage.setItem("lastStory", scene);
  }
  render();
}
const recall = (page) =>
  JSON.parse(sessionStorage.getItem("living-" + page) || "null") ||
  initial(page);
function go(page) {
  const next = recall(page);
  if (studies[page]) next.from = state;
  next.previous = true;
  save(next);
}
function nav() {
  const entries = { ...chapters, ...links };
  const link = (k) =>
    `<a href="#${k}" ${scene === k ? 'aria-current="page"' : ""}>${entries[k]}</a>`;
  $("menu").innerHTML =
    "<b>Story</b>" +
    Object.keys(chapters).map(link).join("") +
    "<b>Explore</b>" +
    Object.keys(links).slice(0, 3).map(link).join("") +
    "<b>Studies</b>" +
    Object.keys(links).slice(3).map(link).join("");
  $("jump").innerHTML = Object.entries(entries)
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join("");
  $("jump").value = scene;
}
function render() {
  const study = studies[scene];
  $("app").hidden = !!study;
  $("study").hidden = !study;
  $("study").innerHTML = "";
  if (study) {
    $("study").innerHTML =
      '<header><a href="#phone" id="return">← Return</a>' +
      study[1] +
      '</header><iframe title="' +
      study[1] +
      '" src="' +
      study[0] +
      '"></iframe>';
    return;
  }
  nav();
  const commands = state.commands;
  world = run(commands);
  let s = world.body,
    last = world.events.at(-1),
    action = commands.at(-1)?.action;
  let title = chapters[scene],
    copy = last?.caption || "",
    fine = "",
    say = "",
    act = "",
    n = commands.length;
  trace = {
    coordinator:
      s &&
      Object.fromEntries(
        Object.entries(s).filter(
          ([k]) => !["cutaway", "gain", "delayed"].includes(k),
        ),
      ),
    simulatorOnly: { ...s?.cutaway, gain: s?.gain, inTransit: s?.delayed },
    events: world.events,
  };
  const primary = (id, label) => button(id, label, true);
  if (scene === "phone") {
    title = "If you unplug this phone, does the music stop?";
    say = "Ada & Ben · bar 8 · " + s.role;
    if (action === "begin") act = primary("unplug", "Unplug the phone");
    else if (action === "strip") {
      title = "What stayed?";
      say = "Saved · two parts · 720 Hz";
      act = primary("body", "Give me a body →");
    } else {
      if (!s.connected && s.role !== "Only player")
        act = primary(
          roles[roles.indexOf(s.role) + 1],
          "Try as " + (s.role === "Remote" ? "keyboard" : "player"),
        );
      else if (action === "unplug")
        act = primary("restore", "Restore on a new phone");
      else
        act =
          primary("strip", "Remove the equipment") +
          (action === "restore" ? button("start", "Start") : "");
      if (s.report?.stale)
        fine = "Last player report is stale. The set cannot hear the silence.";
    }
    if (action !== "strip" && (action !== "begin" || state.previous))
      act += options(roles, s.role);
    if (s.role !== "Remote" && action !== "strip")
      act += button("reset", "Reset story");
  } else if (scene === "body" || scene === "swap") {
    const output = s.report?.stale
      ? s.report.output + " (stale)"
      : s.report?.output;
    say =
      "Saved · " +
      dials[s.name][s.settings[s.name]] +
      (s.unit
        ? "   /   " + s.unit + (output ? " reports " + output : " · unknown")
        : s.last
          ? "   /   A · stale"
          : "");
    if (scene === "body") {
      title =
        n < 7
          ? "Give me a body."
          : n <= 8
            ? "Take the speaker away."
            : "Same radio, new speaker.";
      act = primary(steps[n] || "swap", prompts[n - 1]);
      if (s.last && !s.report)
        fine =
          "Last heard from A at tick " +
          s.last.at +
          " · " +
          s.last.output +
          " (stale).";
    } else {
      title = "Keep the body. Change the object.";
      if (action === "report" && n === steps.length)
        copy =
          "Leave the speaker, display and knob in place. Which job should the knob do next?";
      fine =
        "Build " +
        s.build +
        " · binding " +
        s.generation +
        " · " +
        (s.rule || "manual") +
        " · " +
        (s.name === "Clock"
          ? "simulated 06:45"
          : s.name === "Departures"
            ? "fictional timetable"
            : "speaker " + s.cutaway.B);
      act =
        options(Object.keys(dials), s.name) + primary("turn", "Turn the knob");
      if (s.name === "Radio") {
        if (s.pending)
          act = primary(
            action === "stop" ? "deliver" : "stop",
            action === "stop" ? "Deliver late Play" : "Stop locally",
          );
        else {
          if (action === "play") act += button("report", "Receive report");
          else if (s.cutaway.B !== dials.Radio[s.settings.Radio])
            act += button("play", "Play on B");
          act += button("schedule", "Queue bulletin");
        }
      }
      act += button("button", "Try the red button →");
    }
  } else if (scene === "button") {
    title = s.checked ? "Check the assignment." : "Can a drum take a photo?";
    say =
      (s.checked ? "Checked" : "Naive") +
      " · " +
      s.frames +
      " fictional frame" +
      (s.frames === 1 ? "" : "s");
    if (s.frames)
      act = s.checked
        ? primary("owners", "What gets a name? →")
        : primary("fix", "Rewind & check grants");
    else if (s.held)
      act =
        s.name === "Drum"
          ? primary("shutter", "Switch to shutter")
          : primary("up", "Release");
    else if (s.name === "Shutter" && !s.camera)
      act =
        primary("authorise", "Authorise the booth") +
        button("down", "Try without permission");
    else
      act = primary(
        "down",
        s.name === "Drum" ? "Press & keep down" : "Press again",
      );
    if (s.name === "Drum" && !s.held)
      fine = "Hold the red circle through the switch, or use the steps below.";
  } else if (scene === "owners") {
    title = "What deserves its own name?";
    const policy = state.policy || "room",
      done = !!state.prediction;
    world = run(workload.slice(0, done ? 9 : 8), { policy });
    const events = world.events.filter((e) => e.request === "q9");
    const seen = events
      .filter((e) => e.operation === "observe")
      .map((e) => e.person);
    const saved = events.find((e) => e.operation === "save");
    const key = saved?.key;
    s = { keys: Object.keys(world.owners), policy, key, seen };
    trace = { ...s, events, speaker: world.speakers.S2 };
    say =
      s.keys.length +
      " " +
      policy +
      " owners · Studio speaker · " +
      world.speakers.S2.reported.station;
    copy = done
      ? key +
        " saved " +
        saved.after.station +
        ". " +
        seen.join(" and ") +
        " saw the change. The Studio speaker reports " +
        world.speakers.S2.reported.station +
        "."
      : "Ada is in Kitchen, borrowing the Studio speaker. She asks for Jazz. Who sees request nine?";
    fine = done
      ? "You predicted " +
        state.prediction +
        ". " +
        (policy === "speaker"
          ? "Same requests, different subscribers."
          : "Keep the world. Change the boundary. Run it again.")
      : "One object per " + policy + ". Predict the audience.";
    act = done
      ? policy === "room"
        ? primary("policy", "Change to speakers")
        : primary("lab", "Open the lab →") + button("policy", "Change to rooms")
      : button("Ada and Ben", "Ada and Ben") +
        button("Cleo and Dan", "Cleo and Dan");
  } else {
    const row = cases[state.case],
      playable = ["body", "button"].includes(row[5]);
    title = row[0];
    copy = state.reveal ? row[5] : row[4];
    say = "Inverted objects · " + (state.case + 1) + " of 12";
    fine = playable ? "Playable simulation" : "Authored illustration";
    act = playable
      ? primary("playCase", "Try it →")
      : primary("reveal", state.reveal ? "Predict again" : "Reveal");
    act +=
      button("nextCase", "Next example") +
      button("original", "Original Atlas · 18");
    $("menu").innerHTML =
      '<a href="#phone">← Story</a><b>Inverted objects</b>' +
      cases
        .map(
          ([name], i) =>
            `<button data-do="case${i}" ${i === state.case ? 'aria-current="page"' : ""}>${name}</button>`,
        )
        .join("") +
      '<a href="#original">Original Atlas</a>';
  }
  $("drawing").innerHTML = draw(
    scene,
    s,
    action,
    cases[state.case],
    state.reveal,
  );
  $("say").textContent = (scene === "atlas" ? "" : "Simulation · ") + say;
  $("hd").textContent = title;
  $("tx").textContent = copy;
  $("fine").textContent = fine;
  $("tx").style.color = last?.refusal ? "var(--alert)" : "";
  $("act").innerHTML = act;
  $("drawing").classList.toggle(
    "canTurn",
    !!$("act").querySelector('[data-do="turn"]'),
  );
  $("drawing").setAttribute("role", "img");
  $("drawing").setAttribute(
    "aria-label",
    [...$("drawing").querySelectorAll("text")]
      .filter((t) => !t.closest(".leave"))
      .map((t) => t.textContent)
      .join(", "),
  );
  $("n").innerHTML =
    scene === "atlas"
      ? '<button data-do="storyReturn">← Story</button>'
      : '<button class="plain" data-do="inspect">Evidence</button>';
  $("back").disabled = !state.previous;
  $("again").textContent = scene === "atlas" ? "Reset" : "Replay";
}
function step(action, choice) {
  const next = {
    ...state,
    commands: [...state.commands, command(action, choice)],
    previous: true,
  };
  save(next);
}
function perform(id) {
  if (id === "inspect") {
    document.querySelector("pre").textContent = JSON.stringify(trace, null, 2);
    document.querySelector("dialog").showModal();
    return;
  }
  if (id === "storyReturn") return go(sessionStorage.lastStory || "phone");
  if (id === "reset") return save(initial(scene));
  if (id === "playCase") return save(initial(cases[state.case][5]));
  if (id === "swap") return save({ ...state, page: "swap" });
  if (chapters[id] || links[id])
    return save({
      ...initial(id),
      previous: true,
      ...(studies[id] ? { from: state } : {}),
    });
  if (roles.includes(id))
    return save({
      ...initial("phone"),
      commands: [command("begin", id)],
      previous: true,
    });
  if (Object.hasOwn(dials, id)) return step("swap", id);
  if (id === "fix")
    return save({
      ...initial("button"),
      commands: [command("drum", "checked")],
      previous: true,
    });
  if (id === "policy")
    return save({
      ...state,
      policy: state.policy === "speaker" ? "room" : "speaker",
      prediction: null,
      previous: true,
    });
  if (id.includes(" and "))
    return save({ ...state, prediction: id, previous: true });
  if (id === "reveal")
    return save({ ...state, reveal: !state.reveal, previous: true });
  if (id === "nextCase" || id.startsWith("case"))
    return save({
      ...state,
      case: id === "nextCase" ? (state.case + 1) % 12 : +id.slice(4),
      reveal: false,
      previous: true,
    });
  step(id);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  if (a && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    if (a.id === "return")
      save(state.from || recall(sessionStorage.lastStory || "phone"));
    else go(a.hash.slice(1));
    return;
  }
  if (
    e.target.closest("[data-knob]") &&
    $("act").querySelector('[data-do="turn"]')
  )
    return perform("turn");
  const id = e.target.closest("[data-do]")?.dataset.do;
  if (!id) return;
  perform(id);
  if (id !== "inspect" && !$("app").hidden) {
    const next =
      (!roles.includes(id) &&
        document.querySelector('#act [data-do="' + id + '"]')) ||
      document.querySelector("#act .p,#act button");
    next?.focus({ preventScroll: true });
    if (next?.getBoundingClientRect().bottom > innerHeight)
      next.scrollIntoView({ block: "nearest" });
  }
});
$("drawing").onpointerdown = (e) => {
  if (
    scene !== "button" ||
    !e.target.matches("circle.wrong") ||
    world.body.held ||
    world.body.frames ||
    world.body.name !== "Drum"
  )
    return;
  e.preventDefault();
  hold = e.pointerId;
  $("drawing").setPointerCapture(hold);
  step("down");
  timer = setTimeout(() => step("shutter"), 1000);
};
$("drawing").onpointerup = (e) => {
  if (e.pointerId === hold && scene === "button" && world.body.held) step("up");
  hold = null;
};
$("drawing").onpointercancel = () => {
  clearTimeout(timer);
  hold = null;
};
$("jump").onchange = (e) => go(e.target.value);
$("again").onclick = () =>
  save(
    scene === "phone"
      ? { ...initial(scene), previous: true, commands: [state.commands[0]] }
      : initial(scene),
  );
$("back").onclick = () => history.back();
$("pause").onclick = () => {
  $("pause").textContent = document.body.classList.toggle("paused")
    ? "Resume"
    : "Pause";
};
window.addEventListener("popstate", load);
load();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});

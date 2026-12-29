import { run, dispatch } from "./engine.js";
import { tune } from "./scenarios.js";
import { box, line, group, label, owner } from "./draw.js";

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const href = (n) => (n === 11 ? "#advanced" : "#level-" + pad(n));
const jazz = tune(0, "Jazz");
const read = { type: "read", actor: 1 };

// Each example is a short input to the existing lab. The result comes from its trace.
const examples = [
  [
    "memory",
    "Restart",
    "What survives a restart?",
    "Save Jazz, evict the instance and read again. The new field starts at zero. Storage keeps the station. The marked line drops the field, while saved is untouched.",
    [jazz, { type: "evict" }, read],
    "o.memory = null;",
    "Jazz · 0 changes",
    (w) => {
      const e = w.events.at(-1);
      return e.saved.station + " · " + e.memory.changes + " changes";
    },
  ],
  [
    "radio",
    "Two remotes",
    "How do clients share state?",
    "Ada tunes Kitchen to Jazz. Ben asks for Kitchen with his own remote. Both reach one saved station.",
    [jazz, read],
    "o.saved = { station, revision: before.revision + 1 };",
    "Jazz · revision 1",
    (w) => {
      const v = w.events.at(-1).saved;
      return v.station + " · revision " + v.revision;
    },
  ],
  [
    "decide",
    "One claim",
    "What if both act together?",
    "Two listeners claim one seat. One seller checks and saves in a single turn. Waiting on outside work can let another request in.",
    [{ type: "tickets", split: false }],
    "if (w.tickets[key])",
    "Ada · Ben refused",
    (w) =>
      w.tickets["Tickets/last"] +
      " · " +
      w.events.find((e) => e.operation === "sold out").destination +
      " refused",
  ],
  [
    "permission",
    "Permission",
    "Who may change it?",
    "Ada saves Jazz. Revoke her write access and try News. Knowing the name still lets her ask, but the caller check blocks the write.",
    [
      jazz,
      { type: "permission", allow: false },
      tune(0, "News"),
      { type: "read" },
    ],
    "if (!p.connected || (!read && !p.write))",
    "Denied · revision 1",
    (w) =>
      (w.events.some((e) => e.operation === "denied") ? "Denied" : "Allowed") +
      " · revision " +
      w.events.at(-1).saved.revision,
  ],
  [
    "reply",
    "Lost reply",
    "What if the reply disappears?",
    "The lab uses a job. Its reply goes missing. Retry the same operation ID on the same executor. The recorded start prevents another start.",
    [{ type: "start" }, { type: "retry" }],
    "if (!seen) j.starts.push({ executor, op, epoch });",
    "042-01 · 1 start",
    (w) => w.job.starts[0].op + " · " + w.job.starts.length + " start",
  ],
  [
    "offline",
    "Offline",
    "What if a device disappears?",
    "Disconnect S1 after Jazz. Ask for News. The speaker still reports Jazz until it reconnects. Then inject the old report.",
    [
      jazz,
      { type: "offline" },
      tune(0, "News"),
      { type: "online" },
      { type: "stale" },
    ],
    "target.revision !== s.desired.revision ||",
    "News · old report rejected",
    (w) =>
      w.speakers.S1.reported.station +
      " · " +
      (w.events.at(-1).operation === "reject report"
        ? "old report rejected"
        : "check trace"),
  ],
  [
    "boundary",
    "Boundaries",
    "When do we need more than one object?",
    "Kitchen plays Jazz. Studio asks for News on the same speaker while it is offline. The rooms save independently. Can either guarantee what the speaker plays?",
    [jazz, { type: "offline" }, tune(2, "News", { speaker: "S1" })],
    "if (last.key && last.key !== key) {",
    "Jazz reported · News pending",
    (w) => {
      const s = w.speakers.S1;
      return s.reported.station + " reported · " + s.desired.station +
        (w.events.at(-1).operation === "pending" ? " pending" : " delivered");
    },
  ],
];
const titles = ["Worker", "Storage", "Names", ...examples.map((x) => x[1])];
const questions = [
  "What can a Worker do?",
  "Who remembers?",
  "What does a name buy me?",
  ...examples.map((x) => x[2]),
];
const texts = [
  "Picture a Durable Object as a Worker with its own memory. Its name brings you back. First try a Worker that starts each request at zero.",
  "Send both requests to alpha. Each increment writes to its own SQLite storage. What happens if the second request starts fresh instead?",
  "Visit alpha, then beta, then alpha again. Each name reaches a separate counter. Try changing the middle request.",
];
const routes = [
  ["stateless", "stateless"],
  ["alpha", "alpha"],
  ["alpha", "beta", "alpha"],
];
// What answers request 2, shortened. The real counter keeps its value in storage only.
const handler = (name, level) =>
  name === "stateless"
    ? {
        lines: [
          "// Worker, once per request",
          "let count = 0;",
          "count += 1;",
          "return Response.json({ count });",
        ],
        key: "let count = 0;",
      }
    : {
        lines: [
          "// Worker, the name picks the object",
          `const id = env.COUNTERS.idFromName("${name}");`,
          "const count = await env.COUNTERS.get(id).increment();",
          "return Response.json({ count });",
          "// Object, if it used a field",
          "this.count += 1; // gone after a restart",
          "// Object, as it runs here",
          "UPDATE counter SET value = value + 1 // stored",
        ],
        key:
          level === 3
            ? `const id = env.COUNTERS.idFromName("${name}");`
            : "UPDATE counter SET value = value + 1 // stored",
      };
// Say why, from the route and the actual reply rather than from the level.
function because(names, counts, guess) {
  const [first, second] = names;
  const reason =
    second === "stateless"
      ? "The Worker starts at 0 for every request, so nothing from request 1 is left."
      : first === second
        ? `Both requests reached ${second}. Request 1 stored ${counts[0]}, and request 2 added to it.`
        : `${second} has its own storage, and request 1 went to ${first === "stateless" ? "the Worker" : first}. So ${second} starts at 1.`;
  return (Number(guess) === counts[1] ? "As you predicted. " : "Not what you predicted. ") + reason;
}
const endpoint = (names) => "/run/" + names.join("/");
const runCounter = async (names) => {
  const response = await fetch(endpoint(names), {
    method: "POST",
    headers: { "x-lesson": "1" },
  });
  if (!response.ok) throw Error("Runtime unavailable");
  return response.json();
};
function picture(left, right, value) {
  $("drawing").innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 440 230">' +
    line(148, 105, 305, 105) +
    box(98, 105, 106, 64) +
    label(98, 111, left) +
    group(308, 105, owner(right, value)) +
    "</svg>";
}
function show(event) {
  if (location.hash && !/^#(level-(0[1-9]|10)|advanced)$/.test(location.hash))
    return;
  const n =
    location.hash === "#advanced" ? 11 : Number(location.hash.slice(7)) || 1;
  const i = n - 1,
    ex = examples[i - 3];
  if (n === 11 && $("jump").length === 10)
    $("jump").add(new Option("Epilogue", href(n)));
  else if (n !== 11) $("jump").querySelector('[value="#advanced"]')?.remove();
  $("jump").value = href(n);
  for (const b of $("menu").children) {
    if (b.value === href(n)) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  }
  $("n").textContent = n === 11 ? "Epilogue" : pad(n) + " / 10";
  $("back").disabled = n === 1;
  $("back").onclick = () => (location.hash = href(n - 1));
  $("again").textContent = "Reset";
  $("again").onclick = show;
  $("hd").textContent = questions[i] ?? "What if the object is the radio?";
  document.title = $("hd").textContent + " · Durable Objects";
  $("tx").textContent =
    texts[i] ??
    ex?.[3] ??
    "Explore our hypotheses about giving an object a body. These are illustrated experiments, separate from platform behaviour.";
  $("fine").textContent =
    n === 1
      ? "The dot is a sketch. A field can vanish on restart. A stored value survives."
      : "";
  $("say").textContent = ex
    ? "Browser simulation · " + ex[1]
    : "Local counter · starts fresh on each run";
  $("copy").scrollTop = 0;
  if (event) $("hd").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  const act = $("act");
  if (n === 11) {
    picture("Remote", "Radio", "Jazz");
    $("say").textContent = "Optional · illustrated hypotheses";
    act.innerHTML =
      '<a href="#phone">Unplug the phone</a><a href="#body">Give me a body</a><a href="#swap">Change the object</a><a href="#button">The red button</a><a href="#owners">What gets a name?</a><a href="#atlas">Atlas</a><a href="#code">Catalogue</a><a href="#lab">Lab</a><a href="#level-01">Back to level 1</a>';
    return;
  }
  act.innerHTML =
    '<div id="snippet"><small></small><pre><code></code></pre></div>' +
    (ex
      ? ""
      : '<label>Second request <select id="route"><option>stateless</option><option>alpha</option><option>beta</option></select></label><label>Predict its reply <select id="guess"><option value="">Choose</option><option>1</option><option>2</option></select></label>') +
    '<button class="btn p" id="run">Run example</button><output aria-live="polite"></output><p id="why" role="status"></p><a id="lablink"></a><a id="next"></a>';
  $("next").href = href(n + 1);
  $("next").textContent =
    n === 10
      ? "Optional · What if the object is the radio?"
      : "Next · " + questions[n];
  const lab = $("lablink");
  lab.href = "lab.html#" + (ex?.[0] ?? "memory");
  lab.textContent = ex
    ? "Explore the animated lab"
    : "Open the memory simulation";
  const output = act.querySelector("output"),
    button = $("run");
  const code = act.querySelector("code");
  const paths = routes[i]?.slice();
  const draw = () => {
    picture(
      ex ? "Client" : "Worker",
      ex ? ex[1] : n === 1 ? "Memory" : paths[1],
      "?",
    );
    code.replaceChildren();
    const excerpt = ex
      ? dispatch.toString().split("\n")
      : handler(paths[1], n).lines;
    const changed = excerpt.findIndex(
      (l) => l.trim() === (ex ? ex[5] : handler(paths[1], n).key),
    );
    if (changed < 0) throw Error("Source excerpt missing");
    const [before, after] = [
      [5, 1],
      [1, 2],
      [0, 6],
      [0, 5],
      [1, 5],
      [2, 7],
      [2, 11],
    ][i - 3] ?? [changed, excerpt.length];
    for (const line of excerpt.slice(changed - before, changed + after)) {
      const element = document.createElement(
        line === excerpt[changed] ? "mark" : "span",
      );
      element.textContent = line.trim();
      code.append(element, "\n");
    }

    output.textContent = ex ? "Expect " + ex[6] : "";
    $("why").textContent = "";
  };
  act.querySelector("small").textContent = ex
    ? "src/engine.js · simulation excerpt"
    : "Shortened handler for request 2";
  if (paths) {
    $("route").value = paths[1];
    $("route").onchange = (e) => {
      paths[1] = e.target.value;
      $("guess").value = "";
      draw();
    };
  }
  draw();
  let interrupted;
  button.onclick = async () => {
    if (interrupted) {
      // Continue the same trace. The old room's late report cannot win.
      interrupted = dispatch(interrupted, { type: "online" });
      interrupted = dispatch(interrupted, { type: "stale" });
      const speaker = interrupted.speakers.S1;
      const rejected = interrupted.events.at(-1).operation === "reject report";
      output.textContent = "Observed " + speaker.reported.station +
        " after reconnect. Old report " + (rejected ? "rejected" : "not rejected") +
        ". Kitchen still stores " + interrupted.owners["Radio/room/Kitchen"].saved.station +
        ". Studio stores " + interrupted.owners["Radio/room/Studio"].saved.station + ".";
      picture("Studio", "Speaker", speaker.reported.station);
      $("say").textContent = "Simulation · two independent histories";
      interrupted = null;
      button.textContent = "Run again";
      return;
    }
    if (ex) {
      const w = run(ex[4]);
      if (n === 10) {
        interrupted = w;
        button.textContent = "Reconnect and challenge";
      }
      output.textContent = "Expected " + ex[6] + ". Observed " + ex[7](w) + ".";
      const result = ex[7](w);
      picture("Client", ex[1], result.split(" · ")[0]);
      $("say").textContent = "Simulation · " + w.events.length + " events";
      return;
    }
    if (!$("guess").value) {
      output.textContent = "Choose a prediction first.";
      $("guess").focus();
      return;
    }
    const guess = $("guess").value;
    button.disabled = $("route").disabled = $("guess").disabled = true;
    picture("Worker", "Request 2", "…");
    output.textContent = "Running…";
    $("why").textContent = "";
    try {
      const counts = await runCounter(paths);
      if (!output.isConnected) return;
      if (
        !Array.isArray(counts) ||
        counts.length !== paths.length ||
        !counts.every(Number.isSafeInteger)
      )
        throw Error();
      output.textContent =
        "Predicted " +
        guess +
        " for request 2. Local workerd returned " +
        counts.join(", ") +
        ".";
      $("why").textContent = because(paths, counts, guess);
      picture(
        "Worker",
        paths[1] === "stateless" ? "Request 2" : paths[1],
        String(counts[1]),
      );
    } catch {
      if (!output.isConnected) return;
      picture("Worker", "Unavailable", "–");
      output.textContent =
        "Local counter unavailable or busy. Open the memory simulation or run the local setup.";
    } finally {
      if (output.isConnected)
        button.disabled = $("route").disabled = $("guess").disabled = false;
    }
  };
}
document.body.classList.add("learn");
$("pause").hidden = true;
titles.forEach((title, i) => {
  const b = document.createElement("button");
  b.value = href(i + 1);
  b.textContent = pad(i + 1) + "   " + title;
  b.onclick = () => (location.hash = b.value);
  $("menu").append(b);
  $("jump").add(new Option(b.textContent, b.value));
});
$("jump").onchange = (e) => (location.hash = e.target.value);
window.addEventListener("hashchange", show);
show();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});

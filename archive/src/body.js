// All times are logical ticks. Only the simulator can see the cutaway.
export const dials = {
  Radio: ["Dawn", "Harbour", "Pines", "Delta"],
  Synth: ["360 Hz", "720 Hz", "1.4 kHz", "2.8 kHz"],
  Clock: ["07:00", "07:15", "07:30", "07:45"],
  Departures: ["8:12 Bay", "8:26 Hill", "8:41 Pier", "9:03 Port"],
};
export function bodyStep(w, { action, choice }, emit) {
  const s = (w.body ??= {
    name: "Radio",
    awake: true,
    settings: { Radio: 0, Synth: 0, Clock: 0, Departures: 0 },
    generation: 0,
    build: 1,
    stop: 0,
    revision: 0,
    cutaway: {},
    history: [],
    desired: "silent",
    report: null,
    capabilities: {
      A: ["audio"],
      B: ["audio"],
      screen: ["text"],
      knob: ["rotate"],
    },
    limits: { A: 80, B: 30 },
  });
  const t = ++w.time;
  const value = () => dials[s.name]?.[s.settings[s.name]];
  function event(operation, caption, refusal = false) {
    emit(operation, "stage", s.name, {
      caption,
      refusal,
      after: structuredClone(s),
    });
  }
  function grant(unit, role) {
    return {
      unit,
      role,
      owner: s.name,
      generation: s.generation,
      until: t + 60,
    };
  }
  function valid(g, unit, role) {
    return (
      g &&
      g.owner === s.name &&
      g.generation === s.generation &&
      g.unit === unit &&
      g.role === role &&
      t < g.until
    );
  }
  function bind(unit) {
    s.generation++;
    s.unit = unit;
    s.grant = unit ? grant(unit, "audio") : null;
    s.gain = null;
    s.desired = "silent";
    if (unit) s.cutaway[unit] = "silent";
    s.report = null;
  }
  function report() {
    s.report = {
      unit: s.unit,
      at: t,
      generation: s.generation,
      revision: s.revision,
      output: s.cutaway[s.unit],
    };
  }
  switch (action) {
    case "begin":
      s.name = "Evening set";
      s.role = choice;
      s.connected = true;
      s.score = { cutoff: 720, parts: 2, tempo: 96 };
      s.cutaway = {
        loop: true,
        secondPart: true,
        held: choice === "Keyboard" ? 3 : 0,
      };
      s.grant = grant("phone", choice);
      s.report = { at: t, output: "running" };
      s.desired = "run";
      event("join", "");
      break;
    case "unplug":
      s.connected = false;
      s.grant = null;
      s.cutaway.held = 0;
      if (s.role === "Only player") {
        s.cutaway.loop = s.cutaway.secondPart = false;
        s.report.stale = true;
        s.desired = "silent";
      }
      event(
        "disconnect",
        s.role === "Remote"
          ? "The phone lost control. The independent player keeps time."
          : s.role === "Keyboard"
            ? "Three notes lift. The other part and the player’s clock carry on."
            : "Silence. The only player went away. Evening set still knows both parts.",
      );
      break;
    case "restore":
      s.connected = true;
      s.report = { at: t, output: "silent" };
      event(
        "restore",
        "Two parts and the saved filter return. No held notes. The new player waits for Start.",
      );
      break;
    case "start":
      s.cutaway.loop = s.cutaway.secondPart = true;
      s.desired = "run";
      s.report = { at: t, output: "running" };
      event("start", "A fresh gesture starts the saved arrangement.");
      break;
    case "strip":
      s.cutaway = {};
      s.connected = false;
      s.report = null;
      s.desired = "silent";
      s.awake = false;
      event(
        "evict",
        "The running program is gone. Evening set keeps its name and saved arrangement. That’s the idea of a Durable Object. A message to the same name can wake a new instance.",
      );
      break;
    case "radio":
      event(
        "open",
        "Meet Radio, a different object with its own saved station. What can it do without a speaker?",
      );
      break;
    case "A":
    case "B":
      bind(action);
      event(
        "bind",
        action === "A"
          ? "A can play sound. How will you see the station?"
          : "B is a quieter speaker. It starts silent. A report from the old speaker is still on its way.",
      );
      break;
    case "screen":
      s.screen = true;
      event(
        "display",
        "The display reads the saved station. Give it a way to tune.",
      );
      break;
    case "knob":
      s.knob = true;
      event("input", "One click moves the dial one station.");
      break;
    case "turn":
      if (!s.knob) throw Error("No knob");
      s.settings[s.name] = (s.settings[s.name] + 1) % 4;
      s.revision++;
      s.history.push([s.name, value()]);
      event(
        "save",
        {
          Radio: s.unit
            ? "The dial saved " + value() + ". Play is a separate request."
            : "Even with A disconnected, Radio remembers " +
              value() +
              ". Can the screen play it?",
          Synth:
            "The filter now cuts off at " +
            value() +
            ". The patch stays with Synth.",
          Clock: "The alarm is set for " + value() + " on a simulated clock.",
          Departures: "The next fictional service is " + value() + ".",
        }[s.name],
      );
      break;
    case "play":
      if (!valid(s.grant, s.unit, "audio")) {
        event(
          "expired",
          "The audio grant expired. Assign the speaker again.",
          true,
        );
        break;
      }
      if (s.report) s.report.stale = true;
      s.desired = value();
      s.cutaway[s.unit] = s.desired;
      s.gain = Math.min(70, s.limits[s.unit]);
      event(
        "apply",
        s.unit +
          " starts " +
          value() +
          " at " +
          s.gain +
          "%. The coordinator still needs a report.",
      );
      break;
    case "report":
      report();
      event(
        "observe",
        s.unit +
          " reports " +
          s.report.output +
          ". That tells us what the player did. It cannot tell us who heard it.",
      );
      break;
    case "remove":
      s.delayed = { ...s.report };
      s.last = { ...s.report, stale: true };
      bind(null);
      event(
        "retire",
        "Contact lost. A is still playing in our cutaway. From Radio’s point of view, playback is unknown.",
      );
      break;
    case "try":
      if (!s.capabilities.screen.includes("audio"))
        event(
          "unsupported",
          "Refused. The screen can draw text. It has no audio output.",
          true,
        );
      break;
    case "late":
      if (
        s.delayed.generation !== s.generation ||
        s.delayed.unit !== s.unit ||
        s.delayed.revision !== s.revision
      )
        event(
          "reject report",
          "A says “playing " +
            s.delayed.output +
            "”. Its binding has retired. B still needs a fresh Play.",
          true,
        );
      break;
    case "swap":
      if (!Object.hasOwn(dials, choice)) throw Error("Unknown application");
      s.name = choice;
      bind("B");
      s.pending = null;
      s.rule = null;
      event(
        "assign",
        "The old grant ends. " +
          choice +
          " gets the same three devices and its own saved setting.",
      );
      break;
    case "schedule":
      s.rule = "bulletin v2";
      s.pending = { stop: s.stop, generation: s.generation, until: t + 4 };
      event(
        "queue",
        "A bulletin is due. The device build is unchanged. Stop it before the request arrives.",
      );
      break;
    case "stop":
      s.stop++;
      s.cutaway[s.unit] = "silent";
      s.desired = "silent";
      report();
      event(
        "stop",
        "Local Stop wins immediately. Now deliver the request already in flight.",
      );
      break;
    case "deliver":
      if (
        s.pending.stop !== s.stop ||
        s.pending.generation !== s.generation ||
        t >= s.pending.until
      ) {
        s.pending = null;
        event(
          "reject play",
          "Refused. The request predates local Stop. B stays silent.",
          true,
        );
      }
      break;
    case "drum":
      s.name = "Drum";
      s.checked = choice === "checked";
      s.frames = 0;
      s.generation = 1;
      s.grant = grant("button", "strike");
      event(
        "assign",
        s.checked
          ? "This time, stamp each press with its assignment number."
          : "One red button plays a drum. Keep it down while it changes jobs.",
      );
      break;
    case "down":
      s.held = { generation: s.generation, owner: s.name, at: t };
      s.cutaway.drum = s.name === "Drum";
      event(
        "press",
        "Press recorded for " + s.name + " · assignment " + s.generation + ".",
      );
      break;
    case "shutter":
      s.name = "Shutter";
      s.generation++;
      s.grant = grant("button", "release");
      s.cutaway.drum = false;
      event(
        "reassign",
        "The drum stops. The button now controls a fictional shutter. Where will the old release go?",
      );
      break;
    case "authorise":
      s.camera = { ...grant("booth", "expose"), issued: t };
      event("permit", "The booth now permits a frame. Try a new press.");
      break;
    case "up": {
      const held = s.held;
      s.held = null;
      s.cutaway.drum = false;
      if (!held || s.name !== "Shutter") {
        event("end", "The drum note ends. Try holding through the change.");
        break;
      }
      if (
        s.checked &&
        (held.generation !== s.generation ||
          held.owner !== s.name ||
          !valid(s.grant, "button", "release") ||
          !valid(s.camera, "booth", "expose") ||
          held.at < s.camera.issued)
      ) {
        event(
          "refuse",
          held.owner === "Drum"
            ? "Refused. The press belonged to Drum, assignment 1. Shutter is assignment 2. No frame."
            : "Refused. The booth needs a current grant.",
          true,
        );
        break;
      }
      s.frames++;
      event(
        "expose",
        s.checked
          ? "One fictional frame. Both the new gesture and the booth grant match."
          : "Wrong frame! Routing by the current job alone turns yesterday’s drum release into a photo.",
        !s.checked,
      );
      break;
    }
    default:
      throw Error("Unknown stage action");
  }
}

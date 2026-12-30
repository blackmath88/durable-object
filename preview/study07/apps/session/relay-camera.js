import { sCircle, sLine, sRect, sText, smoothstep, tCircle, thumbSvg } from "../../draw.js";
import { BLUE, INK, INV, MID, RED, RING, SOFT, SUB, deviceMark, mountSession, packet, path, pulse, replay, seed, sessionDisc } from "./session.js";

const JOBS = Object.freeze([
  { task: "Framing", action: "Frame the shot", past: "framed the shot", original: "Phone", spare: "Spare tablet", icon: "phone", spareIcon: "tablet" },
  { task: "Shutter", action: "Release the shutter", past: "released the shutter", original: "Pocket computer", spare: "Spare phone", icon: "keys", spareIcon: "phone" },
  { task: "Developing", action: "Develop the photo", past: "developed the photo", original: "Old laptop", spare: "Spare notebook", icon: "laptop", spareIcon: "laptop" },
]);

const PHASES = Object.freeze(["Empty frame", "Shot framed", "Exposed, unseen", "Print developed"]);

function device(job, generation) {
  const j = JOBS[job];
  return {
    id: `device-${job}-${generation}`,
    name: generation === 0 ? j.original : generation === 1 ? j.spare : `${j.spare} ${generation}`,
    icon: generation === 0 ? j.icon : j.spareIcon,
    generation,
  };
}

export function deriveRelayCamera(events) {
  return replay(events, {
    jobs: JOBS.map((_, i) => ({ device: device(i, 0), connected: true, doneBy: null })),
    next: 0, exposure: null, photoRef: null, last: null,
  }, (s, event) => {
    if (event.type === "do" && event.job === 1 && s.exposure !== null) {
      return { kind: "refuse" };
    }
    const job = s.jobs[s.next];
    if (!job || event.job !== s.next || event.device !== job.device.id) return;
    if (event.type === "disconnect" && job.connected) {
      job.connected = false;
      return { kind: "disconnect", job: s.next };
    }
    if (event.type === "takeover" && !job.connected) {
      job.device = device(s.next, job.device.generation + 1);
      job.connected = true;
      return { kind: "takeover", job: s.next };
    }
    if (event.type === "do" && job.connected) {
      const step = s.next++;
      job.doneBy = job.device.id;
      if (step === 1) s.exposure = "shot/exposure";
      if (step === 2) s.photoRef = "object-storage/shot/print";
      return { kind: "advance", job: step };
    }
  });
}

export function relayCameraView(events) {
  const s = deriveRelayCamera(events);
  const job = s.jobs[s.next];
  const done = !job;
  const last = s.last;
  let report = "The frame is empty because the phone has not composed the shot yet.";
  if (last?.kind === "refuse") {
    report = "The shutter stays shut because this photograph has already been exposed.";
  } else if (last?.kind === "disconnect") {
    report = `${job.device.name} disconnected, but the next job stays put because the session holds the shot.`;
  } else if (last?.kind === "takeover") {
    report = `${job.device.name} takes over at ${JOBS[s.next].task.toLowerCase()} because the session kept the earlier work.`;
  } else if (last?.kind === "advance") {
    const name = s.jobs[last.job].device.name;
    const why = [
      "the session can keep the composition without the device",
      "the frame was ready, leaving an exposed image you cannot see yet",
      "the session still had the exposure. The large print goes to object storage; the session keeps only a reference",
    ];
    report = `${name} ${JOBS[last.job].past} because ${why[last.job]}.`;
  }
  const request = (type) => () => job && ({ type, job: s.next, device: job.device.id });
  const retry = () => ({ type: "do", job: 1, device: s.jobs[1].device.id });
  return {
    ...s, phase: PHASES[s.next], report,
    jobs: s.jobs.map((j, i) => ({ ...j, task: JOBS[i].task })),
    controls: [
      done
        ? { label: "Try the shutter again", primary: true, event: retry }
        : job.connected
          ? { label: JOBS[s.next].action, primary: true, event: request("do") }
          : { label: "Let another take over", primary: true, event: request("takeover") },
      { label: "Disconnect the device", disabled: done || !job.connected, event: request("disconnect") },
      ...(!done ? [{ label: "Try a second release", disabled: s.exposure === null, event: retry }] : []),
    ],
  };
}

const rule = () => `const shot = await ctx.storage.get("shot");
if (job === 1 && shot.exposure) return "already exposed"; // shutter
const slot = shot.jobs[shot.next];
if (!slot || job !== shot.next || device !== slot.device.id || !slot.connected) return;
slot.doneBy = device;
if (job === 1) shot.exposure = "shot/exposure";
// The print goes in object storage; the session keeps a reference.
if (job === 2) shot.photoRef = "object-storage/shot/print";
shot.next++;
await ctx.storage.put("shot", shot); // before replying
return "recorded";`;

// The same bend in the river through the finder and on the finished print.
function river(print) {
  const land = print ? INK : MID;
  const depth = print ? MID : RING;
  const sky = print ? SOFT : SUB;
  const moon = sCircle(172, 37, 13, { fill: print ? INV : "none", stroke: print ? MID : RING, sw: 1.1 });
  const ridges = path("M0 79l29-30 20 12 28-24 34 31 16-10 30 25H0z", { fill: depth })
    + path("M91 84l35-22 14 11 16-6 28 8 20-21 32 19v12z", { fill: depth });
  const river = path("M0 81H236V150H0z", { fill: print ? MID : SOFT })
    + path("M0 95l38-8 43 2-35 12-46 26z M236 90l-32 1-28 15 60 17z", { fill: land });
  const bridge = path("M17 81l77-10h52l47 6 22 5v8l-33-4v12h-8c0-23-32-24-34-1h-10c0-30-42-30-43 1h-8c-2-19-28-19-31-1h-9v-7l-22 4z", { fill: land })
    + path("M18 82l76-10h52l68 11", { stroke: print ? INV : SUB, sw: 1.2 });
  const glints = print
    ? [[164, 185, 102], [155, 181, 108], [162, 193, 113], [146, 174, 120],
      [156, 196, 128], [120, 141, 132], [148, 183, 138], [109, 128, 145]]
      .map(([a, b, y]) => sLine(a, y, b, y, { stroke: INV, sw: 1.25, opacity: y > 115 ? 0.63 : 0.88 })).join("")
    : "";
  const roofs = path("M5 80V70l10-7 10 7v12z M26 78V67l8-6 8 5v11z M206 80V64l9-10 9 10v19z M226 85V69l7-6 3 2v22z", { fill: land });
  const reeds = print
    ? path("M0 130l16-6 20 5 19 21H0z M236 115l-20 11-11 24h31z", { fill: INK })
      + path("M18 141l-7-20m9 16 3-27m-1 24 11-14m189 20 8-24m-11 21-4-18", { stroke: INK, sw: 1.55 })
      + path("M62 125q12 2 24-2l-5 5H66z M73 123l7-6", { fill: INK, stroke: INK, sw: 1 })
      + sRect(212, 67, 3, 5, { rx: 0, fill: INV }) + sRect(216, 75, 4, 4, { rx: 0, fill: INV })
    : "";
  return `<svg x="162" y="89" width="236" height="150" viewBox="0 0 236 150" aria-hidden="true">`
    + sRect(0, 0, 236, 150, { rx: 0, fill: sky }) + moon + ridges + river + roofs + bridge + glints + reeds + "</svg>";
}

function picture(phase) {
  const corners = path("M163 111v-22h22m190 0h22v22m0 106v22h-22m-190 0h-22v-22", { stroke: MID, sw: 1.6 });
  if (phase === 0) {
    return sRect(149, 77, 262, 174, { rx: 3, fill: SUB, stroke: RING }) + corners
      + path("M270 164h20m-10-10v20", { stroke: RING, sw: 1.2 });
  }
  if (phase === 1) {
    return sRect(149, 77, 262, 174, { rx: 3, fill: SUB, stroke: RING }) + river(false) + corners
      + path("M272 164h16m-8-8v16", { stroke: INV, sw: 1.4 });
  }
  if (phase === 2) {
    // Closed shutter: a blank, fogged rectangle, not a darkened copy of the scene.
    return sRect(149, 77, 262, 174, { rx: 3, fill: SOFT, stroke: RING })
      + sRect(161, 89, 238, 150, { rx: 2, fill: MID })
      + sCircle(280, 164, 30, { fill: INK, stroke: INV, sw: 1.2 })
      + path("M280 134l13 22m13-7-13 22m13 8h-26m0 15-13-22m-13 7 13-22m-13-8h26", { stroke: INV, sw: 1.5 });
  }
  return sRect(143, 74, 274, 185, { rx: 2, fill: INV, stroke: RING })
    + sRect(162, 89, 236, 150, { rx: 0, fill: SOFT, stroke: MID }) + river(true);
}

const positions = [106, 280, 454];
const dockAt = [186, 280, 374];
const dockY = [265, 300, 265];

export function drawRelayCamera(s) {
  const links = s.jobs.map((j, i) => j.connected
    ? path(`M${positions[i]} 324Q${positions[i]} 302 ${dockAt[i]} ${dockY[i]}`, { stroke: RING }) : "").join("");
  const devices = s.jobs.map((j, i) => {
    const x = positions[i];
    const status = j.doneBy ? "recorded" : !j.connected ? "disconnected" : s.next === i ? "has the job" : "waiting";
    return deviceMark(j.device.icon, x, 337, j.connected && s.next === i)
      + sText(x, 368, j.device.name, { size: 15, weight: 600, fill: j.connected ? INK : MID })
      + sText(x, 388, `${j.task} · ${status}`, { size: 13.5, fill: j.connected ? MID : RED });
  }).join("");
  const desc = ["An empty viewfinder.", "A river and arched bridge framed against the moon.",
    "The shutter is shut and the image is still invisible.", "A print of the moonlit river, with an arched bridge, a boat and reeds."];
  const markup = links + sessionDisc(280, 164, 145)
    + sText(280, 55, "session:shot", { size: 18, fill: INV, weight: 600 })
    + `<g data-picture="${s.next}">${picture(s.next)}</g>`
    + sText(280, 281, s.phase, { size: 16, fill: INV, weight: 550 })
    + (s.last?.kind === "refuse" ? sText(490, 168, "Shutter refused", { size: 14, fill: RED }) : "")
    + devices;
  return { markup, label: `${desc[s.next]} ${s.report}` };
}

function cameraMotion(s) {
  const { kind, job } = s.last;
  if (kind === "refuse") return { ms: 390, draw: (p) => pulse(positions[1], 337, 15, p, RED) };
  const source = [positions[job], 324];
  const dock = [dockAt[job], dockY[job]];
  if (kind === "takeover") return { ms: 430, draw: (p) => packet(dock, source, p) };
  if (kind === "disconnect") return { ms: 330, draw: (p) => pulse(source[0], 337, 15, p, RED) };
  if (kind === "advance" && job === 2) {
    return { ms: 690, draw(p) {
      const q = smoothstep((p - 0.34) / 0.66);
      // The completed print is already the base layer; this cover lifts away.
      return sRect(162, 89, 236, 150, { rx: 0, fill: MID, opacity: 1 - q })
        + (p < 0.34 ? packet(source, dock, p / 0.34) : "");
    } };
  }
  if (kind === "advance") return { ms: 460, draw: (p) => packet(source, dock, p) };
}

export default {
  slug: "relay-camera", title: "Relay camera", use: "bend", kind: "simulation",
  list: "session:shot", seed,
  line: "Frame on a phone, release on a pocket computer, develop on an old laptop, or hand any job to a spare.",
  controls: (events) => relayCameraView(events).controls,
  report: (events) => relayCameraView(events).report,
  options: () => [],
  rule,
  thumb: () => thumbSvg(
    '<path d="M5 23h34l-4 13H9z M9 23l3-14 23 5-2 9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
    '<path d="M13 21l6-6 5 5 4-2 4 5m-17 7h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
    tCircle(28, 16, 1.9, { fill: BLUE }),
  ),
  mount: (stage, settings) => mountSession(stage, settings, relayCameraView, drawRelayCamera, cameraMotion),
};

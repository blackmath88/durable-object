// Registry of applications for all 19 catalogue examples.
// Local simulations are listed below. Every other example uses their two texts from ideas.js as Concept rows without artwork.

import ideas from "../ideas.js";
import nightclub from "./counter/nightclub.js";
import turntable from "./counter/turntable.js";
import gpuHour from "./counter/gpu-hour.js";
import camera from "./counter/camera.js";
import nightBus from "./ws/night-bus.js";
import patchCables from "./ws/patch-cables.js";
import sleepingCity from "./hib/sleeping-city.js";
import saveFile from "./hib/save-file.js";
import workshop from "./session/workshop.js";
import relayCamera from "./session/relay-camera.js";
import eggPrice from "./kv/egg-price.js";
import printTheDelay from "./kv/print-the-delay.js";
import eveningMode from "./control/evening-mode.js";
import missingNote from "./control/missing-note.js";
import fortyWindows from "./meta/forty-windows.js";
import dubTheFilm from "./meta/dub-the-film.js";
import firstBrokenPage from "./stream/first-broken-page.js";
import infinitePostcard from "./stream/infinite-postcard.js";
import standby from "./memory/standby.js";
import carbonPaper from "./memory/carbon-paper.js";
import twoYears from "./test/two-years.js";
import cutThePower from "./test/cut-the-power.js";
import dressingRoom from "./ttl/dressing-room.js";
import fadingChalk from "./ttl/fading-chalk.js";
import toolLibrary from "./user/tool-library.js";
import duetWithYesterday from "./user/duet-with-yesterday.js";
import oneCommit from "./alarm/one-commit.js";
import pictureOfApplause from "./alarm/picture-of-applause.js";
import threeTrays from "./timers/three-trays.js";
import oneArm from "./timers/one-arm.js";
import oneFox from "./in/one-fox.js";
import oneTypewriter from "./in/one-typewriter.js";
import dibs from "./seat/dibs.js";
import bookARest from "./seat/book-a-rest.js";
import oneAntenna from "./out/one-antenna.js";
import firstListener from "./out/first-listener.js";
import loudRoof from "./load/loud-roof.js";
import forwardingAddress from "./load/forwarding-address.js";
import soundCartridges from "./tenants/sound-cartridges.js";
import exquisiteCorpse from "./tenants/exquisite-corpse.js";

const SIMULATIONS = {
  counter: [nightclub, turntable, gpuHour, camera],
  ws: [nightBus, patchCables],
  hib: [sleepingCity, saveFile],
  session: [workshop, relayCamera],
  kv: [eggPrice, printTheDelay],
  control: [eveningMode, missingNote],
  meta: [fortyWindows, dubTheFilm],
  stream: [firstBrokenPage, infinitePostcard],
  memory: [standby, carbonPaper],
  test: [twoYears, cutThePower],
  ttl: [dressingRoom, fadingChalk],
  user: [toolLibrary, duetWithYesterday],
  alarm: [oneCommit, pictureOfApplause],
  timers: [threeTrays, oneArm],
  in: [oneFox, oneTypewriter],
  seat: [dibs, bookARest],
  out: [oneAntenna, firstListener],
  load: [loudRoof, forwardingAddress],
  tenants: [soundCartridges, exquisiteCorpse],
};

function firstSentence(text) {
  const match = String(text).match(/^[^.!?]+[.!?]/);
  return match ? match[0].trim() : String(text).trim();
}

function makeConcept(exampleId, index, [rawTitle, copy]) {
  const use = index === 0 ? "use" : "bend";
  const title = String(rawTitle).replace(/\.$/, "");
  return {
    slug: use,
    title,
    line: firstSentence(copy),
    use,
    kind: "concept",
    list: `${exampleId}:${use}`,
    thumb: null,
    controls: () => [],
    report: () => copy,
    rule: null,
    mount: null,
  };
}

const byExample = new Map();

for (const [exampleId, pair] of Object.entries(ideas)) {
  if (SIMULATIONS[exampleId]) {
    byExample.set(exampleId, SIMULATIONS[exampleId]);
  } else {
    byExample.set(
      exampleId,
      pair.map((entry, idx) => makeConcept(exampleId, idx, entry)),
    );
  }
}

export function getAppsForExample(exampleId) {
  return byExample.get(exampleId) ?? [];
}

export function findApp(exampleId, slug) {
  if (!slug) return null;
  return getAppsForExample(exampleId).find((app) => app.slug === slug) ?? null;
}

export function getAllExampleIds() {
  return [...byExample.keys()];
}

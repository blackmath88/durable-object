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

const SIMULATIONS = {
  counter: [nightclub, turntable, gpuHour, camera],
  ws: [nightBus, patchCables],
  hib: [sleepingCity, saveFile],
  session: [workshop, relayCamera],
  kv: [eggPrice, printTheDelay],
  control: [eveningMode, missingNote],
  meta: [fortyWindows, dubTheFilm],
  stream: [firstBrokenPage, infinitePostcard],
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

import { initCover, initSeam } from "./cover.js";
import { initOpening } from "./opening.js";
import { initFleckTransition } from "./transition.js";
import { initDoors } from "./doors.js";
import { initRouter } from "./router.js";

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = reducedMotionQuery.matches;
const isReducedMotion = () => reducedMotion;

const coverCanvas = document.getElementById("shallows-canvas");
const pauseBtn = document.getElementById("shallows-pause");
const bridgeEl = document.getElementById("fleck-bridge");
const coverEl = document.getElementById("shallows");
const explainEl = document.getElementById("what-is-a-durable-object");

const catalogue = window.__shallowsCatalogue;
if (!catalogue) {
  throw new Error("Catalogue module failed to initialize.");
}

let globalPaused = reducedMotion;
const isGlobalPaused = () => globalPaused;

initSeam(document.getElementById("shallows-seam"));

const cover = initCover({
  canvas: coverCanvas,
  pauseBtn,
  isReducedMotion,
  onPauseChange(paused) {
    globalPaused = paused;
    opening.syncMotion();
    catalogue.setPaused(paused);
    transition.update();
  },
});

const opening = initOpening({
  section: explainEl,
  replayBtn: document.getElementById("opening-replay"),
  statusEl: document.getElementById("opening-status"),
  isReducedMotion,
  isGlobalPaused,
  onReplay: () => transition.skipDrift(),
});

const transition = initFleckTransition({
  bridgeEl,
  coverEl,
  explainEl,
  opening,
  isReducedMotion,
  isPaused: isGlobalPaused,
  onLanded() {
    opening.triggerOnce();
  },
});

const doors = initDoors({ catalogue, isReducedMotion });
const router = initRouter({ catalogue, doors });

reducedMotionQuery.addEventListener("change", (e) => {
  reducedMotion = e.matches;
  globalPaused = reducedMotion;
  cover.setReducedMotion(reducedMotion);
  opening.syncMotion();
  catalogue.setReducedMotion(reducedMotion);
  doors.syncMotion();
  transition.update();
});

// Expose read-only inspection hooks for automated tests
window.__shallows = {
  getOpeningState: () => opening.getState(),
  getCoverPaused: () => cover.getPaused(),
  catalogue,
  router,
};

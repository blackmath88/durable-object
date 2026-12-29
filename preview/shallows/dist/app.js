import { initCover, initSeam } from "./cover.js";
import { initCounterDiagram } from "./counter-diagram.js";
import { initFleckTransition } from "./transition.js";
import { initRouter } from "./router.js";

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = reducedMotionQuery.matches;
const isReducedMotion = () => reducedMotion;

const coverCanvas = document.getElementById("shallows-canvas");
const pauseBtn = document.getElementById("shallows-pause");
const counterCanvas = document.getElementById("counter-canvas");
const replayBtn = document.getElementById("counter-replay");
const counterStatus = document.getElementById("counter-status");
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
    diagram.syncMotion();
    catalogue.setPaused(paused);
    transition.update();
  },
});

const diagram = initCounterDiagram({
  canvas: counterCanvas,
  replayBtn,
  statusEl: counterStatus,
  isReducedMotion,
  isGlobalPaused,
});

const transition = initFleckTransition({
  bridgeEl,
  coverEl,
  explainEl,
  diagram,
  isReducedMotion,
  isPaused: isGlobalPaused,
  onLanded() {
    diagram.triggerOnce();
  },
});

const router = initRouter({ catalogue });

reducedMotionQuery.addEventListener("change", (e) => {
  reducedMotion = e.matches;
  globalPaused = reducedMotion;
  cover.setReducedMotion(reducedMotion);
  diagram.syncMotion();
  catalogue.setReducedMotion(reducedMotion);
  transition.update();
});

// Expose read-only inspection hooks for automated tests
window.__shallows = {
  getCounterState: () => diagram.getState(),
  getCoverPaused: () => cover.getPaused(),
  catalogue,
  router,
};

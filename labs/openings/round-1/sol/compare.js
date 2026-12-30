import { mount as same } from "./01-same-address.js";
import { mount as sleep } from "./02-after-sleep.js";
import { mount as copies } from "./03-two-copies.js";

const byId = (id) => document.getElementById(id);
const direction = byId("direction"), theme = byId("theme"), width = byId("width");
const motion = byId("motion"), replay = byId("replay"), pause = byId("pause");
const host = byId("picture"), status = byId("status");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const colorPreference = matchMedia("(prefers-color-scheme: dark)");
let active;

function syncPause() {
  const { mode } = active.getState();
  pause.textContent = mode === "paused" ? "Resume" : "Pause";
  pause.setAttribute("aria-disabled", String(mode !== "playing" && mode !== "paused"));
}
function swap() {
  active?.destroy();
  const mount = [same,sleep,copies][Number(direction.value)];
  active = mount(host, {
    reducedMotion: motion.checked || motionPreference.matches,
    onStatus(message) {
      status.textContent = message;
      // The initial notification can land before mount returns its controller.
      queueMicrotask(syncPause);
    },
  });
  if (!motion.checked && !motionPreference.matches) active.play();
  syncPause();
}
function syncPreference() {
  motion.checked = motionPreference.matches;
  motion.disabled = motionPreference.matches;
  motion.title = motion.disabled ? "Reduced motion is set by your system" : "";
  swap();
}
theme.value = colorPreference.matches ? "dark" : "light";
theme.addEventListener("change", () => { document.documentElement.dataset.theme = theme.value; });
colorPreference.addEventListener("change", () => {
  if (!document.documentElement.dataset.theme) theme.value = colorPreference.matches ? "dark" : "light";
});
width.addEventListener("change", () => { document.querySelector(".frame").dataset.width = width.value; });
direction.addEventListener("change", swap);
motion.addEventListener("change", swap);
motionPreference.addEventListener("change", syncPreference);
replay.addEventListener("click", () => { active.play(); syncPause(); });
pause.addEventListener("click", () => {
  if (pause.getAttribute("aria-disabled") === "true") return;
  if (active.getState().mode === "paused") active.resume();
  else active.pause();
  syncPause();
});
syncPreference();

// Two people ask one counter at the same moment, once straight through and once with a wait in
// between. The numbers come from labs/workerd-cluster/traces/turns.replay.json. The order inside
// each request follows the code, because the recording doesn't show the moments in between.

export const RUNS = {
  straight: { replies: [[0, 1], [1, 2]], saved: 2 },
  wait: { replies: [[0, 1], [0, 1]], saved: 1 },
};

const SCENES = [
  { key: "straight", title: "Straight through", lanes: [{ read: 60, write: 106, y: 38 }, { read: 151, write: 200, y: 91 }] },
  { key: "wait", title: "Waits in between", lanes: [{ read: 60, write: 173, y: 38 }, { read: 108, write: 214, y: 91 }] },
];

// [start, person, what happens, sentence]
const STEPS = {
  straight: [
    [0, 0, "ask", "Two people ask the same counter to add one."],
    [900, 0, "read", "The first reads 0,"],
    [1500, 0, "write", "saves 1 and is done."],
    [2500, 1, "ask", "Then it is the second one's turn."],
    [3400, 1, "read", "The second reads 1"],
    [4000, 1, "write", "and saves 2. Nothing is lost."],
  ],
  wait: [
    [0, 0, "ask", "The same again. But now the counter waits for something outside."],
    [1200, 0, "read", "The first reads 0,"],
    [1900, 0, "wait", "and waits, for a payment or another service."],
    [3300, 1, "ask", "Meanwhile the second person is let in."],
    [4300, 1, "read", "The second reads 0 as well,"],
    [5100, 1, "wait", "and waits too."],
    [6000, 0, "write", "The first saves 1."],
    [7000, 1, "write", "The second saves 1 as well. One is lost."],
  ],
};
const LENGTH = { straight: 5600, wait: 8600 };
const TOTAL = LENGTH.straight + LENGTH.wait;
const END = "While an object waits for something outside, others get in. Save first, then wait.";
const TEXT =
  "Two people ask the same counter at the same moment. Straight through: the first reads 0 and saves 1, the second reads 1 and saves 2. Waiting in between: both read 0 and both save 1, so one is lost.";

const ease = (p) => p * p * (3 - 2 * p);
const line = (d, color, width = 1.35, dash = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`}/>`;
const tile = (x, y, n, { round = 5, filled = false } = {}) =>
  `<rect x="${x - 12}" y="${y - 10}" width="24" height="20" rx="${round}" fill="var(${filled ? "--blue" : "--bg"})" stroke="var(--blue)" stroke-width="1.4"/>` +
  `<text x="${x}" y="${y + 4.8}" text-anchor="middle" class="op-mono" font-size="13.5" font-weight="600" fill="var(${filled ? "--on-blue" : "--blue"})">${n}</text>`;

export function stateAt(key, at) {
  const state = { saved: 0, reads: [false, false], writes: [false, false], waits: [false, false], going: null, say: "" };
  STEPS[key].forEach(([start, person, what, say], k) => {
    if (at < start) return;
    const next = STEPS[key][k + 1]?.[0] ?? LENGTH[key];
    state.say = say;
    state.going = what === "ask" && at < next ? { person, p: Math.min(1, (at - start) / Math.min(900, next - start)) } : null;
    if (what === "read") state.reads[person] = true;
    if (what === "wait") state.waits[person] = true;
    if (what === "write") {
      state.writes[person] = true;
      state.saved = RUNS[key].replies[person][1];
    }
  });
  return state;
}

function draw({ key, lanes }, state) {
  let out = "";
  if (key === "wait" && state.waits[0]) out += `<rect x="76" y="20" width="82" height="88" rx="8" fill="var(--blue)" opacity=".1"/>`;
  lanes.forEach(({ read, write, y }, i) => {
    const [before, after] = RUNS[key].replies[i];
    out += `<circle cx="12" cy="${y}" r="6" fill="var(${i ? "--mid" : "--ink"})"/>`;
    out += line(`M 26 ${y} H 226`, "var(--soft)");
    if (state.reads[i]) out += line(`M 26 ${y} H ${read - 13}`, "var(--ring)");
    if (state.writes[i] || state.waits[i])
      out += line(`M ${read + 13} ${y} H ${write - 13}`, "var(--blue)", 1.7, key === "wait" ? "2 5" : "");
    if (state.reads[i]) out += tile(read, y, before, { round: 10 });
    if (state.writes[i]) out += tile(write, y, after);
    if (state.going?.person === i)
      out += `<circle cx="${26 + (read - 26) * ease(state.going.p)}" cy="${y}" r="4.5" fill="var(--blue)"/>`;
  });
  out += `<circle cx="261" cy="64" r="25" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.7"/>`;
  return out + tile(261, 64, state.saved, { filled: true });
}

export function mount(host, { reducedMotion = false, onStatus = () => {} } = {}) {
  host.innerHTML = `
    <div class="fig-pair">${SCENES.map(({ title }) => `<div><h3>${title}</h3><svg viewBox="0 0 292 122" aria-hidden="true"></svg></div>`).join("")}</div>
    <p class="fig-say"></p>
    <div class="fig-controls"><button type="button" class="btn p">Play</button></div>
    <details class="fig-more">
      <summary>Details</summary>
      <p>Read from left to right. A round number was read, a square one was saved, the blue one is what the counter holds in the end. Dotted means waiting.</p>
      <p>Recorded with real workerd, five times each way, always with these numbers. The counter that waits is our own variant, with a timer of 300 ms. Cloudflare's counter doesn't do this. The recording shows what each person read and saved. The order in between follows from the code.</p>
      <p>Only one piece of code runs at a time, also here. And waiting for the object's own storage lets nobody in.</p>
    </details>`;
  const pictures = [...host.querySelectorAll("svg")];
  const sayEl = host.querySelector(".fig-say");
  const button = host.querySelector("button");
  let at = TOTAL;
  let frame = 0;
  let last = 0;

  function paint() {
    const parts = [Math.min(at, LENGTH.straight), at - LENGTH.straight];
    const states = SCENES.map(({ key }, i) => stateAt(key, at === TOTAL ? LENGTH[key] : parts[i]));
    SCENES.forEach((scene, i) => {
      pictures[i].innerHTML = draw(scene, states[i]);
    });
    const say = at === TOTAL ? END : states[at < LENGTH.straight ? 0 : 1].say;
    if (sayEl.textContent !== say) {
      sayEl.textContent = say;
      onStatus(at === TOTAL ? `${TEXT} ${END}` : say);
    }
    button.textContent = frame ? "Pause" : at === TOTAL ? "Play again" : "Continue";
  }

  function tick(now) {
    at = Math.min(TOTAL, at + Math.min(50, now - last));
    last = now;
    frame = at < TOTAL ? requestAnimationFrame(tick) : 0;
    paint();
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    paint();
  }

  function showFinal() {
    at = TOTAL;
    pause();
  }

  function play() {
    if (reducedMotion) return showFinal();
    if (frame) return;
    if (at === TOTAL) at = 0;
    last = performance.now();
    frame = requestAnimationFrame(tick);
    paint();
  }

  function setReducedMotion(reduce) {
    reducedMotion = reduce;
    if (reduce) showFinal();
    button.hidden = reduce;
  }

  button.hidden = reducedMotion;
  button.addEventListener("click", () => (frame ? pause() : play()));
  paint();

  return {
    play,
    pause,
    showFinal,
    setReducedMotion,
    destroy() {
      cancelAnimationFrame(frame);
      host.replaceChildren();
    },
    getState: () => ({ at, playing: Boolean(frame), final: at === TOTAL }),
  };
}

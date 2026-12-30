const DURATION = 14800;
const beats = [
  [0,"firstAsk"], [430,"first"], [870,"secondAsk"], [1300,"second"],
  [1640,"bobAsk"], [2120,"twice"], [2880,"quiet"], [7750,"empty"],
  [9230,"wakeAsk"], [9680,"again"], [11250,"killed"],
  [12650,"restartAsk"], [13100,"final"],
];
const s = story(REC.trace);
const idle = REC.trace.moments.find((m) => m.kind === "idle");
const sourceLine = `Recorded on 30 December 2026 with workerd ${REC.trace.workerd.package}. How long the quiet must last can differ. Independent of Cloudflare.`;
const initial = {...s.twice, key:"before", awake:null, sentence:"The number in the circle is only in memory. The blue one is saved in a store of its own."};
const stillSentence = `After a quiet while, alice starts at ${s.again.alice.field} again in memory, without any crash. What she saved goes on to ${s.again.alice.saved}.`;
const stillStatus = `Before the quiet, alice had ${s.twice.alice.field} temporary and ${s.twice.alice.saved} saved. ${stillSentence} Bob last answered ${s.twice.bob.field} in memory and ${s.twice.bob.saved} saved, and was not asked again.`;
const phaseAt = (t) => beats.findLast(([at]) => t >= at);
let sequence = 0;

function details() {
  const {trace, code, files} = REC;
  const [a,b,w] = ["alice","bob","warmup"].map((n) => files[n]);
  return `<details class="db-details"><summary>Details</summary>
    <p>These are object-local SQLite databases, accessed by the Counter code via <code>this.ctx.storage.kv</code>. This is not Workers KV.</p>
    <p>Recorded at <code>${esc(trace.recordedAt)}</code> on ${esc(trace.platform.os)} / ${esc(trace.platform.arch)} (kernel ${esc(trace.platform.kernel)}, Node ${esc(trace.platform.node)}). Package <code>${esc(trace.workerd.package)}</code>; <code>${esc(trace.workerd.version.replace("\n", " · "))}</code>. ${esc(trace.setting)}</p>
    <p>The trace logs a ${idle.seconds}-second wait, not the instant of eviction. A different instance ID on alice’s next answer shows her old instance was no longer there; there is no process stop until the later SIGKILL. The first loss of memory is drawn just before the next request, not timed. Bob’s number before the kill is his last answer, not evidence that his memory survived the quiet.</p>
    <p>The file lids show the end-of-run rows read from disk, not a reconstruction of disk bytes at the playhead. The hashed filenames were matched to the final saved replies by their unique counts.</p>
    <p>alice: <code>${esc(a.file)}</code><br>bob: <code>${esc(b.file)}</code></p>
    <p>The start-up check asked <code>/warmup</code> both before the first timed request and after the restart; the remaining file, <code>${esc(w.file)}</code>, holds <code>${esc(w.key)}</code>, bytes <code>${w.hex.match(/../g).join(" ")}</code>, decoded as ${w.value}.</p>
    <p>Recorded table definition: <code>${esc(a.sql)}</code></p>
    <pre aria-label="Recorded Counter code"><code>${esc(code.trimEnd())}</code></pre>
    <pre aria-label="Recorded events"><code>${esc(trace.moments.map(({tMs,kind,...extra}) => `${tMs} ms  ${kind} ${Object.values(extra).map((v) => v ?? "null").join("  ")}`).join("\n"))}</code></pre>
  </details>`;
}

function fallback() {
  return `<section class="db-figure" aria-label="What if it is saved?">
    <style>${css}</style>${comparison(s)}<p class="db-caption" aria-hidden="true">${esc(stillSentence)}</p><p class="db-sr">${esc(stillStatus)}</p>
    <p class="db-source">${sourceLine}</p>${details()}</section>`;
}

function report(scene) {
  let description = scene.sentence;
  if (scene.key === "before") description += ` Alice: ${scene.alice.field} temporary, ${scene.alice.saved} saved. Bob: ${scene.bob.field} temporary, ${scene.bob.saved} saved.`;
  if (scene.key === "empty" || scene.key === "killed") description += ` Alice’s store still holds ${scene.alice.saved}.`;
  return description;
}

function drawRequest(svg, stageEl, ask, progress) {
  if (!ask) {
    if (svg.firstChild) svg.replaceChildren();
    svg.removeAttribute("data-path");
    return;
  }
  const svgRect = svg.getBoundingClientRect();
  const person = stageEl.querySelector(".db-person").getBoundingClientRect();
  const circle = stageEl.querySelector(`[data-object=${ask}] .db-circle`).getBoundingClientRect();
  const x = person.right - svgRect.left + 5;
  const y = (person.top + person.bottom)/2 - svgRect.top;
  const bx = (circle.left + circle.right)/2 - svgRect.left;
  const ay = (circle.top + circle.bottom)/2 - svgRect.top;
  const ax = circle.left - svgRect.left - 4;
  // The farther request goes above alice rather than passing through her.
  const path = ask === "bob"
    ? `M ${x} ${y - 6} C ${x + 25} 2 ${bx - 95} 3 ${bx} 5 L ${bx} 11`
    : `M ${x} ${y} Q ${(x + ax)/2} ${ay - 22} ${ax} ${ay}`;
  const head = ask === "bob"
    ? `M ${bx - 4} 7 L ${bx} 11 L ${bx + 4} 7`
    : `M ${ax-6} ${ay-5} L ${ax} ${ay} L ${ax-7} ${ay+1}`;
  if (!svg.firstChild || svg.dataset.path !== path) {
    svg.dataset.path = path;
    svg.innerHTML = `<path d="${path}"/><path d="${head}"/><circle r="4" fill="currentColor"/>`;
  }
  const wire = svg.firstElementChild;
  const p = wire.getPointAtLength(wire.getTotalLength() * Math.min(1, Math.max(0, progress)));
  svg.lastElementChild.setAttribute("cx", p.x);
  svg.lastElementChild.setAttribute("cy", p.y);
}

export function mount(host, { reducedMotion, onStatus } = {}) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const media = reducedMotion === undefined ? win.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const lidId = `db-recorded-row-${++sequence}`;
  const root = doc.createElement("section");
  root.className = "db-figure";
  root.setAttribute("aria-label", "What if it is saved?");
  root.innerHTML = `<style>${css}</style><div class="db-view"></div>
    <div id="${lidId}" class="db-lid" hidden></div>
    <p class="db-caption" aria-hidden="true"></p><p class="db-sr" role="status" aria-atomic="true"></p>
    <div class="db-control"><button type="button" class="db-play">Play</button>
    <input class="db-time" aria-label="Playback position" type="range" min="0" max="${DURATION}" step="1" value="0"></div>
    <p class="db-source">${sourceLine}</p>${details()}`;
  const $ = (q) => root.querySelector(q);
  const view = $(".db-view"), lid = $(".db-lid"), caption = $(".db-caption"), live = $("[role=status]");
  const playButton = $(".db-play"), slider = $(".db-time"), controls = $(".db-control");
  const abort = new win.AbortController();
  const opts = {signal:abort.signal};
  let still = Boolean(reducedMotion ?? media?.matches);
  let playing = false, untouched = true, elapsed = 0, raf = 0, anchor = 0, dead = false;
  let open = null, lastView = null, lastSentence = null, lastScene = null;
  host.append(root);

  function alignLid() {
    if (!open) return;
    const r = lid.getBoundingClientRect(), b = buttonFor(open).getBoundingClientRect();
    lid.style.setProperty("--join", `${b.left + b.width / 2 - r.left}px`);
  }
  function buttonFor(name) { return view.querySelector(`[data-object=${name}] button.db-store`); }
  function closeLid(refocus = false) {
    if (!open) return;
    const b = buttonFor(open);
    open = null;
    root.removeAttribute("data-lid-open");
    lid.hidden = true;
    lid.replaceChildren();
    b?.setAttribute("aria-expanded", "false");
    if (refocus) b?.focus();
  }
  function openLid(name) {
    if (open === name) { closeLid(true); return; }
    pause();
    closeLid();
    open = name;
    root.setAttribute("data-lid-open", "");
    const r = REC.files[name];
    lid.innerHTML = `<table><caption>${esc(r.table)} · ${name}’s recorded file</caption>
      <thead><tr><th scope="col">Key</th><th scope="col">Bytes</th><th scope="col">Value</th></tr></thead>
      <tbody><tr><td>${esc(r.key)}</td><td>${r.hex.match(/../g).join(" ")}</td><td>${r.value}</td></tr></tbody></table>
      <p>We match the file to ${name} because only its row holds ${name}’s last saved answer, ${r.value}.</p>`;
    lid.hidden = false;
    const button = buttonFor(name);
    button.setAttribute("aria-expanded", "true");
    alignLid();
  }

  function current() {
    return still ? s.again : untouched ? initial : s[phaseAt(elapsed)[1]];
  }
  function paintGeometry() {
    if (still || dead) return;
    const scene = current(), stageEl = view.firstElementChild;
    if (!stageEl) return;
    const [at] = phaseAt(elapsed);
    drawRequest(stageEl.querySelector("svg"), stageEl, scene.ask, (elapsed - at) / 380);
    alignLid();
  }
  function render() {
    const scene = current(), mode = still ? "still" : "stage";
    controls.hidden = still;
    playButton.textContent = playing ? "Pause" : !untouched && elapsed > 0 && elapsed < DURATION ? "Resume" : "Play";
    slider.value = Math.floor(elapsed);
    slider.style.setProperty("--progress", `${100*elapsed/DURATION}%`);
    if (mode !== lastView) {
      closeLid();
      view.innerHTML = still ? comparison(s, true) : frame(scene, {interactive:true});
      for (const n of names) {
        const button = buttonFor(n);
        button.setAttribute("aria-controls", lidId);
      }
      lastView = mode;
      lastScene = null;
    }
    if (scene !== lastScene) {
      if (!still) {
        const stageEl = view.firstElementChild;
        stageEl.dataset.scene = scene.key;
        stageEl.querySelector(".db-label").textContent = scene.label;
        for (const n of names) {
          const b = buttonFor(n), c = b.closest(".db-lane").querySelector(".db-circle");
          c.dataset.awake = scene.awake === n;
          c.dataset.empty = scene[n].field === null;
          c.firstElementChild.textContent = blank(scene[n].field);
          b.firstElementChild.textContent = blank(scene[n].saved);
          b.setAttribute("aria-label", `Open ${n}’s recorded store${scene[n].saved === null ? "" : `, currently showing ${scene[n].saved} saved`}`);
        }
      }
      caption.textContent = still ? stillSentence : scene.sentence;
      slider.setAttribute("aria-valuetext", scene.sentence);
      lastScene = scene;
    }
    paintGeometry();
    const sentence = still ? stillStatus : report(scene);
    if (lastSentence !== sentence) {
      lastSentence = sentence;
      live.textContent = sentence;
      onStatus?.(sentence);
    }
  }
  function cancel() {
    playing = false;
    if (raf) win.cancelAnimationFrame(raf);
    raf = 0;
  }
  function tick(now) {
    raf = 0;
    if (!playing || dead || doc.hidden) return;
    elapsed = Math.max(elapsed, Math.min(DURATION, now - anchor));
    if (elapsed === DURATION) playing = false;
    render();
    if (playing && !dead && !raf) raf = win.requestAnimationFrame(tick);
  }
  function syncVisibility() {
    if (doc.hidden) {
      if (raf) win.cancelAnimationFrame(raf);
      raf = 0;
    } else if (playing && !dead && !raf) {
      anchor = win.performance.now() - elapsed;
      raf = win.requestAnimationFrame(tick);
    }
  }
  function play() {
    if (dead || playing) return;
    if (still) { showFinal(); return; }
    closeLid();
    if (untouched || elapsed === DURATION) elapsed = 0;
    untouched = false;
    playing = true;
    render();
    syncVisibility();
  }
  function pause() { if (!dead && playing) { cancel(); render(); } }
  function showFinal() {
    if (dead) return;
    cancel();
    untouched = false;
    elapsed = DURATION;
    render();
  }
  function destroy() {
    if (dead) return;
    dead = true;
    cancel();
    abort.abort();
    observer.disconnect();
    root.remove();
  }
  function getState() {
    const scene = current();
    return {scene:still ? "still" : scene.key, playing, elapsed:Math.floor(elapsed), duration:DURATION,
      reducedMotion:still, open, destroyed:dead, alice:{...scene.alice}, bob:{...scene.bob}};
  }

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button.db-store");
    if (button && view.contains(button)) openLid(button.closest("[data-object]").dataset.object);
  }, opts);
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeLid(true);
    }
  }, opts);
  playButton.addEventListener("click", () => playing ? pause() : play(), opts);
  function seek(t) {
    cancel();
    closeLid();
    untouched = false;
    elapsed = Math.max(0, Math.min(DURATION,t));
    render();
  }
  slider.addEventListener("input", () => seek(slider.valueAsNumber), opts);
  slider.addEventListener("keydown", (event) => {
    const direction = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
    if (!direction) return;
    event.preventDefault();
    seek(elapsed + direction*500);
  }, opts);
  function setReducedMotion(reduce) {
    still = reduce;
    showFinal();
  }
  media?.addEventListener("change", (event) => setReducedMotion(event.matches), opts);
  doc.addEventListener("visibilitychange", syncVisibility, opts);
  const observer = new win.ResizeObserver(() => {
    if (!dead) { paintGeometry(); alignLid(); }
  });
  observer.observe(view);
  render();
  return {play, pause, showFinal, setReducedMotion, destroy, getState};
}

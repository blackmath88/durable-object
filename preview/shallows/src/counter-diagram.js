// Section 2: Counter diagram in the shared Durable Objects visual language.
// All drawing, visible count, and screen-reader text derive from counter-model.js events.

import { createCounterModel, deriveStateAt } from "./counter-model.js";

const SANS = 'ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif';
const MONO = "ui-monospace,SFMono-Regular,Menlo,monospace";

export function initCounterDiagram({
  canvas,
  replayBtn,
  statusEl,
  isReducedMotion,
  isGlobalPaused,
}) {
  const ctx = canvas.getContext("2d");
  const model = createCounterModel("counter");

  const probe = document.createElement("i");
  probe.style.display = "none";
  document.body.append(probe);

  const C = {};
  function readTheme() {
    for (const k of ["bg", "sub", "ink", "inv", "mid", "dim", "ring", "soft", "blue", "red"]) {
      probe.style.color = `var(--${k})`;
      C[k] = getComputedStyle(probe).color;
    }
  }
  readTheme();
  new MutationObserver(readTheme).observe(document.documentElement, { attributes: true });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    readTheme();
    draw();
  });

  let W = 0;
  let H = 0;
  let S = 1;
  let visible = false;
  let hasTriggered = false;
  let firstSenderAlpha = 1;

  // Model run & playback state
  let run = model.runTwoPeople();
  let runToken = 0;
  let completed = 0; // number of completed events in run.events
  let activeIndex = -1; // index of currently animating event, or -1
  let activeProgress = 0; // 0..1 within active event
  let holdMs = 0;
  let hitFlash = 0; // 0..1 ripple/bounce on counter save
  let rafId = 0;
  let lastFrame = 0;
  let asked = false; // Replay also plays while the page is paused

  // Logical coordinates (centered at 0,0)
  const NODES = {
    p1: { x: -168, y: -76, r: 7, label: "First" },
    p2: { x: -168, y: 76, r: 7, label: "Second" },
    counter: { x: 86, y: 0, r: 62, label: "counter" },
  };

  const X = (x) => W / 2 + x * S;
  const Y = (y) => H / 2 + y * S;

  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min((W - 44) / 420, (H - 44) / 260, 1.35);
    draw();
  }

  function updateAccessibleText() {
    const state = deriveStateAt(run, completed);
    canvas.setAttribute(
      "aria-label",
      `Durable Object diagram. ${state.statusText}`,
    );
    if (statusEl) statusEl.dataset.count = state.count;
    if (statusEl && statusEl.textContent !== state.statusText) {
      statusEl.textContent = state.statusText;
    }
  }

  function setFinalStillState() {
    runToken++;
    run = model.runTwoPeople();
    completed = run.events.length;
    activeIndex = -1;
    activeProgress = 0;
    holdMs = 0;
    hitFlash = 0;
    cancelAnimationFrame(rafId);
    rafId = 0;
    updateAccessibleText();
    draw();
  }

  function startPlayback() {
    if (isReducedMotion()) {
      setFinalStillState();
      return;
    }
    runToken++;
    run = model.runTwoPeople();
    completed = 0;
    activeIndex = 0;
    activeProgress = 0;
    holdMs = 350;
    hitFlash = 0;
    updateAccessibleText();
    draw();
    ensureLoop();
  }

  function durationFor(ev) {
    if (ev.kind === "save") return 560;
    return 1050;
  }

  function pauseAfter(ev) {
    if (ev.kind === "reply" && ev.senderId === "p1") return 900;
    if (ev.kind === "save") return 140;
    return 120;
  }

  function tick(dt) {
    if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt / 600);
    if (activeIndex < 0 || activeIndex >= run.events.length) return;

    if (holdMs > 0) {
      holdMs = Math.max(0, holdMs - dt);
      return;
    }

    const ev = run.events[activeIndex];
    const dur = durationFor(ev);
    activeProgress += dt / dur;

    if (activeProgress >= 1) {
      completed = activeIndex + 1;
      if (ev.kind === "save") hitFlash = 1;
      updateAccessibleText();
      activeIndex++;
      activeProgress = 0;
      if (activeIndex < run.events.length) {
        holdMs = pauseAfter(ev);
      } else {
        activeIndex = -1;
      }
    }
  }

  function loop(now) {
    const dt = Math.min(50, Math.max(0, now - lastFrame));
    lastFrame = now;
    tick(dt);
    draw();
    const stillActive = (activeIndex >= 0 || hitFlash > 0) && !isReducedMotion() && (asked || !isGlobalPaused());
    if (stillActive && visible && !document.hidden) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = 0;
    }
  }

  function ensureLoop() {
    if (isReducedMotion()) {
      setFinalStillState();
      return;
    }
    if (rafId || !visible || document.hidden || (isGlobalPaused() && !asked)) return;
    if (activeIndex < 0 && hitFlash <= 0) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function drawPlate(t, x, y, font, color) {
    ctx.font = font;
    const tw = ctx.measureText(t).width + 10;
    const ph = 18 * Math.max(0.9, S);
    ctx.fillStyle = C.sub;
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - ph / 2, tw, ph, 5);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(t, x, y + 0.5);
  }

  function draw() {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    const U = Math.max(0.92, Math.min(1.2, S));
    const state = deriveStateAt(run, completed);

    const p1 = { x: X(NODES.p1.x), y: Y(NODES.p1.y), r: Math.max(5.5, NODES.p1.r * S) };
    const p2 = { x: X(NODES.p2.x), y: Y(NODES.p2.y), r: Math.max(5.5, NODES.p2.r * S) };
    const co = {
      x: X(NODES.counter.x),
      y: Y(NODES.counter.y),
      r: NODES.counter.r * S * (1 + 0.04 * Math.sin(hitFlash * Math.PI) * hitFlash),
    };

    // Thin connectors
    ctx.strokeStyle = C.ring;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(co.x, co.y);
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(co.x, co.y);
    ctx.stroke();

    // Moving blue message pill (request or reply)
    if (activeIndex >= 0 && holdMs <= 0) {
      const ev = run.events[activeIndex];
      if (ev.kind === "request" || ev.kind === "reply") {
        const from = ev.from === "p1" ? p1 : ev.from === "p2" ? p2 : co;
        const to = ev.to === "p1" ? p1 : ev.to === "p2" ? p2 : co;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;
        const startOff = ev.from === "counter" ? co.r + 4 : from.r + 4;
        const endOff = ev.to === "counter" ? dist - co.r - 4 : dist - to.r - 4;
        const ease = (1 - Math.cos(Math.PI * Math.min(1, activeProgress))) / 2;
        const d = startOff + (endOff - startOff) * ease;
        const mx = from.x + ux * d;
        const my = from.y + uy * d;

        const font = `600 ${Math.round(13 * U)}px ${SANS}`;
        ctx.font = font;
        const pillW = Math.max(24 * U, ctx.measureText(ev.label).width + 16 * U);
        const pillH = 22 * U;

        ctx.fillStyle = C.blue;
        ctx.beginPath();
        ctx.roundRect(mx - pillW / 2, my - pillH / 2, pillW, pillH, pillH / 2);
        ctx.fill();

        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ev.label, mx, my + 0.5);
      }
    }

    // Ripple on save
    if (hitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = hitFlash * 0.38;
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(co.x, co.y, co.r + (1 - hitFlash) * 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Named Durable Object circle (awake, filled)
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.arc(co.x, co.y, co.r, 0, Math.PI * 2);
    ctx.fill();

    // Working blue arc during save event
    if (activeIndex >= 0 && holdMs <= 0 && run.events[activeIndex].kind === "save") {
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(
        co.x,
        co.y,
        co.r + 5,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.min(1, activeProgress),
      );
      ctx.stroke();
    }

    // Current saved number inside circle
    const numSize = Math.round(Math.min(34, Math.max(20, co.r * 0.54)));
    ctx.font = `600 ${numSize}px ${SANS}`;
    ctx.fillStyle = C.inv;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(state.count), co.x, co.y - co.r * 0.06);

    // Blue storage pips (matching catalogue visual language)
    const pipCount = state.saves;
    if (pipCount > 0) {
      const pw = 6 * U;
      const ph = 9 * U;
      const gap = 4 * U;
      const totalW = pipCount * pw + (pipCount - 1) * gap;
      const py = co.y + co.r * 0.52;
      ctx.fillStyle = C.blue;
      for (let i = 0; i < pipCount; i++) {
        ctx.beginPath();
        ctx.roundRect(co.x - totalW / 2 + i * (pw + gap), py - ph / 2, pw, ph, 2);
        ctx.fill();
      }
    }

    // Monospace nameplate below circle
    drawPlate(
      state.name,
      co.x,
      co.y + co.r + 16 * U,
      `500 ${Math.round(13 * U)}px ${MONO}`,
      C.ink,
    );

    // People dots + labels + received answers
    const drawPerson = (pt, id, label, side, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = C.mid;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const labelY = side === "t" ? pt.y - pt.r - 14 * U : pt.y + pt.r + 14 * U;
      drawPlate(label, pt.x, labelY, `500 ${Math.round(13 * U)}px ${SANS}`, C.mid);

      const ans = state.replies[id];
      if (ans !== null) {
        const badgeY = side === "t" ? pt.y + pt.r + 16 * U : pt.y - pt.r - 16 * U;
        const badgeText = `got ${ans}`;
        const bf = `600 ${Math.round(12 * U)}px ${SANS}`;
        ctx.font = bf;
        const bw = ctx.measureText(badgeText).width + 14 * U;
        const bh = 20 * U;
        ctx.fillStyle = C.soft;
        ctx.beginPath();
        ctx.roundRect(pt.x - bw / 2, badgeY - bh / 2, bw, bh, bh / 2);
        ctx.fill();
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = C.blue;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, pt.x, badgeY + 0.5);
      }
    };

    drawPerson(p1, "p1", NODES.p1.label, "t", firstSenderAlpha);
    drawPerson(p2, "p2", NODES.p2.label, "b", 1);
  }

  replayBtn.addEventListener("click", () => {
    hasTriggered = true;
    asked = true;
    startPlayback();
  });

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  window.addEventListener("resize", size);

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (isReducedMotion()) {
          setFinalStillState();
        } else if (hasTriggered) {
          ensureLoop();
        }
      } else {
        stopLoop();
      }
    },
    { threshold: 0.2 },
  );
  io.observe(canvas);

  function triggerOnce() {
    if (hasTriggered) return;
    hasTriggered = true;
    if (isGlobalPaused()) setFinalStillState();
    else startPlayback();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else ensureLoop();
  });

  size();
  if (isReducedMotion()) {
    setFinalStillState();
  } else {
    updateAccessibleText();
    draw();
  }

  return {
    getState: () => deriveStateAt(run, completed),
    triggerOnce,
    replay: () => {
      hasTriggered = true;
      startPlayback();
    },
    syncMotion() {
      if (isReducedMotion()) setFinalStillState();
      else if (isGlobalPaused()) {
        asked = false;
        if (hasTriggered) setFinalStillState();
      }
      else ensureLoop();
    },
    getFirstSenderScreenPos() {
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + X(NODES.p1.x),
        y: rect.top + Y(NODES.p1.y),
        r: Math.max(5.5, NODES.p1.r * S),
      };
    },
    setFirstSenderAlpha(alpha) {
      if (Math.abs(firstSenderAlpha - alpha) > 0.005) {
        firstSenderAlpha = alpha;
        draw();
      }
    },
  };
}

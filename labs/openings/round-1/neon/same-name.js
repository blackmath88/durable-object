// Direction 1: "Sleep & Return" (same-name.js)
// Thesis: The viewer sees a Worker run a request without keeping state and a database hold a
// saved bar without running work, then watches one named circle (room/7) wake, do +1, keep
// its saved bar while asleep, and wake again at 1 to reach 2 for a second caller — concluding
// that a Durable Object is one named thing that both runs work and keeps its own memory.

const SANS = 'ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif';
const MONO = "ui-monospace,SFMono-Regular,Menlo,monospace";

const TOTAL_MS = 7200;

const EVENTS = [
  {
    id: "start",
    at: 0,
    status: "One caller is ready.",
  },
  {
    id: "worker",
    at: 200,
    status: "A Worker runs a quick request and answers without keeping a tally.",
  },
  {
    id: "database",
    at: 1450,
    status: "A database holds a saved blue bar without running work.",
  },
  {
    id: "call1",
    at: 2150,
    status: "room/7 wakes for the first caller, runs +1, saves 1 inside, and replies 1.",
  },
  {
    id: "sleep",
    at: 3900,
    status: "room/7 goes to sleep while keeping 1 saved inside itself.",
  },
  {
    id: "call2",
    at: 4850,
    status: "A second caller reaches room/7 by name, waking 1, saving 2, and receiving 2.",
  },
  {
    id: "done",
    at: 6600,
    status: "room/7 rests asleep again, still holding 2 saved inside its named boundary.",
  },
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeIO = (t) => {
  const c = clamp01(t);
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
};
const seg = (t, a, b) => clamp01((t - a) / (b - a));

export function mount(host, { reducedMotion = false, onStatus } = {}) {
  if (!host) throw new Error("mount requires a host element");

  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Durable Object diagram: Worker, database, and named room/7");
  host.replaceChildren(canvas);

  const ctx = canvas.getContext("2d");

  const probe = document.createElement("i");
  probe.style.display = "none";
  host.append(probe);

  const C = {};
  function readTheme() {
    for (const k of ["bg", "sub", "ink", "inv", "mid", "dim", "ring", "soft", "line", "blue", "red"]) {
      probe.style.color = `var(--${k})`;
      C[k] = getComputedStyle(probe).color;
    }
  }
  readTheme();

  let W = 0;
  let H = 0;
  let destroyed = false;
  let isReduced = Boolean(reducedMotion);
  let playing = false;
  let paused = false;
  let elapsed = isReduced ? TOTAL_MS : 0;
  let rafId = 0;
  let lastNow = 0;
  let lastEventIdx = -1;

  function emitStatusFor(t) {
    let idx = 0;
    for (let i = 0; i < EVENTS.length; i++) {
      if (t >= EVENTS[i].at) idx = i;
    }
    if (idx !== lastEventIdx) {
      lastEventIdx = idx;
      const msg = EVENTS[idx].status;
      canvas.setAttribute("aria-label", `Durable Object diagram. ${msg}`);
      if (typeof onStatus === "function") onStatus(msg);
    }
  }

  function layout() {
    const portrait = W < 460 || H > W * 0.96;
    if (portrait) {
      const topY = Math.max(42, H * 0.13);
      return {
        portrait: true,
        u: Math.max(0.88, Math.min(1.04, W / 340)),
        worker: { x: W * 0.27, y: topY, w: 80, h: 34 },
        db: { x: W * 0.72, y: topY, w: 92, h: 34 },
        p1: { x: W * 0.19, y: H * 0.43, r: 6.5 },
        p2: { x: W * 0.19, y: H * 0.78, r: 6.5 },
        obj: { x: W * 0.67, y: H * 0.60, r: Math.min(54, W * 0.165, H * 0.155) },
      };
    }
    return {
      portrait: false,
      u: Math.max(0.94, Math.min(1.18, Math.min(W / 680, H / 460))),
      worker: { x: W * 0.30, y: H * 0.16, w: 96, h: 38 },
      db: { x: W * 0.30, y: H * 0.84, w: 106, h: 38 },
      p1: { x: W * 0.15, y: H * 0.40, r: 7.5 },
      p2: { x: W * 0.15, y: H * 0.64, r: 7.5 },
      obj: { x: W * 0.73, y: H * 0.50, r: Math.min(76, W * 0.11, H * 0.175) },
    };
  }

  function derive(t) {
    const isFinal = t >= TOTAL_MS;

    // Worker beat: 200..1380
    const wReq = seg(t, 200, 620);
    const wWork = seg(t, 620, 940);
    const wRep = seg(t, 940, 1340);

    // Database quiet beat: 1450..2050
    const dbPulse = Math.sin(seg(t, 1450, 2050) * Math.PI);

    // Call 1 to room/7: 2150..3850
    const c1Req = seg(t, 2150, 2750);
    const c1Work = seg(t, 2750, 3250);
    const c1Rep = seg(t, 3250, 3820);

    // Sleep 1: 3900..4800 (clear full beat asleep with 1 + blue bar still inside!)
    const sleepIn = seg(t, 3900, 4240);

    // Call 2 to room/7: 4850..6480
    const c2Appear = isFinal ? 1 : seg(t, 4550, 4880);
    const c2Req = seg(t, 4850, 5400);
    const c2Work = seg(t, 5400, 5920);
    const c2Rep = seg(t, 5920, 6480);

    // Sleep 2: 6600..7050 (settles asleep holding 2 + two blue bars inside)
    const sleepFinal = seg(t, 6600, 7050);

    let awake = 0;
    if (isFinal) {
      awake = 0;
    } else if (t < 2650) {
      awake = 0;
    } else if (t < 3900) {
      awake = easeIO(seg(t, 2650, 2900));
    } else if (t < 5300) {
      awake = 1 - easeIO(sleepIn);
    } else if (t < 6600) {
      awake = easeIO(seg(t, 5300, 5540));
    } else {
      awake = 1 - easeIO(sleepFinal);
    }

    const count = t >= 5880 ? 2 : t >= 3200 ? 1 : 0;
    const reply1 = t >= 3790 ? 1 : null;
    const reply2 = t >= 6450 ? 2 : null;
    const ripple =
      t >= 3200 && t < 3720
        ? 1 - seg(t, 3200, 3720)
        : t >= 5880 && t < 6400
          ? 1 - seg(t, 5880, 6400)
          : 0;

    return {
      isFinal,
      awake,
      count,
      reply1,
      reply2,
      ripple,
      wReq,
      wWork,
      wRep,
      dbPulse,
      c1Req,
      c1Work,
      c1Rep,
      c2Appear,
      c2Req,
      c2Work,
      c2Rep,
    };
  }

  function drawDot(x, y, r, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPill(x, y, text, u, filled = true) {
    const fs = Math.round(11.5 * u);
    ctx.font = `600 ${fs}px ${SANS}`;
    const pw = Math.max(26 * u, ctx.measureText(text).width + 13 * u);
    const ph = 19 * u;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph / 2);
    if (filled) {
      ctx.fillStyle = C.blue;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
    } else {
      ctx.fillStyle = C.sub;
      ctx.fill();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = C.blue;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawMovingPacket(from, to, progress, startPad, endPad, label, u) {
    if (progress <= 0 || progress >= 1) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const q = easeIO(progress);
    const d = startPad + (dist - startPad - endPad) * q;
    const mx = from.x + ux * d;
    const my = from.y + uy * d;
    if (label) {
      drawPill(mx, my, label, u, true);
    } else {
      for (let k = 3; k > 0; k--) {
        const qk = easeIO(Math.max(0, progress - k * 0.04));
        const dk = startPad + (dist - startPad - endPad) * qk;
        drawDot(from.x + ux * dk, from.y + uy * dk, 4.5 - k * 0.7, C.blue, 0.14 * (4 - k));
      }
      drawDot(mx, my, 5, C.blue, 1);
    }
  }

  function drawWorker(box, activeProgress, settled, u) {
    const { x, y, w, h } = box;
    ctx.fillStyle = C.bg;
    ctx.strokeStyle = C.ring;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 9);
    ctx.fill();
    ctx.stroke();

    // Clean blue working stroke along top edge (same visual language as Durable Object rim)
    const pad = 12;
    const span = w - pad * 2;
    const topEdgeY = y - h / 2 - 4.5;
    if (activeProgress > 0 && activeProgress < 1) {
      ctx.save();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - span / 2, topEdgeY);
      ctx.lineTo(x - span / 2 + span * easeIO(activeProgress), topEdgeY);
      ctx.stroke();
      ctx.restore();
    } else if (settled) {
      ctx.save();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - span * 0.36, topEdgeY);
      ctx.lineTo(x + span * 0.36, topEdgeY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.font = `500 ${Math.round(13 * u)}px ${SANS}`;
    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Worker", x, y + 0.5);
  }

  function drawDatabase(box, pulse, u) {
    const { x, y, w, h } = box;
    ctx.fillStyle = C.bg;
    ctx.strokeStyle = pulse > 0.05 ? C.blue : C.ring;
    ctx.lineWidth = pulse > 0.05 ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 9);
    ctx.fill();
    ctx.stroke();

    // Two blue saved bars inside, no working stroke
    const bw = 4.5 * u;
    const bh = 11 * u;
    const gap = 3 * u;
    const startX = x - w / 2 + 10 * u;
    ctx.fillStyle = C.blue;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.roundRect(startX + i * (bw + gap), y - bh / 2, bw, bh, 1.8);
      ctx.fill();
    }

    ctx.font = `500 ${Math.round(13 * u)}px ${SANS}`;
    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("database", x + 10 * u, y + 0.5);
  }

  function draw() {
    if (destroyed || !W || !H) return;
    ctx.clearRect(0, 0, W, H);

    const L = layout();
    const u = L.u;
    const s = derive(elapsed);

    // Subtle wire from p1 to Worker only during Worker beat (fades out cleanly before final still)
    const workerEdge = {
      x: L.portrait ? L.worker.x : L.worker.x - L.worker.w / 2,
      y: L.portrait ? L.worker.y + L.worker.h / 2 : L.worker.y + 4,
    };
    if (elapsed >= 140 && elapsed <= 1550) {
      ctx.save();
      ctx.strokeStyle = C.ring;
      ctx.globalAlpha = 0.65 * (1 - seg(elapsed, 1300, 1550));
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(L.p1.x, L.p1.y);
      ctx.lineTo(workerEdge.x, workerEdge.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Main wires from callers to room/7
    ctx.save();
    ctx.strokeStyle = C.ring;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(L.p1.x, L.p1.y);
    ctx.lineTo(L.obj.x, L.obj.y);
    ctx.stroke();
    if (s.c2Appear > 0.02) {
      ctx.globalAlpha = s.c2Appear;
      ctx.beginPath();
      ctx.moveTo(L.p2.x, L.p2.y);
      ctx.lineTo(L.obj.x, L.obj.y);
      ctx.stroke();
    }
    ctx.restore();

    // Draw Worker & database (separate, never wired together)
    drawWorker(L.worker, s.wWork, s.isFinal || elapsed >= 940, u);
    drawDatabase(L.db, s.dbPulse, u);

    // Moving messages
    drawMovingPacket(L.p1, workerEdge, s.wReq, L.p1.r + 4, 4, null, u);
    drawMovingPacket(workerEdge, L.p1, s.wRep, 4, L.p1.r + 4, null, u);

    drawMovingPacket(L.p1, L.obj, s.c1Req, L.p1.r + 5, L.obj.r + 6, "+1", u);
    drawMovingPacket(L.obj, L.p1, s.c1Rep, L.obj.r + 6, L.p1.r + 5, "→ 1", u);

    drawMovingPacket(L.p2, L.obj, s.c2Req, L.p2.r + 5, L.obj.r + 6, "+1", u);
    drawMovingPacket(L.obj, L.p2, s.c2Rep, L.obj.r + 6, L.p2.r + 5, "→ 2", u);

    // Named Durable Object: room/7
    {
      const { x, y, r } = L.obj;

      if (s.ripple > 0) {
        ctx.save();
        ctx.globalAlpha = s.ripple * 0.35;
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r + (1 - s.ripple) * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Base circle (asleep outline vs awake filled)
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = C.sub;
      ctx.fill();

      if (s.awake > 0.01) {
        ctx.save();
        ctx.globalAlpha = s.awake;
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (s.awake < 0.99) {
        ctx.save();
        ctx.globalAlpha = 1 - s.awake;
        ctx.strokeStyle = C.ring;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Working blue rim
      const activeWork = s.c1Work > 0 && s.c1Work < 1 ? s.c1Work : s.c2Work > 0 && s.c2Work < 1 ? s.c2Work : 0;
      if (activeWork > 0) {
        ctx.save();
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, r + 5.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * activeWork);
        ctx.stroke();
        ctx.restore();
      } else if (s.isFinal) {
        ctx.save();
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(x, y, r + 5.5, -Math.PI * 0.65, Math.PI * 0.12);
        ctx.stroke();
        ctx.restore();
      }

      // Saved number inside circle (persists visibly while asleep!)
      const numColor = s.awake > 0.5 ? C.inv : C.ink;
      const numFs = Math.round(Math.max(20, Math.min(34, r * 0.52)));
      ctx.font = `600 ${numFs}px ${SANS}`;
      ctx.fillStyle = numColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(s.count), x, y - r * 0.12);

      // Private blue storage bars inside circle (stay inside even when asleep!)
      if (s.count > 0) {
        const bw = 6 * u;
        const bh = 11 * u;
        const gap = 5 * u;
        const total = s.count * bw + (s.count - 1) * gap;
        const by = y + r * 0.44;
        ctx.fillStyle = C.blue;
        for (let i = 0; i < s.count; i++) {
          ctx.beginPath();
          ctx.roundRect(x - total / 2 + i * (bw + gap), by - bh / 2, bw, bh, 2);
          ctx.fill();
        }
      }

      // Monospace nameplate below circle
      ctx.font = `500 ${Math.round(13 * u)}px ${MONO}`;
      ctx.fillStyle = C.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("room/7", x, y + r + 18 * u);
    }

    // Callers (people dots) + unmistakable reply pills
    drawDot(L.p1.x, L.p1.y, L.p1.r, C.ink, 1);
    if (s.reply1 !== null) {
      drawPill(L.p1.x, L.p1.y - L.p1.r - 17 * u, `→ ${s.reply1}`, u, false);
    }

    if (s.c2Appear > 0.02) {
      drawDot(L.p2.x, L.p2.y, L.p2.r, C.mid, s.c2Appear);
      if (s.reply2 !== null) {
        drawPill(L.p2.x, L.p2.y + L.p2.r + 17 * u, `→ ${s.reply2}`, u, false);
      }
    }
  }

  function step(now) {
    if (destroyed || !playing || paused || isReduced) {
      rafId = 0;
      return;
    }
    const dt = Math.min(50, Math.max(0, now - lastNow));
    lastNow = now;
    elapsed = Math.min(TOTAL_MS, elapsed + dt);
    emitStatusFor(elapsed);
    draw();
    if (elapsed >= TOTAL_MS) {
      playing = false;
      rafId = 0;
    } else {
      rafId = requestAnimationFrame(step);
    }
  }

  function stopRaf() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function size() {
    if (destroyed) return;
    const rect = host.getBoundingClientRect();
    W = Math.round(rect.width);
    H = Math.round(rect.height);
    if (!W || !H) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  const ro = new ResizeObserver(size);
  ro.observe(host);

  const mo = new MutationObserver(() => {
    readTheme();
    draw();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });

  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onMq = () => {
    readTheme();
    draw();
  };
  mq.addEventListener("change", onMq);
  window.addEventListener("resize", size);

  size();
  emitStatusFor(elapsed);
  draw();

  return {
    play() {
      if (destroyed) return;
      stopRaf();
      if (isReduced) {
        elapsed = TOTAL_MS;
        playing = false;
        paused = false;
        lastEventIdx = -1;
        emitStatusFor(elapsed);
        draw();
        return;
      }
      elapsed = 0;
      playing = true;
      paused = false;
      lastEventIdx = -1;
      emitStatusFor(0);
      draw();
      lastNow = performance.now();
      rafId = requestAnimationFrame(step);
    },
    pause() {
      if (destroyed || !playing) return;
      paused = true;
      stopRaf();
    },
    resume() {
      if (destroyed || isReduced || !playing || !paused) return;
      paused = false;
      lastNow = performance.now();
      rafId = requestAnimationFrame(step);
    },
    showFinal() {
      if (destroyed) return;
      stopRaf();
      playing = false;
      paused = false;
      elapsed = TOTAL_MS;
      lastEventIdx = -1;
      emitStatusFor(elapsed);
      draw();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopRaf();
      ro.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", size);
      host.replaceChildren();
    },
    getState() {
      const s = derive(elapsed);
      return {
        direction: "same-name",
        elapsed: Math.round(elapsed),
        duration: TOTAL_MS,
        playing,
        paused,
        done: elapsed >= TOTAL_MS,
        reducedMotion: isReduced,
        count: s.count,
        awake: s.awake > 0.5,
        status: EVENTS[Math.max(0, lastEventIdx)].status,
      };
    },
    firstPoint() {
      const rect = host.getBoundingClientRect();
      if (!W || !H) {
        W = Math.round(rect.width);
        H = Math.round(rect.height);
      }
      const L = layout();
      return {
        x: rect.left + L.p1.x,
        y: rect.top + L.p1.y,
        r: L.p1.r,
      };
    },
  };
}

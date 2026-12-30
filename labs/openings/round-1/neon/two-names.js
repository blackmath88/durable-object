// Direction 3: "Same Name, Same One" (two-names.js)
// Thesis: The viewer sees a Worker serve callers without keeping state and a database hold
// bars passively, then watches calls to room/a and room/b each reach their own named circle
// where room/a counts 1 to 2 while room/b stays at 1 — concluding that each name reaches one
// specific Durable Object that runs work on its own private memory.

const SANS = 'ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif';
const MONO = "ui-monospace,SFMono-Regular,Menlo,monospace";

const TOTAL_MS = 7000;

const EVENTS = [
  {
    id: "start",
    at: 0,
    status: "One caller is ready.",
  },
  {
    id: "worker",
    at: 180,
    status: "A Worker runs a request and returns without keeping a count.",
  },
  {
    id: "database",
    at: 1350,
    status: "A database holds saved bars passively without doing work.",
  },
  {
    id: "callA1",
    at: 2000,
    status: "First caller asks room/a for +1; room/a wakes, saves 1, and replies 1.",
  },
  {
    id: "callB1",
    at: 3600,
    status: "Another caller asks room/b for +1; a separate circle saves 1 and replies 1.",
  },
  {
    id: "callA2",
    at: 5200,
    status: "A third caller asks room/a for +1; the same room/a saves 2 while room/b stays at 1.",
  },
  {
    id: "done",
    at: TOTAL_MS,
    status: "Each name reaches its own Durable Object: room/a holds 2, room/b holds 1.",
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
  canvas.setAttribute("aria-label", "Durable Object diagram: Worker, database, room/a, and room/b");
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
      const topY = Math.max(38, H * 0.11);
      const r = Math.min(39, W * 0.12, H * 0.11);
      return {
        portrait: true,
        u: Math.max(0.86, Math.min(1.02, W / 340)),
        worker: { x: W * 0.27, y: topY, w: 78, h: 32 },
        db: { x: W * 0.72, y: topY, w: 88, h: 32 },
        p1: { x: W * 0.24, y: H * 0.34, r: 6 },
        p3: { x: W * 0.24, y: H * 0.54, r: 6 },
        p2: { x: W * 0.24, y: H * 0.79, r: 6 },
        objA: { x: W * 0.72, y: H * 0.43, r },
        objB: { x: W * 0.72, y: H * 0.79, r },
      };
    }
    const leftX = W * 0.15;
    const r = Math.min(54, W * 0.08, H * 0.125);
    return {
      portrait: false,
      u: Math.max(0.92, Math.min(1.18, Math.min(W / 680, H / 460))),
      worker: { x: leftX, y: H * 0.30, w: 94, h: 38 },
      db: { x: leftX, y: H * 0.70, w: 104, h: 38 },
      p1: { x: W * 0.44, y: H * 0.21, r: 7 },
      p3: { x: W * 0.44, y: H * 0.45, r: 7 },
      p2: { x: W * 0.44, y: H * 0.74, r: 7 },
      objA: { x: W * 0.77, y: H * 0.31, r },
      objB: { x: W * 0.77, y: H * 0.72, r },
    };
  }

  function derive(t) {
    const isFinal = t >= TOTAL_MS;

    const wReq = seg(t, 180, 580);
    const wWork = seg(t, 580, 880);
    const wRep = seg(t, 880, 1280);

    const dbPulse = Math.sin(seg(t, 1350, 1920) * Math.PI);

    const a1Req = seg(t, 2000, 2520);
    const a1Work = seg(t, 2520, 2980);
    const a1Rep = seg(t, 2980, 3480);

    const p2Appear = isFinal ? 1 : seg(t, 3420, 3680);
    const b1Req = seg(t, 3600, 4120);
    const b1Work = seg(t, 4120, 4580);
    const b1Rep = seg(t, 4580, 5080);

    const p3Appear = isFinal ? 1 : seg(t, 5020, 5260);
    const a2Req = seg(t, 5200, 5750);
    const a2Work = seg(t, 5750, 6250);
    const a2Rep = seg(t, 6250, 6820);

    const awakeA = isFinal ? 1 : easeIO(seg(t, 2460, 2700));
    const awakeB = isFinal ? 1 : easeIO(seg(t, 4060, 4300));

    const countA = t >= 6200 ? 2 : t >= 2940 ? 1 : 0;
    const countB = t >= 4540 ? 1 : 0;

    const reply1 = t >= 3450 ? 1 : null;
    const reply2 = t >= 5050 ? 1 : null;
    const reply3 = t >= 6800 ? 2 : null;

    return {
      isFinal,
      wReq,
      wWork,
      wRep,
      dbPulse,
      a1Req,
      a1Work,
      a1Rep,
      p2Appear,
      b1Req,
      b1Work,
      b1Rep,
      p3Appear,
      a2Req,
      a2Work,
      a2Rep,
      awakeA,
      awakeB,
      countA,
      countB,
      reply1,
      reply2,
      reply3,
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
    const fs = Math.round(11 * u);
    ctx.font = `600 ${fs}px ${SANS}`;
    const pw = Math.max(24 * u, ctx.measureText(text).width + 12 * u);
    const ph = 18 * u;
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
      drawDot(mx, my, 4.8, C.blue, 1);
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

    ctx.font = `500 ${Math.round(12.5 * u)}px ${SANS}`;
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

    const bw = 4.5 * u;
    const bh = 10.5 * u;
    const gap = 3 * u;
    const startX = x - w / 2 + 9 * u;
    ctx.fillStyle = C.blue;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.roundRect(startX + i * (bw + gap), y - bh / 2, bw, bh, 1.8);
      ctx.fill();
    }

    ctx.font = `500 ${Math.round(12.5 * u)}px ${SANS}`;
    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("database", x + 10 * u, y + 0.5);
  }

  function drawObject(obj, name, awake, count, activeWork, isFinal, u) {
    const { x, y, r } = obj;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = C.sub;
    ctx.fill();

    if (awake > 0.01) {
      ctx.save();
      ctx.globalAlpha = awake;
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (awake < 0.99) {
      ctx.save();
      ctx.globalAlpha = 1 - awake;
      ctx.strokeStyle = C.ring;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (activeWork > 0) {
      ctx.save();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * activeWork);
      ctx.stroke();
      ctx.restore();
    } else if (isFinal) {
      ctx.save();
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(x, y, r + 5, -Math.PI * 0.65, Math.PI * 0.1);
      ctx.stroke();
      ctx.restore();
    }

    const numFs = Math.round(Math.max(17, Math.min(28, r * 0.5)));
    ctx.font = `600 ${numFs}px ${SANS}`;
    ctx.fillStyle = awake > 0.5 ? C.inv : C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(count), x, y - r * 0.12);

    if (count > 0) {
      const bw = 5.5 * u;
      const bh = 9.5 * u;
      const gap = 4.5 * u;
      const total = count * bw + (count - 1) * gap;
      const by = y + r * 0.44;
      ctx.fillStyle = C.blue;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.roundRect(x - total / 2 + i * (bw + gap), by - bh / 2, bw, bh, 2);
        ctx.fill();
      }
    }

    ctx.font = `500 ${Math.round(12.5 * u)}px ${MONO}`;
    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, x, y + r + 15 * u);
  }

  function draw() {
    if (destroyed || !W || !H) return;
    ctx.clearRect(0, 0, W, H);

    const L = layout();
    const u = L.u;
    const s = derive(elapsed);

    // Subtle wire to Worker only during Worker beat (fades out cleanly before final still)
    const workerEdge = {
      x: L.portrait ? L.worker.x : L.worker.x + L.worker.w / 2,
      y: L.portrait ? L.worker.y + L.worker.h / 2 : L.worker.y,
    };
    if (elapsed >= 120 && elapsed <= 1480) {
      ctx.save();
      ctx.strokeStyle = C.ring;
      ctx.globalAlpha = 0.6 * (1 - seg(elapsed, 1240, 1480));
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(L.p1.x, L.p1.y);
      ctx.lineTo(workerEdge.x, workerEdge.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Main wires
    ctx.save();
    ctx.strokeStyle = C.ring;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(L.p1.x, L.p1.y);
    ctx.lineTo(L.objA.x, L.objA.y);
    ctx.stroke();

    if (s.p2Appear > 0.02) {
      ctx.globalAlpha = s.p2Appear;
      ctx.beginPath();
      ctx.moveTo(L.p2.x, L.p2.y);
      ctx.lineTo(L.objB.x, L.objB.y);
      ctx.stroke();
    }
    if (s.p3Appear > 0.02) {
      ctx.globalAlpha = s.p3Appear;
      ctx.beginPath();
      ctx.moveTo(L.p3.x, L.p3.y);
      ctx.lineTo(L.objA.x, L.objA.y);
      ctx.stroke();
    }
    ctx.restore();

    drawWorker(L.worker, s.wWork, s.isFinal || elapsed >= 880, u);
    drawDatabase(L.db, s.dbPulse, u);

    // Moving packets
    drawMovingPacket(L.p1, workerEdge, s.wReq, L.p1.r + 4, 4, null, u);
    drawMovingPacket(workerEdge, L.p1, s.wRep, 4, L.p1.r + 4, null, u);

    drawMovingPacket(L.p1, L.objA, s.a1Req, L.p1.r + 4, L.objA.r + 5, "+1", u);
    drawMovingPacket(L.objA, L.p1, s.a1Rep, L.objA.r + 5, L.p1.r + 4, "→ 1", u);

    drawMovingPacket(L.p2, L.objB, s.b1Req, L.p2.r + 4, L.objB.r + 5, "+1", u);
    drawMovingPacket(L.objB, L.p2, s.b1Rep, L.objB.r + 5, L.p2.r + 4, "→ 1", u);

    drawMovingPacket(L.p3, L.objA, s.a2Req, L.p3.r + 4, L.objA.r + 5, "+1", u);
    drawMovingPacket(L.objA, L.p3, s.a2Rep, L.objA.r + 5, L.p3.r + 4, "→ 2", u);

    // Objects: room/a and room/b
    const workA = s.a1Work > 0 && s.a1Work < 1 ? s.a1Work : s.a2Work > 0 && s.a2Work < 1 ? s.a2Work : 0;
    const workB = s.b1Work > 0 && s.b1Work < 1 ? s.b1Work : 0;
    drawObject(L.objA, "room/a", s.awakeA, s.countA, workA, s.isFinal, u);
    drawObject(L.objB, "room/b", s.awakeB, s.countB, workB, s.isFinal, u);

    // Callers with reply pills strictly to the LEFT of each dot (never overlapping wires!)
    const pillOffsetX = L.portrait ? -30 * u : -32 * u;
    drawDot(L.p1.x, L.p1.y, L.p1.r, C.ink, 1);
    if (s.reply1 !== null) {
      drawPill(L.p1.x + pillOffsetX, L.p1.y, `→ ${s.reply1}`, u, false);
    }

    if (s.p3Appear > 0.02) {
      drawDot(L.p3.x, L.p3.y, L.p3.r, C.mid, s.p3Appear);
      if (s.reply3 !== null) {
        drawPill(L.p3.x + pillOffsetX, L.p3.y, `→ ${s.reply3}`, u, false);
      }
    }

    if (s.p2Appear > 0.02) {
      drawDot(L.p2.x, L.p2.y, L.p2.r, C.mid, s.p2Appear);
      if (s.reply2 !== null) {
        drawPill(L.p2.x + pillOffsetX, L.p2.y, `→ ${s.reply2}`, u, false);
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
        direction: "two-names",
        elapsed: Math.round(elapsed),
        duration: TOTAL_MS,
        playing,
        paused,
        done: elapsed >= TOTAL_MS,
        reducedMotion: isReduced,
        countA: s.countA,
        countB: s.countB,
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

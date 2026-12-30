// Direction 2: "Inside the Shell" (private-wall.js)
// Thesis: The viewer sees a Worker act without keeping state, a database hold data passively,
// and an outside peek at tab/12's storage get refused at the wall while calls to tab/12 by name
// run work and update its private inner bars from 1 to 2 — concluding that a Durable Object
// combines execution and private storage behind one named boundary.

const SANS = 'ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif';
const MONO = "ui-monospace,SFMono-Regular,Menlo,monospace";

const TOTAL_MS = 6800;

const EVENTS = [
  {
    id: "start",
    at: 0,
    status: "One caller is ready.",
  },
  {
    id: "worker",
    at: 180,
    status: "A Worker runs a request and returns without keeping storage.",
  },
  {
    id: "database",
    at: 1400,
    status: "A database holds saved bars passively without doing work.",
  },
  {
    id: "call1",
    at: 2100,
    status: "tab/12 runs +1 and stores 1 inside its private wall.",
  },
  {
    id: "refuse",
    at: 3850,
    status: "A direct peek at tab/12's storage from outside is refused.",
  },
  {
    id: "call2",
    at: 5050,
    status: "Asking tab/12 by name runs +1 and updates its private memory to 2.",
  },
  {
    id: "done",
    at: TOTAL_MS,
    status: "tab/12 does work and guards its own private storage behind one name.",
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
  canvas.setAttribute("aria-label", "Durable Object diagram: Worker, database, and private tab/12");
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
        p1: { x: W * 0.18, y: H * 0.42, r: 6.5 },
        p2: { x: W * 0.18, y: H * 0.76, r: 6.5 },
        obj: { x: W * 0.68, y: H * 0.56, r: Math.min(54, W * 0.165, H * 0.15) },
      };
    }
    const topY = H * 0.14;
    return {
      portrait: false,
      u: Math.max(0.94, Math.min(1.18, Math.min(W / 680, H / 460))),
      worker: { x: W * 0.26, y: topY, w: 96, h: 38 },
      db: { x: W * 0.74, y: topY, w: 106, h: 38 },
      p1: { x: W * 0.20, y: H * 0.44, r: 7.5 },
      p2: { x: W * 0.20, y: H * 0.75, r: 7.5 },
      obj: { x: W * 0.66, y: H * 0.58, r: Math.min(76, W * 0.11, H * 0.17) },
    };
  }

  function derive(t) {
    const isFinal = t >= TOTAL_MS;
    const wReq = seg(t, 180, 620);
    const wWork = seg(t, 620, 920);
    const wRep = seg(t, 920, 1320);

    const dbPulse = Math.sin(seg(t, 1400, 2000) * Math.PI);

    const c1Req = seg(t, 2100, 2700);
    const c1Work = seg(t, 2700, 3200);
    const c1Rep = seg(t, 3200, 3750);

    const p2Appear = isFinal ? 1 : seg(t, 3650, 3950);
    const peekGo = seg(t, 3900, 4450);
    const peekBounce = seg(t, 4450, 4950);
    const refusedFlash = t >= 4420 && t < 5050 ? 1 - seg(t, 4420, 5050) : 0;
    const showRefusalMark = t >= 4420;

    const c2Req = seg(t, 5050, 5600);
    const c2Work = seg(t, 5600, 6100);
    const c2Rep = seg(t, 6100, 6650);

    const count = t >= 6050 ? 2 : t >= 3150 ? 1 : 0;
    const reply1 = t >= 3720 ? 1 : null;
    const reply2 = t >= 6620 ? 2 : null;

    return {
      isFinal,
      count,
      reply1,
      reply2,
      wReq,
      wWork,
      wRep,
      dbPulse,
      c1Req,
      c1Work,
      c1Rep,
      p2Appear,
      peekGo,
      peekBounce,
      refusedFlash,
      showRefusalMark,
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

  function drawMovingPacket(from, to, progress, startPad, endPad, label, u, color = C.blue) {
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
      drawDot(mx, my, 5, color, 1);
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
    const workerEdge = { x: L.worker.x, y: L.worker.y + L.worker.h / 2 };
    if (elapsed >= 120 && elapsed <= 1520) {
      ctx.save();
      ctx.strokeStyle = C.ring;
      ctx.globalAlpha = 0.6 * (1 - seg(elapsed, 1280, 1520));
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(L.p1.x, L.p1.y);
      ctx.lineTo(workerEdge.x, workerEdge.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Direct-peek path (curved cleanly below, hitting lower-left outer wall well clear of nameplate)
    const wallAngle = Math.PI * 0.74;
    const wallHit = {
      x: L.obj.x + Math.cos(wallAngle) * (L.obj.r + 9),
      y: L.obj.y + Math.sin(wallAngle) * (L.obj.r + 9),
    };
    const peekCtrl = {
      x: (L.p2.x + wallHit.x) * 0.5 + 4,
      y: Math.max(L.p2.y, wallHit.y) + (L.portrait ? 26 : 42),
    };

    if (s.p2Appear > 0.02 && (s.peekGo > 0 || s.showRefusalMark)) {
      ctx.save();
      ctx.strokeStyle = C.red;
      ctx.globalAlpha = s.isFinal ? 0.58 : 0.78;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(L.p2.x, L.p2.y);
      ctx.quadraticCurveTo(peekCtrl.x, peekCtrl.y, wallHit.x, wallHit.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Regular named-call wires
    ctx.save();
    ctx.strokeStyle = C.ring;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(L.p1.x, L.p1.y);
    ctx.lineTo(L.obj.x, L.obj.y);
    ctx.stroke();
    if (s.p2Appear > 0.02) {
      ctx.globalAlpha = s.p2Appear;
      ctx.beginPath();
      ctx.moveTo(L.p2.x, L.p2.y);
      ctx.lineTo(L.obj.x, L.obj.y);
      ctx.stroke();
    }
    ctx.restore();

    drawWorker(L.worker, s.wWork, s.isFinal || elapsed >= 920, u);
    drawDatabase(L.db, s.dbPulse, u);

    // Moving packets
    drawMovingPacket(L.p1, workerEdge, s.wReq, L.p1.r + 4, 4, null, u);
    drawMovingPacket(workerEdge, L.p1, s.wRep, 4, L.p1.r + 4, null, u);

    drawMovingPacket(L.p1, L.obj, s.c1Req, L.p1.r + 5, L.obj.r + 6, "+1", u);
    drawMovingPacket(L.obj, L.p1, s.c1Rep, L.obj.r + 6, L.p1.r + 5, "→ 1", u);

    // Direct peek dot along quadratic curve
    if (s.peekGo > 0 && s.peekGo < 1) {
      const q = easeIO(s.peekGo);
      const mt = 1 - q;
      const px = mt * mt * L.p2.x + 2 * mt * q * peekCtrl.x + q * q * wallHit.x;
      const py = mt * mt * L.p2.y + 2 * mt * q * peekCtrl.y + q * q * wallHit.y;
      drawDot(px, py, 5, C.red, 1);
    } else if (s.peekBounce > 0 && s.peekBounce < 1) {
      const q = 1 - easeIO(s.peekBounce) * 0.45;
      const mt = 1 - q;
      const px = mt * mt * L.p2.x + 2 * mt * q * peekCtrl.x + q * q * wallHit.x;
      const py = mt * mt * L.p2.y + 2 * mt * q * peekCtrl.y + q * q * wallHit.y;
      drawDot(px, py, 4.5, C.red, 1 - s.peekBounce);
    }

    drawMovingPacket(L.p2, L.obj, s.c2Req, L.p2.r + 5, L.obj.r + 6, "+1", u);
    drawMovingPacket(L.obj, L.p2, s.c2Rep, L.obj.r + 6, L.p2.r + 5, "→ 2", u);

    // Named Durable Object: tab/12 with inner private storage pocket
    {
      const { x, y, r } = L.obj;

      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Inner private storage pocket
      const pocketW = r * 0.92;
      const pocketH = r * 0.46;
      const pocketY = y + r * 0.34;
      ctx.save();
      ctx.strokeStyle = C.inv;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(x - pocketW / 2, pocketY - pocketH / 2, pocketW, pocketH, pocketH / 2);
      ctx.stroke();
      ctx.restore();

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

      // Red boundary shield flash
      if (s.refusedFlash > 0) {
        ctx.save();
        ctx.strokeStyle = C.red;
        ctx.globalAlpha = s.refusedFlash;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, r + 5.5, wallAngle - 0.5, wallAngle + 0.5);
        ctx.stroke();
        ctx.restore();
      }

      // Persistent red refusal X at outer wall
      if (s.showRefusalMark) {
        ctx.save();
        ctx.strokeStyle = C.red;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        const sz = 4.5 * u;
        ctx.beginPath();
        ctx.moveTo(wallHit.x - sz, wallHit.y - sz);
        ctx.lineTo(wallHit.x + sz, wallHit.y + sz);
        ctx.moveTo(wallHit.x + sz, wallHit.y - sz);
        ctx.lineTo(wallHit.x - sz, wallHit.y + sz);
        ctx.stroke();
        ctx.restore();
      }

      const numFs = Math.round(Math.max(19, Math.min(32, r * 0.48)));
      ctx.font = `600 ${numFs}px ${SANS}`;
      ctx.fillStyle = C.inv;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(s.count), x, y - r * 0.24);

      if (s.count > 0) {
        const bw = 6 * u;
        const bh = 10.5 * u;
        const gap = 5 * u;
        const total = s.count * bw + (s.count - 1) * gap;
        ctx.fillStyle = C.blue;
        for (let i = 0; i < s.count; i++) {
          ctx.beginPath();
          ctx.roundRect(x - total / 2 + i * (bw + gap), pocketY - bh / 2, bw, bh, 2);
          ctx.fill();
        }
      }

      ctx.font = `500 ${Math.round(13 * u)}px ${MONO}`;
      ctx.fillStyle = C.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("tab/12", x, y + r + 20 * u);
    }

    // Callers
    drawDot(L.p1.x, L.p1.y, L.p1.r, C.ink, 1);
    if (s.reply1 !== null) {
      drawPill(L.p1.x, L.p1.y - L.p1.r - 17 * u, `→ ${s.reply1}`, u, false);
    }

    if (s.p2Appear > 0.02) {
      drawDot(L.p2.x, L.p2.y, L.p2.r, C.mid, s.p2Appear);
      if (s.reply2 !== null) {
        drawPill(L.p2.x, L.p2.y - L.p2.r - 17 * u, `→ ${s.reply2}`, u, false);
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
        direction: "private-wall",
        elapsed: Math.round(elapsed),
        duration: TOTAL_MS,
        playing,
        paused,
        done: elapsed >= TOTAL_MS,
        reducedMotion: isReduced,
        count: s.count,
        refused: s.showRefusalMark,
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

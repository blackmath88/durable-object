// Section 1: The Shallows — derived from Monolith-03.html scene 1 only.
// Unmarked black monolith, moonlit ridges, dithered shore, reflections,
// white flecks and refined chimpanzee silhouettes.

// Dark pixels thin out into whatever surface the reader's theme gives section 2.
export function initSeam(canvas) {
  const g = canvas.getContext("2d");
  const cell = 3;
  function build() {
    const w = (canvas.width = Math.ceil(canvas.clientWidth / cell));
    const h = (canvas.height = Math.ceil(canvas.clientHeight / cell));
    let seed = 71;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = "#050505";
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) if (rnd() > Math.pow((y + 1) / h, 0.6)) g.fillRect(x, y, 1, 1);
  }
  new ResizeObserver(build).observe(canvas);
}

export function initCover({ canvas, pauseBtn, onPauseChange, isReducedMotion }) {
  const g = canvas.getContext("2d", { alpha: false });
  const paper = "#fafafa";
  const black = "#050505";

  let w = 0;
  let h = 0;
  let sea = 0;
  let mx = 0;
  let H = 0;
  let W = 0;
  let seed = 71;
  let base = null;
  let visible = true;
  let paused = false;
  let time = 0;
  let prev = 0;
  let rafId = 0;
  let parts = [];
  let features = [];
  let glints = [];

  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  function dot(x, y, a = 1, b = 1, col = paper) {
    g.fillStyle = col;
    g.fillRect(Math.floor(x), Math.floor(y), a, b);
  }

  function poly(pts, color) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  // Refined chimpanzee silhouettes with clearer anatomy:
  // high shoulders, sloping back, long knuckle-walking forelimbs,
  // protruding brow & muzzle, rounded ear, seated knees-up posture.
  function ape(x, y, size, dir, pose) {
    const ink = "#030303";
    const stride = pose === 0 || pose === 3;
    const low = pose === 1 || pose === 4;

    g.save();
    g.translate(x, y);
    g.scale((dir * size) / 100, size / 100);

    const shapes = [];
    const accent = [];
    const add = (d, v = ink) => shapes.push([new Path2D(d), v]);
    const mark = (d, v) => accent.push([new Path2D(d), v]);

    if (stride) {
      // Far hind leg
      add(
        pose === 0
          ? "M-36 -52 Q-20 -55 -10 -39 L-3 -27 Q-4 -21 -14 -15 L-24 -6 -13 -4 -11 -1 -33 -1 Q-35 -7 -26 -20 L-21 -28 -40 -35Z"
          : "M-42 -48 Q-30 -56 -21 -40 L-23 -25 -45 -10 -39 -5 -52 -5 -54 -11 -41 -29Z",
        "#1f1f1f",
      );
      // Far long forelimb (knuckle-walking)
      add(
        pose === 0
          ? "M13 -68 Q29 -73 32 -51 L43 -30 Q51 -18 58 -9 L64 -6 63 -1 51 -1 33 -22 12 -43Z"
          : "M17 -62 L28 -42 18 -20 5 -7 10 -3 -4 -3 -6 -10 6 -27 7 -54Z",
        "#1c1c1c",
      );
      // Sloping torso with high muscular shoulders and tucked belly
      add(
        "M-50 -41 Q-54 -60 -34 -66 C-12 -72 -4 -89 20 -82 Q37 -78 33 -58 L26 -40 23 -43 Q12 -31 -8 -36 L-22 -40 -36 -31Z",
      );
      // Near hind leg (bent knee, flat heel)
      add(
        pose === 0
          ? "M-48 -55 Q-54 -46 -44 -34 L-44 -20 -58 -6 -55 0 -33 0 -32 -3 -43 -6 Q-34 -13 -30 -22 L-25 -36 Q-14 -45 -29 -58Z"
          : "M-44 -56 Q-53 -42 -38 -32 L-24 -24 -29 -8 -27 0 -6 0 -9 -4 -17 -6 Q-5 -25 -13 -32 L-25 -50Z",
      );
      // Near long forelimb ending on knuckles
      add(
        pose === 0
          ? "M6 -67 Q11 -85 25 -71 C33 -59 23 -46 25 -34 Q30 -23 28 -9 L34 -4 33 0 20 0 16 -6 10 -29 8 -27 10 -39Z"
          : "M10 -66 Q26 -84 32 -61 L43 -33 56 -8 62 -4 61 0 47 0 39 -11 27 -28 25 -26 22 -36 9 -47Z",
      );
      mark(
        "M-48 -52 Q-43 -64 -29 -63 L-40 -58Z M2 -70 Q12 -82 22 -73 Q12 -76 2 -70",
        "#6c6c6c",
      );
    } else if (low) {
      // Seated: hunched back, raised knee, light between shin and seat, arm resting over the knee.
      add("M-6 -74 Q-26 -69 -33 -45 Q-40 -18 -31 0 L-3 0 Q5 -14 5 -28 Q13 -44 15 -61 Q8 -77 -6 -74Z");
      add("M-22 -14 Q-6 -35 20 -43 Q33 -43 31 -30 L24 -7 37 -4 38 0 12 0 17 -26 Q7 -22 1 -10 L-5 0 -25 0Z", "#222222");
      add(
        pose === 1
          ? "M-3 -62 Q9 -70 16 -56 L25 -47 42 -36 47 -23 41 -21 36 -29 19 -37 3 -47Z"
          : "M-3 -62 Q9 -70 15 -55 L22 -44 34 -41 40 -31 36 -26 29 -32 15 -35 2 -47Z",
      );
      mark("M-31 -38 Q-25 -62 -10 -69 L-23 -50Z", "#5c5c5c");
    } else {
      // Alert upright-crouched chimpanzee gazing up at the monolith
      add(
        "M-24 -49 Q-16 -58 2 -45 L19 -25 14 -10 24 -4 23 -1 2 -1 1 -20 -25 -30Z",
        "#222222",
      );
      add(
        "M-14 -77 Q2 -84 15 -74 L31 -45 39 -11 44 -5 43 0 30 0 26 -7 14 -39 6 -43Z",
      );
      add(
        "M-29 -30 Q-38 -53 -21 -75 Q-9 -91 13 -82 Q27 -63 10 -42 L-2 -35 -7 -19 -15 -5 -2 -2 -4 0 -27 0 -29 -5 -22 -23Z",
      );
      add(
        "M-19 -69 Q-10 -81 -5 -66 L-8 -42 -2 -12 4 -5 3 0 -9 0 -14 -6 -23 -38 -25 -35Z",
      );
      mark(
        "M-29 -48 Q-26 -70 -13 -74 L-23 -59Z M-17 -62 Q-12 -73 -8 -65Z",
        "#646464",
      );
    }

    // Head with distinct chimpanzee brow ridge, forward muzzle, and rounded ear
    const m = new DOMMatrix()
      .translate(stride ? 36 : low ? 13 : 13, stride ? -76 : low ? -76 : -88)
      .rotate(pose === 3 ? 6 : pose === 4 ? -24 : pose === 2 ? -22 : -10);

    function head(d, v, body = false) {
      const p = new Path2D();
      p.addPath(new Path2D(d), m);
      (body ? shapes : accent).push([p, v]);
    }

    // Cranium, brow ridge, muzzle, jaw
    head(
      "M-15 6 Q-18 -9 -7 -15 Q3 -21 13 -11 L18 -8 15 -4 22 3 21 9 17 13 7 13 1 16 -11 13Z",
      ink,
      true,
    );
    // Facial plane highlight
    head("M5 -7 L15 -8 13 -4 20 3 19 9 9 10 6 4 9 0 5 -2Z", "#7c7c7c");
    // Prominent rounded chimpanzee ear
    head("M-8 -3 C-17 -11 -16 9 -7 6 L-10 0Z", "#828282");
    // Crown moonlight rim
    head("M-10 -12 Q0 -21 11 -10 L2 -14Z", "#b6b6b6");

    // Subtle ground contact shadow separating paws from bright shore
    g.fillStyle = ink;
    g.beginPath();
    g.ellipse(0, 1.5, stride ? 62 : 42, 3.2, 0, 0, Math.PI * 2);
    g.fill();

    // Eye and mouth are single pixels, set after the tones are fixed.
    if (size > 24)
      for (const [px, py] of [[12, -3], [16, 5], [19, 5]]) {
        const p = m.transformPoint({ x: px, y: py });
        features.push([x + (dir * size * p.x) / 100, y + (size * p.y) / 100]);
      }

    // Rim light separates every silhouette from ridge and shore. It stops at the ground.
    g.save();
    g.beginPath();
    g.rect(-90, -130, 180, 126);
    g.clip();
    g.lineJoin = "round";
    g.lineWidth = 3.1;
    g.strokeStyle = "#dedede";
    for (const [p] of shapes) g.stroke(p);
    g.restore();
    for (const [p, v] of [...shapes, ...accent]) {
      g.fillStyle = v;
      g.fill(p);
    }
    g.restore();
  }

  function block() {
    // Solid rectangular prism in perspective. Completely unmarked front face.
    const yaw = -0.72;
    const cs = Math.cos(yaw);
    const sn = Math.sin(yaw);
    const f = H * 3.55;
    const ey = H * 0.26;

    function pt(x, y, z) {
      const X = x * cs + z * sn;
      const Z = z * cs - x * sn;
      const k = f / (f - Z);
      return [mx + X * k, sea - ey + (ey - y) * k];
    }

    const a = W * 0.5;
    const b = W * 0.185;
    const side = sn > 0 ? -a : a;
    const face = (x, z, u, v) => [pt(x, H, z), pt(u, H, v), pt(u, 0, v), pt(x, 0, z)];
    const front = face(-a, b, a, b);
    const edge = face(side, b, side, -b);

    // Darker right-hand face with subtle ordered pixel grain
    poly(edge, "#171717");
    g.save();
    g.clip();
    for (let y = sea - H * 1.1; y < sea + H * 0.1; y++) {
      for (let x = mx - W; x < mx + W; x++) {
        if ((Math.floor(x) + Math.floor(y) * 3) % 5 === 0) {
          dot(x, y, 1, 1, "#525252");
        }
      }
    }
    g.restore();
    g.strokeStyle = "#858585";
    g.lineWidth = 0.85;
    g.stroke();

    // Solid black unmarked front face
    poly(front, "#010101");
    g.strokeStyle = "#737373";
    g.lineWidth = 0.65;
    g.stroke();
  }

  function build() {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return;

    const portrait = cw < 680 || cw / ch < 0.82;
    const scale = portrait
      ? Math.max(1.3, Math.min(2.1, cw / 230))
      : Math.max(1.35, Math.min(2.8, cw / 670, ch / 335));

    w = canvas.width = Math.max(160, Math.floor(cw / scale));
    h = canvas.height = Math.max(160, Math.floor(ch / scale));
    seed = 71;

    sea = Math.floor(h * (portrait ? 0.725 : 0.745));
    mx = Math.floor(w * 0.5);

    // Recompose monolith & moon on phones so the moon still frames behind it
    if (portrait) {
      H = Math.min(h * 0.39, w * 0.62);
      W = H * 0.31;
    } else {
      H = Math.min(h * 0.48, w * 0.7);
      W = H * 0.32;
    }

    parts = [];
    features = [];
    dot(0, 0, w, h, black);

    // Starfield (avoid header text zones)
    for (let i = 0; i < (w * h) / 345; i++) {
      const x = rnd() * w;
      const y = rnd() * sea;
      if (y < 46 && (x < w * 0.36 || x > w * 0.74)) continue;
      dot(x, y);
      if (i % 51 === 0) {
        dot(x - 1, y, 3);
        dot(x, y - 1, 1, 3);
      }
    }

    // Huge moon behind the monolith
    const r = portrait
      ? Math.min(w * 0.42, h * 0.27)
      : Math.min(w * 0.345, h * 0.336);
    const cx = mx + r * -0.16;
    const cy = sea - r * (portrait ? 0.86 : 0.76);
    for (let y = -Math.ceil(r); y <= r; y++) {
      for (let x = -Math.ceil(r); x <= r; x++) {
        if (x * x + y * y < r * r) {
          const tone =
            1.07 -
            0.42 * (y / r + 0.55) -
            0.07 * Math.sin(x * 0.1 + y * 0.25) * Math.cos(x * 0.08) +
            0.04 * Math.cos(y * 0.5);
          dot(x + cx, y + cy, 1, 1, rnd() < tone ? paper : black);
        }
      }
    }

    // Four dithered mountain ridges. Tall screens keep them low, so the moon stays round.
    const rise = Math.min(h, w * (portrait ? 0.95 : 0.6));
    for (let z = 0; z < 4; z++) {
      let noise = 0;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const D = Math.abs(u - 0.5) * 2;
        noise = noise * 0.86 + rnd() * 2.4 - 1.2;
        const ridge =
          sea -
          rise *
            (0.205 -
              0.065 * z +
              (0.15 + 0.052 * z) * D * D +
              0.047 * Math.sin(17 * u + 2 * z) +
              0.029 * Math.sin(34 * u + z) +
              0.014 * Math.sin(77 * u)) +
          noise;
        dot(x, ridge, 1, Math.ceil(sea - ridge) + 1, black);
        for (let y = ridge; y < sea; y++) {
          const face =
            0.48 +
            0.28 * Math.sin(x * 0.24 + y * 0.31 + z) +
            0.19 * Math.sin(x * 0.093 + y * 0.14);
          if (rnd() < (0.91 - z * 0.22) * face * Math.exp((-(y - ridge) / rise) * 10)) {
            dot(x, y);
          }
        }
      }
    }

    // Water dark plane
    dot(0, sea, w, h - sea, black);

    // Low bright shore band
    const bank = portrait ? w * 0.46 : Math.min(w * 0.457, H * 1.5);
    for (let x = 0; x < w; x++) {
      const q = Math.abs(x - mx) / bank;
      const top = sea - H * 0.048 + Math.sin(x * 0.132) * 1.4 + rnd() * 1.8;
      const end = sea + H * (0.072 + 0.011 * Math.cos(x * 0.08) - 0.11 * Math.pow(q, 5));
      for (let y = top; y < end; y++) {
        const p = (y - top) / Math.max(1, end - top);
        dot(x, y, 1, 1, rnd() < 0.94 * Math.pow(1 - p, 0.75) ? paper : black);
      }
    }

    // Subtle moonlight mist glow above shore
    for (let x = 0; x < w; x++) {
      const u = Math.abs(x - mx) / bank;
      for (let j = 0; j < H * 0.41; j++) {
        const light =
          Math.max(0, 1 - j / (H * 0.41)) * Math.min(1, Math.max(0, (1.1 - u) * 5));
        if (rnd() < light * 0.52) dot(x, sea - j);
      }
    }

    // Monolith
    block();

    // Chimpanzee group: well-spaced on desktop (6) and recomposed on portrait phones (4)
    // so every silhouette stands clear of the monolith, the shore, and its neighbours.
    const group = portrait
      ? [
          [-0.85, 0.024, 0.255, 0],
          [-0.42, 0.014, 0.25, 2],
          [0.44, 0.018, 0.23, 1],
          [0.86, 0.022, 0.25, 3],
        ]
      : [
          [-0.875, 0.03, 0.305, 0],
          [-0.575, 0.018, 0.215, 4],
          [-0.345, 0.012, 0.28, 2],
          [0.37, 0.019, 0.245, 1],
          [0.655, 0.022, 0.28, 3],
          [0.915, 0.018, 0.195, 4],
        ];

    for (const [gx, gy, k, p] of group) {
      const apeSize = Math.min(k * H, bank * (portrait ? 0.34 : p === 0 || p === 3 ? 0.205 : 0.215));
      ape(mx + gx * bank, sea + gy * H, apeSize, gx < 0 ? 1 : -1, p);
    }

    // Snap smoothed edges to a few tones, so the figures share the hard grain around them.
    const image = g.getImageData(0, 0, w, h);
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      const v = data[i];
      const tone = v < 18 ? 5 : v < 56 ? 32 : v < 100 ? 82 : v < 184 ? 132 : 250;
      data[i] = data[i + 1] = data[i + 2] = tone;
    }
    g.putImageData(image, 0, 0);
    for (const [x, y] of features) dot(x, y, 1, 1, "#030303");

    // Drifting white flecks
    for (let j = 0; j < 60; j++) {
      parts.push([rnd() * w, rnd() * h, rnd() * 5, rnd() * 3.2 + 0.9]);
    }

    // Moonlight on the water: fine rows by the shore, wider and sparser towards the reader.
    glints = [];
    const shadows = group.map(([gx, , k]) => [mx + gx * bank, k * H * 0.42]);
    for (let j = Math.ceil(H * 0.075); j < h - sea; j += 1 + Math.floor((j / (h - sea)) * 2.4)) {
      const f = j / (h - sea);
      for (let n = 0; n < w / 7; n++) {
        const u = rnd() * w;
        const spread = Math.abs(u - mx) / (w * (0.5 - 0.22 * f));
        const shaded = j < H * 0.2 && shadows.some(([sx, half]) => Math.abs(u - sx) < half * (1 - j / (H * 0.24)));
        glints.push({
          u, j, f,
          length: 1 + Math.floor(rnd() * (1.6 + f * 4)),
          phase: rnd() * Math.PI * 2,
          speed: 2 + Math.floor(rnd() * 4),
          limit: (shaded ? 0.8 : -0.05) + f * 0.75 + spread * spread * 0.7,
        });
      }
    }

    base = g.getImageData(0, 0, w, h);
    draw();
  }

  function draw() {
    if (!base) return;
    g.putImageData(base, 0, 0);

    // Every glint repeats within 24 seconds, so the loop closes without a visible seam.
    const turn = (time / 24) * Math.PI * 2;
    for (const { u, j, f, length, phase, speed, limit } of glints) {
      if (Math.sin(phase + turn * speed) < limit) continue;
      const x = u + Math.sin(turn * 3 + j * 0.35) * (1 + f * 5);
      if (Math.abs(x - mx) > W * 0.5 + Math.sin(turn * 4 + j * 0.8) * (1 + f * 3)) dot(x, sea + j, length);
    }

    // White flecks (never crossing monolith face)
    for (const [u, v, p, speed] of parts) {
      const x = u + Math.sin(time * 0.22 + p) * 2.5;
      const y = (v + h - ((time * speed) % h)) % h;
      if (Math.abs(x - mx) < W * 0.68 || y < h * 0.14 || y > h * 0.94) continue;
      if (Math.sin(p * 17 + time * 0.55) > 0.22) {
        dot(x, y, p > 4.55 ? 2 : 1);
      }
    }
  }

  function tick(now) {
    if (now - prev > 40) {
      time += Math.min(now - prev, 65) / 1000;
      prev = now;
      if (visible && base) draw();
    }
    rafId = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    const stopped = paused;
    pauseBtn.hidden = isReducedMotion(); // nothing moves, so there is nothing to pause
    pauseBtn.textContent = stopped ? "Play" : "Pause";
    pauseBtn.setAttribute("aria-pressed", String(stopped));
    if (base) draw();
    if (!stopped && !document.hidden && visible) {
      prev = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    sync();
    if (onPauseChange) onPauseChange(paused);
  });

  const ro = new ResizeObserver(build);
  ro.observe(canvas);
  window.addEventListener("resize", build);

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.01 },
  );
  io.observe(canvas);

  document.addEventListener("visibilitychange", sync);

  // Initial state respects reduced motion
  paused = isReducedMotion();
  build();
  sync();

  return {
    getPaused: () => paused,
    setReducedMotion(reduce) {
      paused = reduce;
      sync();
    },
    redraw: draw,
  };
}

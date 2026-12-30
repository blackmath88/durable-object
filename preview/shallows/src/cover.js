// Section 1: The Shallows. A black monolith before a huge moon, apes gathered on a lit shore.
// Everything is one bit: each object only says how bright it is, and the same grain decides
// which cells are lit. Compare the other covers in preview/cover-study.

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

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- Grain. One threshold for every object, so nothing in the picture has a different texture.
const BN = 64;
const blue = (() => { // void-and-cluster blue noise
  const n = BN * BN, e = new Float32Array(n), used = new Uint8Array(n), out = new Float32Array(n), k = [];
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) k.push([x, y, Math.exp(-(x * x + y * y) / 4.2)]);
  let s = 9; for (let i = 0; i < n; i++) e[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * 1e-3;
  for (let r = 0; r < n; r++) {
    let b = -1, m = 1e9;
    for (let i = 0; i < n; i++) if (!used[i] && e[i] < m) { m = e[i]; b = i; }
    used[b] = 1; out[b] = (r + 0.5) / n;
    const bx = b % BN, by = (b / BN) | 0;
    for (const [x, y, v] of k) e[((by + y + BN) % BN) * BN + ((bx + x + BN) % BN)] += v;
  }
  return out;
})();
const hash = (x, y) => { let n = (x | 0) * 374761393 + (y | 0) * 668265263; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;

export function initCover({ canvas, pauseBtn, onPauseChange, isReducedMotion }) {
  const g = canvas.getContext("2d", { alpha: false });
  let w = 0, h = 0, seed = 71, px = null, portrait = false;
  let base = null, wave = null, flecks = [], glints = [], solid = [];
  let visible = true, paused = false, time = 0, prev = 0, rafId = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // loose = the scattered grain of the landscape, otherwise the even grain of solid things
  const put = (x, y, tone, loose = 0) => {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const t = blue[(y % BN) * BN + (x % BN)];
    px[y * w + x] = tone > (loose ? mix(t, rnd(), loose) : t) ? 1 : 0;
  };
  const set = (x, y, v) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = v; };

  // ---- Apes. A skeleton of tapered limbs, melted together, furred at the edge and lit from behind.
  // Units: about 100 to a standing animal, feet at y = 0, facing right. [x, y, r, x, y, r]
  const chain = (...p) => p.slice(1).map((q, i) => [...p[i], ...q]);
  function head(x, y, tilt, s = 1) {
    const c = Math.cos(tilt), n = Math.sin(tilt), at = (a, b, r) => [x + (a * c - b * n) * s, y + (a * n + b * c) * s, r * s];
    return { k: 3, fur: 0.35, parts: [
      [...at(-3, -1, 10.2), ...at(2, -2, 9.4)],     // low, long skull
      [...at(5.5, -5.2, 4), ...at(8.4, -4.2, 3.3)], // brow
      [...at(7, -1.5, 4.6), ...at(11.4, 3.4, 4.4)], // bridge of the nose
      [...at(4, 3, 7.6), ...at(11, 5.6, 5.4)],     // muzzle
      [...at(1, 7, 6), ...at(9, 9, 4.6)],       // jaw
    ] };
  }
  const POSE = {
    walk: [
      { far: 1, k: 4, parts: chain([-32, -42, 12], [-41, -22, 8], [-56, -8, 4.6], [-46, -3, 3.2]) },
      { far: 1, k: 4, parts: chain([22, -58, 9], [38, -34, 6.6], [47, -9, 4.4], [51, -4, 4.4]) },
      { k: 9, parts: [...chain([-35, -43, 13.5], [-12, -51, 16], [15, -62, 17]), ...chain([15, -64, 14], [33, -74, 9])] },
      head(41, -78, 0.12),
      { k: 5, parts: chain([-34, -40, 13.5], [-20, -23, 8.6], [-32, -7, 5], [-20, -3, 3.4]) },
      { k: 5, parts: chain([14, -62, 12], [20, -34, 7.6], [19, -9, 5], [24, -4, 4.8]) },
    ],
    sit: [
      { far: 1, k: 4, parts: chain([-6, -13, 11], [25, -31, 7.6], [31, -7, 4.6], [41, -3, 3.2]) },
      { k: 9, parts: [...chain([-17, -15, 15], [-14, -36, 17], [-3, -54, 14.5]), ...chain([-1, -56, 12], [7, -66, 9])] },
      head(12, -72, 0.16),
      { k: 5, parts: chain([-13, -13, 13], [16, -33, 8.8], [19, -7, 5], [31, -3, 3.5]) },
      { k: 4.5, parts: chain([-4, -53, 10.5], [8, -34, 6.8], [31, -36, 4.6], [38, -29, 3.4]) },
    ],
    gaze: [ // squatting on its knuckles, face lifted
      { far: 1, k: 4, parts: chain([2, -52, 9], [24, -30, 6.4], [30, -8, 4.4], [35, -4, 4]) },
      { k: 9, parts: [...chain([-21, -18, 15], [-17, -40, 17], [-4, -60, 15.5]), ...chain([-3, -62, 12], [4, -74, 9])] },
      head(8, -82, -0.5),
      { k: 5, parts: chain([-19, -17, 13.5], [8, -30, 8.8], [3, -7, 5], [15, -3, 3.5]) },
      { k: 5, parts: chain([-6, -58, 11.5], [6, -32, 7.2], [19, -9, 4.8], [25, -4, 4.6]) },
    ],
    reach: [ // half upright, one hand out to the stone
      { far: 1, k: 4, parts: chain([-10, -40, 11], [5, -24, 7.6], [-5, -7, 4.6], [6, -3, 3.3]) },
      { far: 1, k: 4, parts: chain([10, -70, 9], [22, -48, 6], [35, -31, 4], [41, -28, 3]) },
      { k: 9, parts: [...chain([-15, -42, 13.5], [-8, -58, 15.5], [5, -75, 15]), ...chain([6, -77, 11], [16, -86, 8.6])] },
      head(22, -93, -0.34),
      { k: 5, parts: chain([-15, -40, 13], [-5, -23, 8.6], [-24, -7, 5], [-12, -3, 3.5]) },
      { k: 4, parts: [...chain([5, -76, 11], [29, -78, 6.8], [54, -95, 4.2], [61, -100, 3.2]), ...chain([59, -99, 2], [68, -103, 1.3]), ...chain([59, -98, 2], [68, -98, 1.3])] },
    ],
  };

  function field(parts, k, x, y) {
    let d = 1e3;
    for (const [ax, ay, ar, bx, by, br] of parts) {
      const ux = bx - ax, uy = by - ay, t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1));
      const e = Math.hypot(x - ax - ux * t, y - ay - uy * t) - mix(ar, br, t), m = clamp(0.5 + (0.5 * (d - e)) / k);
      d = mix(d, e, m) - k * m * (1 - m);
    }
    return d;
  }
  // Light caught in the air behind an animal. Drawn before the slab, so it never spills onto the stone.
  function aura(x, y, size, dir, pose, strength) {
    const u = 100 / size, R = Math.ceil(size * 0.95), T = Math.ceil(size * 1.3);
    for (let j = -T; j <= 0; j++) for (let i = -R; i <= R; i++) {
      let d = 1e3;
      for (const l of POSE[pose]) d = Math.min(d, field(l.parts, l.k, i * dir * u, j * u));
      if (d < 26 && rnd() < strength * Math.pow(1 - Math.max(0, d) / 26, 1.5)) set(x + i, y + j, 1);
    }
  }
  function ape(x, y, size, dir, pose, light, rim = 1, id = 0) {
    const u = 100 / size, R = Math.ceil(size * 0.95), T = Math.ceil(size * 1.3);
    for (const layer of POSE[pose]) {
      const root = layer.k > 8 || layer.fur ? null : layer.parts[0];
      const amp = 1.5 * (layer.fur ?? 1);
      const f = (X, Y) => field(layer.parts, layer.k, X, Y) + (noise(X * 0.42 + id * 31, Y * 0.3) - 0.5) * amp * 2 + (noise(X * 1.1, Y * 0.8 + id * 17) - 0.5) * amp;
      for (let j = -T; j <= 1; j++) for (let i = -R; i <= R; i++) {
        const X = i * dir * u, Y = j * u, d = f(X, Y);
        if (d > 0) continue;
        if (-d / u > 2.6 + size * 0.055) { set(x + i, y + j, 0); continue; }
        const nx = (field(layer.parts, layer.k, X + 1, Y) - field(layer.parts, layer.k, X - 1, Y)) * dir, ny = field(layer.parts, layer.k, X, Y + 1) - field(layer.parts, layer.k, X, Y - 1);
        const len = Math.hypot(nx, ny) || 1, lx = light[0] - x - i, ly = light[1] - y - j, ll = Math.hypot(lx, ly) || 1;
        let facing = clamp((nx * lx + ny * ly) / len / ll);
        if (layer.fur) facing *= smooth(0.25, -0.35, ny / len); // brow and muzzle catch light from above only
        // The outermost cell stays black, so the outline holds in front of bright mist.
        const deep = -d / u; // in cells
        const band = smooth(0.7, 1.7, deep) * (1 - smooth(1.6, 2.6 + size * 0.055, deep));
        const hair = 0.7 + 0.5 * noise((X + Y * 0.45) * 0.85, (Y - X * 0.3) * 0.2);
        put(x + i, y + j, rim * (layer.far ? 0.25 : 1.05) * (root ? smooth(root[2] * 0.5, root[2] * 1.7, Math.hypot(X - root[0], Y - root[1])) : 1) * band * Math.pow(facing, 1.35) * hair * smooth(0, -14, Y));
      }
    }
  }

  const stars = (bottom, density = 345) => {
    for (let i = 0; i < (w * h) / density; i++) {
      const x = rnd() * w, y = rnd() * bottom;
      if (y < h * 0.09) { if (x < w * 0.36 || x > w * 0.7) continue; }
      set(x, y, 1);
      if (i % 47 === 0) { set(x - 1, y, 1); set(x + 1, y, 1); set(x, y - 1, 1); set(x, y + 1, 1); }
    }
  };
  function moon(cx, cy, r, fade = 0.42) {
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      if (x * x + y * y > r * r) continue;
      const sea = smooth(0.5, 0.68, fbm(x / r * 2.1 + 7, y / r * 2.1 + 3)) * 0.2;
      put(cx + x, cy + y, 1.12 - fade * (y / r + 0.5) - sea, 0.25);
    }
  }
  function ridges(sea, rise, deep = 1) {
    for (let z = 0; z < 4; z++) {
      let n = 0;
      for (let x = 0; x < w; x++) {
        const u = x / w, D = Math.abs(u - 0.5) * 2;
        n = n * 0.86 + rnd() * 2.4 - 1.2;
        const top = sea - rise * (0.205 - 0.065 * z + (0.15 + 0.052 * z) * D * D + 0.047 * Math.sin(17 * u + 2 * z) + 0.029 * Math.sin(34 * u + z) + 0.014 * Math.sin(77 * u)) * deep + n;
        for (let y = Math.floor(top); y < sea; y++) {
          const f = 0.48 + 0.28 * Math.sin(x * 0.2 + y * 0.27 + z) + 0.19 * Math.sin(x * 0.08 + y * 0.12);
          put(x, y, (0.91 - z * 0.22) * f * Math.exp((-(y - top) / rise) * 10), 0.85);
        }
      }
    }
  }
  // The slab in two-point perspective, seen from an ape's eye height. The corner between the
  // faces is nearest, so every level edge falls away from it: down at the top, up at the foot.
  function monolith(corner, base, H, W, side) {
    const eye = H * 0.17, y1 = Math.round(base);
    const far = [0.945, 0.95]; // how much smaller the slab stands at the far end of front and side
    for (let i = -W; i < side; i++) {
      const front = i < 0, t = front ? -i / W : (i + 1) / side;
      const k = 1 / (1 + t * (1 / far[front ? 0 : 1] - 1)); // true perspective, not a straight blend
      const top = y1 - eye - (H - eye) * k, foot = y1 - eye + eye * k;
      for (let y = Math.floor(top); y < foot; y++) {
        const q = clamp((foot - y) / (foot - top)); // 0 at the foot, 1 at the top
        let tone;
        if (front) {
          // Black glass. The lit shore shows at the foot, strongest near the corner.
          tone = 0.2 * Math.pow(clamp(1 - q / 0.2), 2.2) * (1 - 0.55 * t);
          if (i === -1) tone = 0;
        } else if (i === 0) tone = 1; // the polished corner catches the moon
        else {
          // Light falls off around the corner and towards the ground, then the shore lifts it again.
          tone = mix(0.6, 0.13, Math.pow(t, 0.75)) * mix(0.5, 1, smooth(0, 0.85, q)) + 0.24 * Math.pow(1 - q, 7);
        }
        put(corner + i, y, y < top ? 0 : tone);
      }
    }
  }

  // The water lies quieter behind the title.
  let words = null;
  const calm = (x, y) => x > words[0] && x < words[1] && y > words[2] && y < words[3];
  function water(sea, from, mirror, shadows, reach = 1) {
    glints = [];
    for (let j = Math.ceil(from); j < h - sea; j += 1 + Math.floor((j / (h - sea)) * 2.4)) {
      const f = j / (h - sea);
      for (let n = 0; n < w / 6; n++) {
        const u = rnd() * w, spread = Math.abs(u - mirror.x) / (w * (0.5 - 0.22 * f) * reach);
        const dark = shadows.some(([s, half, len]) => j < len && Math.abs(u - s) < half * (1 - (j / len) * 0.6));
        glints.push([u, sea + j, f, 1 + Math.floor(rnd() * (1.6 + f * 4)), rnd() * 6.283, 2 + Math.floor(rnd() * 4), (dark ? 0.86 : calm(u, sea + j) ? 0.62 : -0.1) + f * 0.75 + spread * spread * 0.7]);
      }
    }
    wave = mirror;
  }

  function shallows() {
    const sea = Math.floor(h * (portrait ? 0.7 : 0.66)), mx = Math.round(w / 2);
    const H = Math.round(portrait ? Math.min(h * 0.36, w * 0.68) : Math.min(h * 0.47, w * 0.7)), W = Math.round(H * 0.34), side = Math.max(6, Math.round(W * 0.26)), corner = mx + Math.round((W - side) / 2);
    const r = portrait ? Math.min(w * 0.43, h * 0.27) : Math.min(w * 0.34, h * 0.325), cx = mx - r * 0.2, cy = sea - r * (portrait ? 0.9 : 0.78);
    stars(sea); moon(cx, cy, r); ridges(sea, Math.min(h, w * (portrait ? 0.95 : 0.6)));
    for (let y = sea; y < h; y++) for (let x = 0; x < w; x++) set(x, y, 0);
    const bank = portrait ? w * 0.47 : Math.min(w * 0.45, H * 1.6);
    for (let x = 0; x < w; x++) { // mist, then the lit bank
      const u = Math.abs(x - mx) / bank, edge = clamp((1.12 - u) * 4), m = H * 0.46;
      for (let j = 0; j < m; j++) if (rnd() < Math.pow(1 - j / m, 0.8) * edge * 0.74) set(x, sea - j, 1);
      const top = sea - H * 0.045 + Math.sin(x * 0.09) * 1.4 + rnd() * 1.8, end = sea + H * (0.105 + 0.011 * Math.cos(x * 0.06) - 0.1 * Math.pow(u * 0.9, 9));
      for (let y = Math.floor(sea); y < sea + H * 0.13; y++) set(x, y, 0);
      for (let y = top; y < end; y++) put(x, y, 0.98 * Math.pow(1 - (y - top) / Math.max(1, end - top), 0.5), 0.7);
    }
    const foot = sea + H * 0.022;
    const light = [cx, cy - r * 0.35];
    const group = portrait
      ? [[-0.94, 0.02, 0.2, "sit"], [-0.61, 0.03, 0.33, "gaze"], [0.585, 0.03, 0.33, "reach"], [0.96, 0.035, 0.21, "sit"]]
      : [[-0.95, 0.034, 0.31, "walk"], [-0.63, 0.022, 0.24, "sit"], [-0.51, 0.04, 0.17, "sit"], [-0.28, 0.03, 0.29, "gaze"], [0.302, 0.028, 0.31, "reach"], [0.62, 0.036, 0.25, "sit"], [0.96, 0.028, 0.29, "walk"]];
    const shadows = [];
    const shape = ([a, b, k, p]) => {
      const s = k * H * (portrait ? 1 : 1.16);
      // whoever reaches out touches the stone, at every width
      const x = p === "reach" ? corner + side + s * 0.68 : mx + a * bank;
      return [Math.round(x), Math.round(sea + b * H), s, a < 0 ? 1 : -1, p];
    };
    group.forEach((o) => aura(...shape(o), 0.8));
    // The moon stands behind it, so its shadow comes towards us across the shore.
    for (let j = -Math.ceil(H * 0.02); j < H * 0.12; j++) for (let i = -W - j * 0.5; i < side + j * 0.35; i++)
      if (rnd() < 0.96 - 0.75 * clamp(j / (H * 0.12))) set(corner + i, foot - H * 0.004 + j, 0);
    monolith(corner, foot, H, W, side);
    group.forEach((o, i) => {
      const [x, y, s, dir, p] = shape(o);
      for (let q = -s * 0.42; q < s * 0.42; q++) for (let j = 0; j < 2 + s * 0.03; j++) if (rnd() < 0.8 - Math.abs(q / s) * 1.4) set(x + q, y + j, 0);
      ape(x, y, s, dir, p, light, 1, i);
      shadows.push([x, s * 0.4, H * 0.2]);
    });
    water(sea, H * 0.11, { x: mx, half: (W + side) * 0.5 }, shadows);
    solid = [[corner - W * 1.12, corner + side * 1.5]];
  }

  function build() {
    const cw = canvas.parentElement.clientWidth, ch = canvas.parentElement.clientHeight;
    if (!cw || !ch) return;
    portrait = cw < 680 || cw / ch < 0.82;
    const want = portrait ? 1.5 : clamp(Math.min(cw / 940, ch / 560), 1.25, 3), dpr = devicePixelRatio || 1;
    const cell = Math.max(1, Math.round(want * dpr)) / dpr; // whole device pixels, so every grain is square
    w = canvas.width = Math.ceil(cw / cell);
    h = canvas.height = Math.ceil(ch / cell);
    canvas.style.width = w * cell + "px";
    canvas.style.height = h * cell + "px";
    const at = canvas.getBoundingClientRect(), title = canvas.closest("section").querySelector("h1").getBoundingClientRect();
    words = [title.left - at.left, title.right - at.left, title.top - at.top, title.bottom - at.top].map((v, i) => v / cell + (i % 2 ? 8 : -8));
    px = new Uint8Array(w * h);
    seed = 71;
    shallows();
    flecks = Array.from({ length: 60 }, () => [rnd() * w, rnd() * h, rnd() * 5, rnd() * 3.2 + 0.9]);
    base = g.createImageData(w, h);
    const d = new Uint32Array(base.data.buffer);
    for (let i = 0; i < d.length; i++) d[i] = px[i] ? 0xfffafafa : 0xff050505;
    draw();
  }

  function draw() {
    if (!base) return;
    g.putImageData(base, 0, 0); g.fillStyle = "#fafafa";
    const turn = (time / 24) * 6.28319;
    for (const [u, y, f, len, phase, speed, limit] of glints) {
      if (Math.sin(phase + turn * speed) < limit) continue;
      const x = u + Math.sin(turn * 3 + y * 0.35) * (1 + f * 5);
      if (Math.abs(x - wave.x) > wave.half + Math.sin(turn * 4 + y * 0.8) * (1 + f * 3)) g.fillRect(x | 0, y | 0, len, 1);
    }
    for (const [u, v, p, s] of flecks) {
      const x = u + Math.sin(time * 0.22 + p) * 2.5, y = (v + h - ((time * s) % h)) % h;
      if (solid.some(([a, b]) => x > a && x < b) || y < h * 0.14 || y > h * 0.94) continue;
      if (Math.sin(p * 17 + time * 0.55) > 0.22) g.fillRect(x | 0, y | 0, p > 4.55 ? 2 : 1, 1);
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

  new ResizeObserver(build).observe(canvas.parentElement);
  let density = devicePixelRatio;
  window.addEventListener("resize", () => {
    if (density === devicePixelRatio) return; // zoomed, or moved to another screen
    density = devicePixelRatio;
    build();
  });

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

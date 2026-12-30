// One white fleck drifts down, settles on the lower edge of the cover and, as the reader
// scrolls, becomes the first sender in section 2. Its position is a function of scrollY,
// so reversing or interrupting the scroll needs no extra state.

const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => n * n * (3 - 2 * n);
const mix = (a, b, n) => a + (b - a) * n;

export function initFleckTransition({ bridgeEl, coverEl, explainEl, opening, isReducedMotion, isPaused, onLanded }) {
  const heading = explainEl.querySelector("h2");
  const line = explainEl.querySelector(".breath p");
  const figure = explainEl.querySelector(".breath-fig");
  const DRIFT = 5200;
  let drifted = 0;
  let last = 0;
  let frame = 0;
  let replayed = false;

  function place(x, y, size, round, white, opacity = 1) {
    bridgeEl.style.opacity = opacity;
    bridgeEl.style.width = bridgeEl.style.height = `${size.toFixed(2)}px`;
    bridgeEl.style.borderRadius = `${Math.round(round * 50)}%`;
    bridgeEl.style.transform = `translate3d(${(x - size / 2).toFixed(2)}px, ${(y - size / 2).toFixed(2)}px, 0)`;
    bridgeEl.style.background = `color-mix(in srgb, #fafafa ${Math.round(white * 100)}%, var(--mid))`;
  }

  function update() {
    const sender = opening.getFirstSenderScreenPos();
    const cover = coverEl.getBoundingClientRect();
    const vh = window.innerHeight;
    // Land when section 2 has arrived and the sender is well inside the screen.
    const travel = Math.max(explainEl.offsetTop - Math.min(vh * 0.16, 110), sender.y + window.scrollY - vh * 0.65);
    const t = clamp(window.scrollY / travel);

    if (t === 0 || t === 1) replayed = false;
    if (t === 1 || isReducedMotion() || replayed) {
      bridgeEl.style.opacity = 0;
      opening.setFirstSenderAlpha(1);
      if (t === 1) onLanded();
      return;
    }
    opening.setFirstSenderAlpha(0);

    const size = 6;
    const from = { x: Math.round(cover.width * 0.66), y: cover.bottom - size / 2 };
    // Height arrives first, so the last stretch runs level and clears the sender's label.
    let y = mix(from.y, sender.y, smooth(clamp(t / 0.85)));
    let x = mix(from.x, sender.x, smooth(clamp((t - 0.4) / 0.6)));

    // When the first line stands above its drawing: cross to the page margin above the heading,
    // go down beside the text, then turn in towards the sender.
    const copyBox = heading.getBoundingClientRect();
    if (figure.getBoundingClientRect().top >= line.getBoundingClientRect().bottom) {
      const margin = copyBox.left / 2;
      const out = smooth(clamp(t / 0.42));
      const down = smooth(clamp((t - 0.42) / 0.4));
      const back = smooth(clamp((t - 0.82) / 0.18));
      y = mix(mix(from.y, copyBox.top - 14, out), sender.y, down);
      x = mix(mix(from.x, margin, out), sender.x, back);
    }
    y = Math.min(y, vh - size / 2);

    // The first drift from the water to the edge, in whole pixels like the other flecks.
    const falling = (1 - drifted / DRIFT) * clamp(1 - t * 8);
    y -= Math.round((falling * vh * 0.24) / 3) * 3;
    x += Math.round((Math.sin(falling * 7) * falling * 14) / 3) * 3;

    // Keep it white on the dark cover, then take the sender's colour, size and shape.
    const landed = clamp((t - 0.8) / 0.2);
    const white = 1 - clamp((y - cover.bottom) / 60);
    place(x, y, mix(size, sender.r * 2, smooth(landed)), smooth(landed), white, clamp(drifted / 500));
  }

  function drift(now) {
    frame = 0;
    drifted = Math.min(DRIFT, drifted + Math.min(50, now - last));
    last = now;
    update();
    run();
  }
  function run() {
    if (frame || drifted >= DRIFT || isPaused() || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(drift);
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  document.addEventListener("visibilitychange", run);
  update();
  run();

  return {
    skipDrift() {
      replayed = true;
      update();
    },
    update() {
      update();
      run();
    },
  };
}

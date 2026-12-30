# One stage, three breaths

## Still-first decision

Three picture-only studies are in `stills/still-studies.svg`. **A, Return track**, wins. Parallel asks approach the recipients; replies come back to the reader’s side. Only one person is drawn. The earlier paths are records of encounters, not links between the three recipients. The blue counters inside the database and the named circle sit in the same position relative to their boundary; the empty Worker has the same outline as the database and the same reply path as the circle.

**B, Fixed witness**, keeps the one person obvious but a fork can look like infrastructure. **C, The receipt**, makes still evidence conspicuous but replies travel away from the person, and three side-by-side columns leave too little useful width on a phone.

The six pinned prototypes established a useful sleep gesture but did not make each side of the comparison carry equal evidence. This edition treats the database as having a value already: asking it directly for this counter behavior is not a storage write or an assertion that real databases cannot execute queries.

## What changed after rendering

- **Still**: The continuous reply line originally ran through the two receipts, making it plausible to follow the arrow into a backward reading of the numbers. The left-facing arrow is now separate from the chronological receipt pair. The blue tab inside the database and the circle is a different shape from the reply badges, so it reads as stored rather than still in transit.
- **Motion**: The first timed run exposed gaps between the packets and the recipient shapes. Packets now reach the actual edge and replies start there. There is no bounce, idle pulse, pan, or trail animation. The reusable packet, the walk between encounters, the circle’s arrival, and its fill draining at sleep have separate time windows.
- **Weakest handoff**: On mobile, switching the emphasis as the person started walking asked the eye to watch the dot and read the next line at once. The next line now strengthens only when the dot arrives. The small gap before the circle expands lets the last walk end before the only large gesture starts.
- **Residual ambiguity**: A stranger could see the Worker as a temporarily empty container, or read the database’s silence as an unsupported operation rather than passivity. The latter is true of the specific visual example; the empty Worker plus two successful replies is intentional. The picture conveys the distinction, not a proof of what either service can do in general. No first-time reader or screen-reader user took part.

## Integrating

Extract `opening.tgz` and start at `review.html` for the picture-only images, ten themed renders, playback samples and the opening itself. Use a static HTTP server for playback because browsers generally block ES-module imports from `file:`; the fallback markup and stills work without a running module.

For Shallows, copy the section, the CSS, and `opening.js`. Mount the `[data-opening]` element, not the outer section. Keep the existing cover in charge of the landing: call `firstPoint()` for the destination and call `play()` once after it lands. The point is in CSS pixels relative to the host’s bounding-box origin; add the host’s `getBoundingClientRect()` left and top for viewport coordinates. Its `r` is the scaled dot radius. It always identifies the first position, even after the dot has moved. The standalone preview uses intersection rather than simulating the cover.

```js
import { mount } from './opening.js';
const player = mount(document.querySelector('[data-opening]'), {
  onStatus: text => { liveRegion.textContent = text; },
});
// Landing callback: player.play()
// Global pause/resume: player.pause(), player.resume()
// Skip the entrance: player.showFinal()
// Before removing the section: player.destroy()
```

By default the player follows the system motion preference, including changes while playing. An explicit `reducedMotion` boolean overrides it. Each played encounter emits its outcome once, from the same clock that controls the drawings. Reduced motion and explicit skips use one complete summary, not three synchronous live-region writes. `destroy()` cancels playback, removes listeners, and restores the still. There are no runtime dependencies.

## Verification

Run `npm test` with the declared Playwright dependency and its Chromium build installed. Set `CAPTURE=1` to replace the screenshot matrix and timed PNG samples. The test only serves loopback files and fails if the page makes an off-origin request.

Checked the five requested widths in both themes, the 1440 × 900 and 390 × 844 fit, JS-disabled markup, reduced motion and preference changes, automatic playback, a 3× device scale, five rapid replays, paused time, resize, teardown, and status count. The animation clock is 8,180 ms. The real-time browser check allows up to 9,000 ms and reports the measured time; the browser’s timed screenshots are evidence of the rendered order, not audience testing.

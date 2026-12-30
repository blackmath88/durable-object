# Three Openings — Notes

## Sketched and discarded ideas (7 sketched, 4 discarded)
1. **Literal `+` merge (Worker + database -> circle)**: Discarded. Suggests putting any two boxes side by side makes a Durable Object, breaking the first truth, and never shows work or memory happening.
2. **Three-row comic strip**: Discarded. Feels like a slide-deck infographic and cramps at 328x360.
3. **Forgetful Worker (red X / dropped bar)**: Discarded. Misuses red failure language and falsely implies a Worker cannot hold memory even for a moment.
4. **Echoing orbit (concentric rings)**: Discarded. Too opaque when the text is covered; doing, remembering, and private storage cannot be told apart.

## Three kept directions
1. **Inside the Shell (`private-wall.js`) — Rank 1**: The viewer sees a Worker run without keeping state, a database hold blue bars passively, and an outside direct peek at `tab/12`'s inner storage refused (`x`) at the wall while calls by name run work and update its private bars from `1` to `2` — concluding that execution and private storage live behind one named boundary.
2. **Same Name, Same One (`two-names.js`) — Rank 2**: The viewer sees a Worker act without keeping state and a database hold bars passively, then watches calls to `room/a` and `room/b` reach separate circles where `room/a` counts `1 -> 2` while `room/b` stays at `1` — concluding that each name reaches one specific Durable Object running work on its own memory.
3. **Wake, Work, Sleep (`same-name.js`) — Rank 3 (reworked from weakest)**: The viewer sees a Worker act without keeping state and a database sit passively, then watches `room/7` wake, run `+1`, keep `1` inside while asleep, wake again to save `2`, and return to sleep holding `2` — concluding that a Durable Object runs work and keeps its own memory across visits.

## Rework of weakest direction
In Pass 1, `same-name.js` ended awake with the same sidebar layout as `private-wall.js`, collapsing into a generic counter still. We removed the sidebar divider across all three, replaced `Worker`'s ambiguous corner tick with a blue top-edge work stroke, labeled replies `-> 1` / `-> 2` so they cannot be read as person IDs, fixed 360 px pill-on-wire overlap in `two-names.js`, faded out the temporary `Worker` wire before the final still, and made `same-name.js` settle into its asleep outline still holding `2` and two blue bars.

## What a stranger could still misread
- **Blue top bar on `Worker`**: Without watching the animation, a first-time viewer may need a second to equate the straight blue bar over `Worker` with the curved blue arc around the Durable Object as "doing work".
- **Asleep outline in `same-name.js`**: A stranger unfamiliar with the outline = asleep convention might wonder why `room/7` is hollow while `tab/12` and `room/a` are solid.
- **No external DB wire**: Because `Worker` and `database` sit detached, a viewer looking only at the still might ask whether a Worker can talk to a database at all; the animation and copy keep that boundary honest.

## What was really tested
- Automated Chromium Playwright run (`tests/openings.spec.mjs`) against a plain static HTTP server: exact heading and three lines, zero console/page errors, zero external requests, `firstPoint()` inside stage at 1440 px and 360 px, `pause()`/`resume()`, mid-run `play()` replay with single canvas, `reducedMotion: true` immediate final still, resize 1440 -> 360, `destroy()` cleanup, and full real-time playback finishing within 8 s (`6.8–7.2 s`) with >= 5 `onStatus` updates for all three directions.
- Visual inspection of the rendered final stills across 1440 px and 360 px, light and dark themes.

# Own Database Figure — Notes

## Composition choice
Three still compositions were rendered directly from `memory.replay.json` (`stills/comp-a.png`, `comp-b.png`, `comp-c.png`):
- **A (Split horizon):** In-memory band above an on-disk band. Rejected because the `Worker → /bob` wire passes behind `/alice` and name plates cross the vertical disk wires.
- **C (Centered worker):** Quiet and symmetric like `#mission`, but name plates cross vertical disk wires and the memory/disk boundary is implicit.
- **B (Two horizontal lanes — chosen):** `Worker` on the left branches cleanly to `/alice` and `/bob` with zero wire crossings. A vertical dashed hairline separates `IN MEMORY (TEMPORARY)` from `ON DISK (OWN SQLITE)`, pairing each object directly with its own `.sqlite` file card and scaling cleanly from 760 px down to 320 px.

## What a newcomer would misread, and fixes
1. **Post-idle caption bug:** First build cleared `instance` on idle and mislabeled `/alice` waking as `#a591` as a "First request". Fixed by tracking `seen` and `lostBy` (`idle` vs `kill`) separately so the caption explicitly contrasts calm idle eviction (`12 s`, no crash) against `SIGKILL` — both yielding the exact same reset (`this.field = 1`, `saved` continues).
2. **Code readability & whitespace:** Joining code lines with newlines inside `<pre>` doubled row height and `white-space: pre` clipped `++this.field` and `.increment()`. Fixed by removing inter-span newlines and wrapping cleanly at dot boundaries (`<wbr>` after `.`).
3. **No-JS & narrow circles:** Hid JS-only playback controls via `<noscript>` and tightened asleep circle copy (`asleep / field gone / no crash`) so text never crowds the `r=44` rim at 320 px.

## Timing
Playback uses calm per-beat dwells derived from cognitive weight: 2.2 s on `/alice` warm calls, 2.6 s when `/bob` creates a second file, 4.4 s on `12 s quiet` so the optional non-blocking guess can be clicked without pausing anyone who skips it, 3.4 s on the `#a591` wake, and 2.4–3.0 s through `SIGKILL` and `#73ed`. Jumping (`render(i)`) is pure and matches playing byte-for-byte.

## Weakest part improved
The plain range slider hid where the quiet eviction and `SIGKILL` occurred, and long dot-chains split mid-word (`increm` / `ent`). Adding trace-derived milestone ticks (`1 /alice (1/1)` … `4 12s quiet` … `6 SIGKILL` … `9 SIGTERM`) and dot-boundary wrapping resolved both.

## Verification (actual run output)
- `node tests/test.mjs`: 6/6 passed (`file://` load, 0 console errors, 0 external requests, 0 overflow at 320/400/760 px light & dark, jump-vs-play DOM/SVG equality, all 3 SQLite file lids, skip/use guess, keyboard, reduced motion, no-JS still).
- `node tests/prove-trace.mjs`: passed — mutating every count, instance, idle duration, filename hash, key, hex byte, value, version, and date updates every rendered element (JS and no-JS); negative self-check fails on mismatch.

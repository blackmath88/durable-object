# Notes — A machine disappears, the count doesn’t

## Compositions tried and chosen

- **Composition A (Three-column flow: Caller → stacked processes → Store)** — rejected. Stacking three processes vertically cramped the `alice` circle against process labels and compressed horizontally at 320 px.
- **Composition C (Radial hub: Shared store in center)** — rejected. Placing the store at the center made it read like a message broker between caller and processes and broke left-to-right / top-to-bottom reading order.
- **Composition B (Vertical strata: Caller / Three processes / Shared store)** — chosen. Three side-by-side process boxes with **no horizontal wires between them** rule out voting/gossip; keeping idle boxes empty (never drawing dormant circles inside them) rules out `alice` being copied to three machines; placing the shared store directly underneath gives saved commits visual permanence while the killed process above disappears.

## What is compressed (and labelled on stage)

- **Crash (`crash.replay.json`, 419 moments, 20.06 s real → ~25.0 s playback):**
  - Initial 3 increments (`1..15 ms` real) are **slowed** to `6.0 s` so each write and its `save → check → answer` sequence are legible.
  - `SIGKILL` gets a `1.05 s` beat, then the `19.8 s` lease silence (129 unanswered reads) is **compressed 2.6×** to `7.55 s` (`8.6 s` total silence) while the real clock and lease bar count down honestly.
  - Recovery (`19,991..20,059 ms`, `68 ms` real) is **slowed** to `9.2 s`, holding `1.4 s` on the first recovered answer (`3`) before continuing to `4` and `5`.
- **Handover (`handover.replay.json`, 43 moments, 5.03 s real → ~17.8 s playback):**
  - Same `6.0 s` setup, `1.4 s` brief silence (`325 ms` real — 2 unanswered reads after `b` releases the leader record on `SIGTERM`), `9.2 s` recovery, and `b`'s clean exit (`code 0` at `5,027 ms`) compressed onto the end.
- The scrubber maps to playback time rather than raw moment index so setup, silence, and recovery remain evenly draggable instead of cramming setup and recovery into the outer 4%.

## What a workerd engineer could still object to

- **Single-host test setup:** Both traces come from three workerd processes and a local test S3-like store (`bucket.mjs`) on one macOS machine (`2026-12-30`, `workerd 2026-12-27`), not three physical hosts, real networks, or skewed clocks.
- **Forwarded writes:** When a non-leader process (`a` or `c`) receives a request, `distill.mjs` records `ask` and `answer` at that receiving process while `savesCommit` and `checksLeader` happen at the leader; the internal RPC hop between them is not a separate moment in `*.replay.json`, so it is shown as a `via` relay label rather than an invented wire.
- **Lease display:** The leader record lease bar uses `leaseExpiresMs` (`19,865 ms` in crash) for epoch 1 and resets to a nominal `20 s` bar on epoch 2, since epoch 2's expiry timestamp is not in the distilled replay.

## What was really tested

- **`tests/prove-facts.mjs`:** Verifies byte-for-byte equality between the JSON embedded in `machine.html` and both source traces, checks all 462 moments (`419` crash + `43` handover) for single-leader invariant, exact commit/restore bytes (`407, 125, 125 B`), epoch `1 → 2`, `save → check → answer` order on all 5 writes per trace, exact silence durations (`20,033 ms` vs `325 ms`), and confirms via negative mutation tests that removing a moment or altering a count fails verification.
- **`tests/test-browser.mjs` (headless Chromium):** Verifies `file://` and local `http://` loading with 0 console/page errors and 0 external requests; verifies **Jump === Play** SVG DOM identity for all **462 moments** of both recordings; verifies embedded article layout with 0 overflow at **320, 400, and 760 px** in light and dark modes; verifies keyboard controls, `prefers-reduced-motion: reduce`, screen-reader transcript, and no-JavaScript static still rendering.

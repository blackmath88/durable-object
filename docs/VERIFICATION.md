# Verification record · 27 December 2026

Executed locally on macOS, Node 25.8.2, Playwright 1.66.1 and Chromium headless 161.0.8219.4. [Test sources](../tests). Reproduction commands are in the [README](../README.md).

- `npm test` passed 13 domain tests plus the original five-scene check. Coverage includes address reuse, isolation, eviction, stable JSON replay, denied and lost operations, clocks, fault reset, reconnect, handoff metrics, ticket safety and fencing.
- `npm run test:browser` passed all eight routes at 1280×800 and 360×800. At each width the script navigated directly, reloaded, activated the first control with Enter, checked retained focus, exercised subsequent controls and extras, inspected S2 across modes, opened q1 and reset. It also completed seven story turns, opened the evidence entry, carried Jazz into memory, reloaded and interacted with networking disabled after load. No page exceptions, console errors or document overflow at checked steps. Tables can scroll internally.
- Measured from simulation events for nine intentions:

| Policy | Owners | Peak requests | Handoffs | Conflicts | q9 observers |
|---|---:|---:|---:|---:|---|
| Building | 1 | 9 | 0 | 0 | All eight |
| Room | 4 | 3 | 1 | 1 | Ada, Ben |
| Person | 8 | 2 | 5 | 5 | Ada |
| Speaker | 4 | 3 | 0 | 0 | Cleo, Dan |

Basel placement produced two remote paths, Tokyo seven. Owner records and speaker reports matched. The missing-reply run started bruh once despite retry, started linuc once on replacement and refused epoch 1.

## Regression scope

The original [prototype](../prototype/index.html) exposes a retry branch hard-coded to bruh even after replacement when called directly, a toggle for sleep/connect, a separate twin and computed town counters. No separate defect register was found. Tests exercise the current executor after replacement, invalid retries, idempotent eviction/disconnect, isolated Studio writes, latest-only reports, no invented initial acknowledgement, event-count reconciliation and shared S1 continuity. The original workload remains reproducible under prototype. A new in-flight retargeting regression fixes the destination at send time and checks permission at arrival.

Browser checks are scripted, with viewport emulation only. No learner study, real handset, screen-reader audit, hosted test or genuine Durable Object execution. Replays prove consistency within this model.

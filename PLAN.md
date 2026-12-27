# What constitutes one object?

A visitor should leave able to pick an object boundary and explain what breaks if they move it. Start with a radio, end with a mission that survives its computer.

## 01 · Browser model

One HTML file, offline, no build. Keep the same experiment visible while the visitor changes one assumption. Use tactile controls, a visible outcome, a trace and a short explanation. Separate simulated state from real calls. Use fictional examples and no credentials.

| Experiment | Change | Evidence |
|---|---|---|
| Two remotes | Change the second address | Each station follows its room |
| Open the radio | Evict and wake | Saved station survives, temporary counter clears |
| Town | Group the same households by town, district, house or person | Count owners, busiest owner and cross-owner interactions on one fixed workload |
| Placement | Move the simulated owners while keeping keys fixed | Remote requests change independently of ownership |
| Device twin | Disconnect, change target twice, reconnect | Desired and reported states converge on the latest revision |
| Mission | Lose acknowledgement, retry, replace executor | One job, stale completion refused |

## 02 · Usability and visual proof

Test a newcomer with the labels hidden. Ask them to predict what changing a name will do, which value survives eviction, and who can finish an old assignment. Record confusion before extending the collection. Verify keyboard, reduced motion, zoom, 360 px, desktop, contrast and screen reader announcements. Compare two phones side by side. Add a town replay with individual message paths and a shared-seat reservation race.

### Field experiments before the live radio

See the [GitHub field guide](docs/research/FIELD-GUIDE.md) and [ranked experiment designs](docs/research/EXPERIMENTS.md). First compare a continuous broadcast with a station that waits for its last listener, both with and without eviction. Then hand control to the other remote while both remain connected. Use the five-inbox example to test whether learners can distinguish visible names from coordination boundaries. These are proposed extensions.

### Application boundaries and demo architecture

The [second source review](docs/research/APPLICATION-BOUNDARIES.md) traces dgit, Pairmodoro and the LED wall alongside additional implementations. Use the [ranked experiments](docs/research/APPLICATION-EXPERIMENTS.md) and [six synthetic fixtures](docs/research/APPLICATION-SCENARIOS.json) for the next build. Share the room rules between manual replay and the browser. Show what a remote can actually know before revealing the physical pixel. Then transfer the version check to Git and add delayed alarm delivery. These are design inputs, not runtime results.

## 03 · Real radio

Keep simulation available. Add a separately labelled live mode with one Worker and a SQLite-backed Radio class, deployed via Alchemy in an isolated preview. Verify the installed Alchemy API before choosing the binding syntax. Deployment declares the class and namespace. Runtime derives a tenant-scoped key from a validated room, obtains a stub and calls it. Authenticate both listeners, authorise every change, cap room creation, expire demo data. Persist station and revision atomically before broadcasting. Reconnect from a snapshot. Two browsers must converge, a different room must stay independent, and a revoked listener must lose write access. Inspect actual RPCs separately from the model trace.

## 04 · Coordination under failure

Use synthetic devices first. Separate desired state from one-shot commands. Give commands IDs, expiry, acknowledgements and bounded retries. A device advertises supported operations and validates input locally. Firmware upgrades need separate signature verification and recovery. For Weavr, persist assignment epochs and job IDs, reserve capacity at the executor, and reject stale writes at every effectful destination. Test loss before and after a commit. Never claim exactly-once external effects from deduplication alone.

## 05 · Zoom out

Compare managed execution with a local runtime and then an isolated bucket-backed workerd cluster. Show routing, leader recovery and storage separately. Measure latency and failures on synthetic traffic. Keep credentials server-side. Explore Alchemy Domain mapping only after the plain objects are understandable. Port to Effect UI once the HTML interactions are stable, retaining the original for visual comparison.

## 06 · What can disappear while the name stays?

Use the [historical study](docs/research/HISTORY.md) and [six experiment specifications](docs/research/HISTORY-EXPERIMENTS.md) inside the existing lessons. Start by rewinding Ada’s ninth request. Compare revoking her grant from the same snapshot with replaying the original intentions under a different ownership policy. Next contrast reactivation with supervision. Keep all branches synthetic and preserve the same circle across transitions.

## Reading

- [MCP Lab genesis](https://github.com/blackmath88/mcp/blob/main/GENESIS.md)
- [Ryan Dahl on actors and buckets](https://syntax.fm/show/1066/what-happened-to-deno-ryan-dahl-explains/transcript#t-478)
- [Coordination boundaries](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)
- [Placement](https://developers.cloudflare.com/durable-objects/reference/data-location/)
- [Alchemy Domain on Cloudflare](https://alchemy.run/domain/cloudflare/)
- [workerd cluster configuration](https://github.com/cloudflare/workerd/blob/main/src/workerd/server/workerd.capnp)

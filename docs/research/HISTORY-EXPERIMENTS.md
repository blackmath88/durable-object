# History you can operate

[Historical notes and sources](HISTORY.md) · [Earlier experiment designs](EXPERIMENTS.md) · [Roadmap](../../archive/PLAN.md)

**Start with an everyday question.** If I turn off the computer, is it still the same radio? Keep the circle anchored. Change one responsibility at a time. Reveal the historical name after the learner has tried it. These are proposed extensions to the single-stage story. The replay check at the end exercises existing engine behaviour only.

## First build · Two futures for Ada

Borrow the time-travel idea from Goblins. The ninth request already has a meaningful story. Use a small rewind control and a choice of action. A new timeline page is unnecessary.

1. Run the first eight intentions under room ownership. Freeze the stage. Ada is in Kitchen. The Studio speaker S2 last reported Soul, revision 2.
2. **Predict.** Ada borrows S2 and asks for Jazz. Whose display changes? Which speaker receives the command?
3. **Play.** Kitchen saves Jazz. Ada and Ben observe the update. S2 reports Jazz, revision 3. Keep those three facts separate.
4. **Rewind.** Return to the original snapshot after eight commands. Revoke Ada's write permission and submit the same musical intention. The gateway refuses it. Neither the owners nor the speakers change. The permission command consumes a request ID, so select the intended action rather than hard-coding q9 in this branch.
5. **Change ownership.** Replay the entire original workload under speaker ownership. Cleo and Dan observe Jazz. S2 still reports Jazz, revision 3. Do not relabel the saved room state as speaker state. The change in policy requires a new run from the same seed.
6. **Transfer.** Replay a simulated print request in the lesson. Can rewinding the lesson remove an already printed page? The correct answer is no. Replay must never resend real commands.

Show only the selected run, with an optional previous-outcome marker. In reduced motion, snap between states. Announce the selected branch, changed observers and latest device report. Keep baselines immutable and give each visible run a distinct presentation identity even if the engine uses the same seed.

## Six proposals from the historical notes

| Build order | Experiment | Action and change | Observable acceptance test |
|---|---|---|---|
| 1 | Virtual memory · Memory | Tune Jazz, evict the instance, then send a read to the same name. Repeat after omitting the save in a clearly labelled toy variant. | Same key, new generation, fresh temporary counter. Only the saved variant restores Jazz. Show the identity even while there is no active instance. |
| 2 | Supervision · Memory | Stop a synthetic child unexpectedly. Compare restart immediately under a simulated supervisor with activation on the next request. Repeat with two children under one-for-one and one-for-all. | After the fault and before any request, the supervised child has a new generation. Under lazy activation it remains absent. A sibling changes generation only under the group restart policy. Label the supervisor as an OTP comparison. |
| 3 | Vat and delegation · Permission | Grant a guest a tune-only handle. Send a delayed tune, revoke the handle, then deliver. Try reading the station and changing the volume separately. | The delegated write is refused at delivery by the checked intermediary. Independently granted reads still work. Volume was never granted. No target write occurs. Distinguish a local turn, a queued send and a permission check. |
| 4 | Historical counter · One at a time | Two visitors press +1. Hold the inputs fixed across a shared counter with a lock, a mailbox, a virtual identity and an owner with saved state. Then restart after the first increment. | Without failure all four correctly implemented cases reach 2. After restart the result depends on what was saved. Give each model the same persistence option. Highlight who supplies exclusion, routing, activation and recovery instead of counting lines of code. |
| 5 | Programmable room · Radio | Pick a rule for each room from an allowlist. Compare “last authorised request wins” with “only the current host can tune.” Send identical intentions from host and guest. | Different decisions carry a rule ID and version. Changing the rule does not change the key. Show old state explicitly. No arbitrary evaluation, dynamic deployment or ambient network access. |
| 6 | Cell · Intro | Keep the same circle and toggle technical labels. A signal reaches the boundary. An admitted request wakes the receiver. An unauthorised signal stops at the gateway. | Same underlying events in both vocabularies. No activation in the rejected case. Flag the gateway as an explicit design choice. Drop this analogy if it obscures the actual system. |

## Two unexpected follow-ups

**Sandstorm-style delegation for the device fleet.** A visitor connects a playlist to one simulated speaker. Ask for a single scoped action via a chooser. Replace the playlist process and check what happens to the grant. Then revoke the grant at its owner. The test concerns grant lifetime, not just whether a UI button disappeared.

**Croquet-style rehearsal for Teenage Wasteland.** Two clients receive identical ordered events and a common logical beat. Delay one client's view by four beats, then let it catch up. Compare the score at the same logical beat, then deliberately introduce one local-only tempo change. Divergence of the score differs from playback latency. State convergence cannot prove sample-accurate sound.

## Reproducible check against the existing lab

The following code targets [PR #3 at 5ab49b3](https://github.com/blackmath88/durable-object/tree/5ab49b35ab37aed2b2cc5f064db52c47e2563b64). That branch contains the modular engine. The original main prototype has a different layout. Run from the matching checkout using Node with ES module input.

```js
import assert from 'node:assert/strict'
import { run, dispatch } from './src/engine.js'
import { workload } from './src/scenarios.js'

const prefix = workload.slice(0, 8)
const ninth = workload[8]
const root = run(prefix, { policy: 'room' })
const before = JSON.stringify(root)
const allowed = dispatch(root, ninth)
const revoked = dispatch(root, { type: 'permission', actor: 0, allow: false })
const refused = dispatch(revoked, ninth)
const bySpeaker = run(workload, { policy: 'speaker' })
const observers = w => w.events.filter(e => e.request === 'q9' && e.operation === 'observe').map(e => e.person)
assert.deepEqual(observers(allowed), ['Ada','Ben'])
assert.deepEqual(observers(bySpeaker), ['Cleo','Dan'])
assert.equal(refused.events.at(-1).operation, 'denied')
assert.deepEqual(refused.owners, root.owners)
assert.deepEqual(refused.speakers, root.speakers)
assert.equal(JSON.stringify(root), before)

const asleep = dispatch(allowed, { type: 'evict', actor: 0 })
const awake = dispatch(asleep, { type: 'read', actor: 0 })
const key = allowed.events.find(e => e.request === 'q9' && e.operation === 'save').key
assert.equal(asleep.owners[key].memory, null)
assert.equal(awake.owners[key].generation, allowed.owners[key].generation + 1)
assert.equal(awake.owners[key].saved.station, 'Jazz')
assert.equal(awake.owners[key].memory.changes, 0)
console.log('Fork, replay and reactivation checks passed')
```

**Evidence, 27 December 2026.** Exercised the source functions from the pinned world, engine and scenarios files in an isolated JavaScript harness. The harness stripped module declarations and used JSON copies for these plain-data fixtures. The two observer sets, refusal without protected state changes, preserved snapshot and restored Jazz with a fresh counter passed. This was a domain check. The Node invocation, browser interaction, human comprehension and real platform lifecycle remain unverified.

# One executable world

- [world](../src/world.js) creates House, four rooms and speakers, eight people with individual remotes, subscriptions and permissions. The Radio namespace plus policy-qualified key identifies a logical owner. An activation adds a generation. Each owner has a saved station and revision, each running instance counts its changes, and each speaker has its own desired and reported sequence.
- [engine](../src/engine.js) clones its input once per command, then mutates only that private copy. dispatch returns a serializable world. run folds commands. replay reconstructs from configuration and commands. Seed labels a fixed fixture. No randomness or wall clock is used. IDs are deterministic and scoped to one run record. Independent runs with identical configuration share a run label.
- The simulated envelope captures destination context at send time. Stable due-time sorting breaks ties by insertion order. The gateway checks current permission at delivery. The dispatcher correlates request IDs across advances and links events by cause. Transport loss stops before receipt. A lost job reply follows a start. The assignment destination checks epochs.
- [scenarios](../src/scenarios.js) fixes nine intentions. The last borrows S2. Building broadcasts, room groups remotes by selected room, person preserves private preferences, speaker groups by target. A handoff sends one yield request to the prior owner. The synchronous model grants it immediately. Owner contact and peak load count handler contacts, cross messages count handoffs, and conflicts count differing stations during handoff. Geography counts Worker-to-owner city mismatches. compare rejects mismatched commands or seed.
- [lessons](../src/lessons.js) supplies prepared actions and text. [app](../src/app.js) manages URL, controls, baseline and focus. [inspector](../src/inspector.js) renders snapshots, evidence, comparisons and journeys. The house shows the resulting state, the log records the transitions that produced it. Selection survives inspection mode changes. A replacement host can consume the world and events without HTML.

Try from the repository root with Node:

```sh
node --input-type=module -e "import {trial,compare} from './src/scenarios.js'; console.log(compare(trial(),trial({policy:'speaker'})))"
```

[Limits](SIMULATION-LIMITS.md) · [Runtime adapters](ALCHEMY-INTEGRATION.md)

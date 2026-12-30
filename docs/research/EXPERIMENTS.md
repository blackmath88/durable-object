# Same action, different owner

[Field guide and source evidence](FIELD-GUIDE.md) · [Lab plan](../../archive/PLAN.md)

These are proposed simulations, not shipped controls. Rank by how much the learner can discover from changing one condition in the existing lab. The ranking is a design judgment. A small extension reuses an existing case. A medium extension adds a new model primitive. Large means several lifetimes or subsystems.

| Rank | Case | Main discovery | Effort | Decision |
|---|---|---|---|---|
| 1 | Last listener · viberadio | Application time and runtime lifetime are independent | Medium | Extend Radio and Memory first |
| 2 | Who holds the dial? · scroll-remote + hostc | Sharing an address does not grant control | Small once routing exists | Build with the two remotes |
| 3 | Five invisible inboxes · smail | Visible identities and owner counts can differ | Medium | Make this the surprise after Town |
| 4 | Late arrival · Lofi Lobby | One deadline can coordinate many displays | Small after clock | Pair with the radio clock |
| 5 | Same key twice · Room Raiders | Namespace participates in identity | Small | Add to the inspector |
| 6 | Who wakes the world? · Minecraft controller + Pi | Saved state, scheduled recovery and active compute have independent lives | Large | Extend Mission after eviction works |

## 1 · Does the song wait for you?

Start a 180-second track at logical time 0 with two listeners. At 20 seconds one leaves. At 30 the last leaves. Return at 90. Ask for a prediction before showing the playhead.

- **Baseline** Keep broadcast time running. The position is 90 seconds.
- **Bend** Freeze only on the last departure. Shift the start time forward by the 60-second absence. The position is 30 seconds. Leaving at 20 must cause no pause.
- **Control** Repeat each run with an instance eviction at 45. Reload the saved track and timing fields. Eviction alone must change neither outcome.
- **Evidence** Inspect listener count, pause time, original and adjusted start times, clock and restored position. No media or per-second state writes are needed.

This gives four runs. If changing eviction changes the playhead, the learner has found a persistence problem. If changing the last-listener policy changes it, the learner has found a product decision.

## 2 · Two phones know the name. Who may steer?

Connect A and B to kitchen. Give A control and B a view. Let B take over through an authorised handoff. Deliver a delayed command from A and then a fresh one from B.

- First run a deliberately permissive toy policy that accepts both. Repeat with a holder check on every command. A stays connected and receives the station update but cannot change it.
- Change only the room name on B and repeat. The two endpoints no longer meet. A missing peer and a denied command must produce different events.
- Inspect which owner saw each request, the current grant and station revision. Only accepted changes advance that revision. Never treat possession of a room name as a grant.

## 3 · How many objects did five addresses create?

Open one synthetic viewer for each of five addresses. Add a second viewer for C. Deliver one message to C and then one to each other address. Use exactly the same deliveries for both runs.

- First use five address owners. Then use one hub with five address tags, following smail's notification path.
- Before revealing the trace, ask which design the learner can identify from the message badges alone. The correct answer is neither.
- Expect six total notification deliveries in either run, two to C, no wrong-address deliveries, and five versus one distinct notification owners. Count the owners contacted across the entire workload.
- Emit a notification with no mail content. A separate authorised read fetches a synthetic message. Refuse a reader without access even if it knows C.
- Optional failure experiment: suspend the owner handling C. Compare affected subscribers. Label this as a model assumption about owner failure, not a prediction of physical host failure.

## 4 · The visitor who missed the beginning

A lighthouse signal starts at 100 and ends at 112. Join at 107 and see five seconds remaining. Join at 112 and see nothing. Bend by replaying a fresh 12-second signal on each join. Compare two viewers at the same logical instant. Show the stored deadline and the local rendering choice. This adapts the whale-event join path without copying its assets.

## 5 · Kitchen twice

Resolve Room/kitchen and Runner/kitchen under separate namespaces. Change occupancy in Room, then evict Runner. Prove that the room record stays intact. Bend by deliberately dropping the namespace in a toy lookup and detecting a collision. Label the faulty lookup as a lab bug, not Cloudflare behaviour.

## 6 · The world survives which computer?

Keep a named controller, simulated process, saved checkpoint and wake trigger separate. Save revision 7, make an unsaved change at 8, stop the process and reconnect. Restore 7 and show what was lost. Repeat after saving 8. Compare a user-triggered wake with a scheduled alarm. Do not equate a backup with a committed object write, or a container stopping with WebSocket hibernation. Do not infer total cost.

## Implementation handoff

Keep one seed, timed intention list and fault schedule per comparison. Change just the selected policy. A trace should carry logical time, run, request, namespace, owner, operation, decision, state revision and resulting recipients when applicable. Keep absent observations unknown. Derive the drawing and counts from these events. Reset restores the initial world and clears pending faults.

Start with the four clock runs and the holder handoff. Reuse Radio rather than adding another top-level menu. Require deterministic replay and a visible consequence on the first interaction. The next transfer question is whether a thermostat, a shared playlist and a one-off print command should all catch up in the same way.

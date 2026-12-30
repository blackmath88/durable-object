# When an object becomes the application

27 December 2026 · [First field guide](FIELD-GUIDE.md) · [Experiments and evaluation](APPLICATION-EXPERIMENTS.md) · [Lab roadmap](../../archive/PLAN.md)

One Git repository, one auction and one rehearsal can each have a stable address. To decide whether that address is a good boundary, ask a more precise question. **Which decision must remain correct if every other part of the product is delayed?**

In a Git forge, a branch must move from the version the author actually saw. A repository listing can catch up later. In a rehearsal, the score can be shared while each musician chooses when to press Play. In an LED wall, a drawing can be accepted before a physical pixel changes.

## Reading the evidence

Code links pin the inspected revisions. The observations describe those paths only. Project articles report their authors' experiences. Platform docs describe supported behaviour. The proposed demos use synthetic inputs. No third-party app, Worker, device or workload was executed. The numbers below describe examples or attributed reports, never our own measurements. Start with [Pairmodoro's advertised demo](https://pairmodoro.com/demo) and [Keyboardia](https://keyboardia.dev/) for design references. I could not verify either interaction in a browser.

## 1 · A push succeeded. Why is the list wrong?

**littledivy/durable-git** is the clearest source example of how to find a boundary.

1. A [Worker selects a repository by name](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/mod.ts#L540-L555). A [separate registry](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/mod.ts#L228-L245) has its own identity.
2. [RepoCell opens a Git store](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/repo.ts#L160-L174) on its private SQL storage. [The schema](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/git/store.ts#L44-L74) includes objects, chunks, refs and metadata. The [push path](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/repo.ts#L799-L820) also accommodates R2-backed packs. Saying all bytes must always be in SQLite would overstate this design.
3. After asynchronous validation, the code invokes a synchronous storage transaction. [The commit step](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/git/protocol.ts#L1298-L1319) checks the previous value of each ref again. Two writers can both have read A. Once one advances the branch, the other's expected A is stale. The transaction protects against a thrown partial write. Individual ref decisions can still be rejected.
4. [Registry bookkeeping follows the successful change](https://github.com/littledivy/durable-git/blob/d5eba04eda584b855a1bde1f86a836b751c378c0/src/mod.ts#L597-L614). A failed registry update is caught. A later push can refresh it. The listing can therefore lag even when the repository itself has the new head.

**Use in the lab** Give both writers a copy of the same score. Delay one submission, then interrupt catalogue refresh. Ask which action to repeat. A stale edit needs a fresh read. A stale catalogue needs a refresh. Retrying the original push solves neither problem.

The [project README](https://github.com/littledivy/durable-git) describes smart HTTP and celld. Separate owners establish logical isolation. Shared Workers, registry, network, limits and storage paths remain possible dependencies. Do not promise performance isolation or a particular idle bill.

## 2 · How much of a real room fits inside a browser?

**teles/pairmodoro** provides a better implementation precedent than a second hand-written simulation.

| Layer | Demo | Worker |
|---|---|---|
| Connection | [DemoSocket implements SocketLike](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/src/demo/session.ts#L42-L80) | [Worker imports DurableObject and the room rules](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/worker/room.ts#L5-L32) |
| Host | [A mock with memory storage](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/src/demo/session.ts#L103-L122) | [Loads, reconciles and saves room state](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/worker/room.ts#L264-L290) |
| Wake-up | [Mock host picks the earliest deadline and uses a local timer](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/src/mocks/host.ts#L263-L286) | [Schedules a storage alarm](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/worker/room.ts#L313-L329) |
| Decision | [Mock imports shared functions](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/src/mocks/host.ts#L20-L32) | Both call [the same tick function](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/shared/room.ts#L775-L808) |

The browser runs the domain rules. It does not instantiate the production Durable Object with its network and storage guarantees. The distinction matters when the tab closes. The demo cannot prove independent wake-up.

The most interesting detail is in tick. A late wake advances from the recorded phase boundary. It can catch up across several phases, with a guard. A qualifying focus period can finish while everyone is absent. An empty room does not cycle indefinitely. Read the [author's clock explanation](https://dev.to/teles/pairmodoro-a-group-pomodoro-on-the-same-clock-and-how-i-made-the-time-match-for-everyone-1hga) alongside the code.

[Reminder cleanup](https://github.com/teles/pairmodoro/blob/2df23a6d708b3a39c9c31a19b43b7ead8ee99a1e/worker/push/reminder.ts#L49-L74) deletes the alarm and stored data when delivery reports a gone subscription. It does not permanently reserve or invalidate the address. Treat cancellation, clearing data and preventing future recreation as separate policies.

**Use in the lab** Run one command script against a manual clock and an in-browser host. Compare committed transitions at each checkpoint. A future local Worker test should exercise transport, eviction and alarms separately.

## 3 · New finds beyond the supplied list

| Implementation | What the code does | What to show |
|---|---|---|
| [Keyboardia · player state](https://github.com/adewale/keyboardia/blob/aa67598560f8eaf2509a3ad4bc73edee2f8bea8a/app/src/worker/live-session.ts#L2799-L2825) and [clock reply](https://github.com/adewale/keyboardia/blob/aa67598560f8eaf2509a3ad4bc73edee2f8bea8a/app/src/worker/live-session.ts#L2926-L2937) | The session tracks players who are playing, broadcasts start time and tempo, and answers timing requests. | Give two musicians one score and separate play buttons. Sharing a clock does not require everyone to start. |
| [ESP desk screen · device shadow](https://github.com/Mona-kecil/esp-desk-screen/blob/0458735c9e0288bb6a875e41dbb8f1f0a0ce3c79/worker/src/device_do.ts#L211-L236) | Desired media metadata and reported device state carry separate versions. A report can be absent. | Let the display show “unknown” until it actually reports. A saved design is not evidence of display. |
| [ESP32 MCP board link](https://github.com/jonasneves/esp32-mcp-worker/blob/ec46e0f0d84d83e77d2520295f28f6b494b0c9ed/src/board-link.ts#L66-L82) | A connected board gets a command with an ID. An in-memory pending map awaits the reply. Offline, rejected and timed-out calls take different paths. | Pull the acknowledgement after an action. Unknown outcome differs from offline before dispatch. A pending promise is not a persistent receipt. |
| [Resumable R2 upload](https://github.com/Cap-go/hono-r2-tus-uploader/blob/f544320d128dee7cf339ff4989a8f5ff0bcd4c0a/tus/uploadHandler.ts#L307-L320) and [offset write](https://github.com/Cap-go/hono-r2-tus-uploader/blob/f544320d128dee7cf339ff4989a8f5ff0bcd4c0a/tus/uploadHandler.ts#L418-L432) | The handler reads an upload offset and refuses a mismatched continuation. | Lose the reply to a chunk. Ask which byte comes next. Contrast with Git's expected branch head. |
| [durable-sync · acknowledgement](https://github.com/isaacrowntree/durable-sync/blob/7c67223e4e05bbf5c150708d127625396d935d17/src/server/journal.ts#L162-L178) and [unique operation ID](https://github.com/isaacrowntree/durable-sync/blob/7c67223e4e05bbf5c150708d127625396d935d17/src/server/journal.ts#L366-L380) | An already recorded operation can appear in the stored list even when the accepted count is zero. | A retry can succeed without inserting a second entry. Contrast this with a different edit based on stale state. |
| [fetch-just-once · in-flight requests](https://github.com/janwilmake/fetch-just-once/blob/ba57720c4f48984418be957e2860cf932ad26393/main.ts#L1-L56) | One named object keeps a map of promises per URL and removes entries after completion. | Three overlapping requests can share work. The next request after completion starts again. Use fixed synthetic public data, never share private results by URL alone. |
| [Auction room · extension](https://github.com/aarondfrancis/do-auction/blob/78100e9d51a39eb73759a172af32937baba1da4a/src/auction-room.ts#L273-L300) and [alarm selection](https://github.com/aarondfrancis/do-auction/blob/78100e9d51a39eb73759a172af32937baba1da4a/src/auction-room.ts#L350-L377) | Near the end, bidding can move the deadline. A scheduled wake is selected from state. | Deliver an obsolete wake after an extension. Ask whether the current deadline or the old callback decides. Our model should explicitly enforce the current deadline at bid time. |
| [PartyWhen · scheduler](https://github.com/cloudflare/partykit/blob/f0a2e97d233f24545b2648aec2ed6a191e11074e/packages/partywhen/src/index.ts#L124-L143) | A SQL query orders future tasks and selects the earliest for the next alarm. | Turn six reminders into a single visible wake slot. Include tied deadlines and a delayed wake. |
| [PartyKit alarm restart fixture](https://github.com/cloudflare/partykit/blob/f0a2e97d233f24545b2648aec2ed6a191e11074e/fixtures/alarm-restart-e2e/src/server.ts#L1-L25) | A diagnostic fixture compares a raw object and different wrapper implementations under the same stimulus. | Reuse its testing strategy to localise a discrepancy to the host or the domain. The existence of a test does not prove the suspected failure. |

## 4 · Three other supplied implementations, inspected in code

- **[Wes Bos's LED grid](https://github.com/wesbos/LED-GRID/blob/79d042bd9c95e691ddc77d850de99143ec025489/src/server.ts#L302-L330)** changes logical pixels, marks dirty indices and broadcasts. [The separate WLED loop](https://github.com/wesbos/LED-GRID/blob/79d042bd9c95e691ddc77d850de99143ec025489/src/server.ts#L396-L416) sends batches. A successful request alone cannot show what a person saw. [Syntax 936](https://syntax.fm/show/936/realtime-led-wall-with-react-websockets-i-let-strangers-control-it) adds the physical and moderation context. Introduce a moderation decision before sending public art in the lab.
- **[flare-tanks](https://github.com/yoshihicode/flare-tanks/blob/0143ff0661019ec2c875a8f8e65a496844bb81bc/src/index.ts#L446-L462)** accepts control inputs. [Lobby and room selection](https://github.com/yoshihicode/flare-tanks/blob/0143ff0661019ec2c875a8f8e65a496844bb81bc/src/index.ts#L133-L177) separate discovery from play. [The snapshot projection](https://github.com/yoshihicode/flare-tanks/blob/0143ff0661019ec2c875a8f8e65a496844bb81bc/src/index.ts#L796-L833) filters positions for a particular viewpoint while exposing shared status. A single authoritative state can yield different, equally correct observations. Use an original non-combat exercise with two observers. Inspect the outbound payload, not just the rendered screen.
- **[Timebox](https://github.com/prataykarali/timebox/blob/6994c982c7c74b4aac942911a64842798707e96f/server/src/alarm-do.ts#L23-L48)** records a deadline and arms a wake-up. [The alarm handler](https://github.com/prataykarali/timebox/blob/6994c982c7c74b4aac942911a64842798707e96f/server/src/alarm-do.ts#L90-L104) skips cancelled or fired records, calls the relay, stores the outcome and may reschedule. Scheduling a wake, attempting delivery and a human resuming a task are distinct facts. A failure between sending and recording still deserves a test.

## 5 · Reports and platform claims

| Source | Evaluation |
|---|---|
| [Zangeki Tofu author](https://dev.to/conflicters_370f6b7ea6f25/building-live-1v1-pvp-12s-ai-backfill-on-cloudflare-durable-objects-zero-db-migrations-53dh) | A well-known key within the room namespace acts as a lobby. The author reports 15 cancellations among 24 attempts. Test sparse arrivals and patience before treating abandonment as overload. Reserve the special key from normal room naming. |
| [Fragbreak author](https://zackproser.com/blog/fragbreak-multiplayer-shooter-cloudflare) | Match and career lifetimes differ. The reported 2,314 ms gap came from a staging bot run. It establishes neither a 30-person ceiling nor the cause of the gap. |
| [Ludo author](https://dev.to/durgeshalex/how-i-built-a-free-online-ludo-game-with-whatsapp-room-links-on-cloudflare-durable-objects-1h9e) | The room rolls and checks moves. An authoritative handler still needs to validate the current turn when committing, especially across awaits. |
| [Per-user database](https://boristane.com/blog/durable-objects-database-per-user/) | SQL scoped to one owner helps isolate data. An authorised router must still derive or validate the owner from identity. A route selecting someone else's database defeats the intended separation. |
| [Renewal reminder](https://boristane.com/blog/what-are-cloudflare-durable-objects/) and [alarm API](https://developers.cloudflare.com/durable-objects/api/alarms/) | One pending alarm per object, at-least-once execution. A set of due records can share it. A deadline is a time condition. A lease additionally grants somebody temporary authority. |
| [Workspace](https://developers.cloudflare.com/agents/tools/filesystem/) and [resumable code](https://developers.cloudflare.com/changelog/post/2026-10-26-computer-durable-javascript/) | Persisting files and resuming an interrupted tool call are different capabilities. A durable execution layer records the continuation. A saved file alone cannot resume a process. |
| [Agent internals](https://developers.cloudflare.com/agents/agent-class/internals/) | Agent extends PartyServer's Server, built on DurableObject. Reveal the added behaviour layer by layer. |
| [Facets](https://developers.cloudflare.com/dynamic-workers/usage/durable-object-facets/) and [workerd cluster guide](https://github.com/cloudflare/workerd/blob/d414dccaea47e4ce00b4e9019739efab0c1120f6/site/docs-site/content/docs/cluster.md#L92-L103) | A parent can load a named child with isolated SQL storage. Cluster routing assigns object leadership across instances. These address different problems. Neither establishes unlimited parallelism for a hot key. |

**Transfer question** If the room, screen and person disagree, who can settle the dispute? Sometimes nobody can reconstruct the physical outcome. A good inspector leaves that field unknown.

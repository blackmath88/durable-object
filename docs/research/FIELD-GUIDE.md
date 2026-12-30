# What gets a name? A field guide to Durable Objects

27 December 2026 · Research for [Durable Objects Lab](../../archive/README.md) · [Experiment designs and evaluation](EXPERIMENTS.md)

[What should follow you to the next machine?](CONTINUITY.md) Try unplugging the same phone as a remote, a keyboard and the only audio player. The [six proposed cases](CONTINUITY-CASES.json) also cover stale commands, replacement hardware and project recovery.

For the history behind these patterns, see [What can disappear while the name stays?](HISTORY.md) and [six experiments with a replay check](HISTORY-EXPERIMENTS.md). Start by rewinding Ada’s ninth request. First revoke her grant from a saved snapshot. Then replay the original intentions under a different ownership policy.

Try guessing how many object identities sit behind five inboxes, two screens and one song. You can get five inboxes from one notification hub, several competing controllers in one room, and an entire audience from a timestamp.

## How to read the evidence

The original shortlist supplied 19 repositories. We inspected specific code paths in 14 of them and added four more source examples. The five runtime and workflow comparisons below received a README review. Links to code pin the revisions inspected. These are static observations. We did not run third-party software, connect to services, validate security properties or measure operational cost. Popularity, topic tags and changing star counts do not establish architecture. Cloudflare documentation describes platform semantics. Each project's source establishes its own design.

Each entry asks what a request selects, what the selected object actually does, and how far that evidence travels. Proposed experiments use synthetic data.

## Four additions worth building around

### 1. What time is it when nobody listens?

**[boredland/viberadio](https://github.com/boredland/viberadio)** · A station can stop musical time. When the final socket closes, the station records the pause. On return it moves the track start forward by the silent interval and clears the pause. [Freeze and unfreeze](https://github.com/boredland/viberadio/blob/65836a190f01ab24e82296d3fd73f6fdf67b7f9d/src/worker/station.ts#L478-L493) · [Listener socket and time response](https://github.com/boredland/viberadio/blob/65836a190f01ab24e82296d3fd73f6fdf67b7f9d/src/worker/station.ts#L281-L300).

Try leaving a programme at 00:30 for a minute. A conventional broadcast is at 01:30. This one can still be at 00:30. An application decides whether time advances. Runtime hibernation alone makes no such decision.

### 2. Can someone arrive halfway through a whale sighting?

**[YudiG12/lofi-lobby](https://github.com/YudiG12/lofi-lobby)** · On joining, a player receives the room clock. The handler stores player context on the socket, reads a saved whale event for the room and sends it only while its deadline is in the future. [Arrival path](https://github.com/YudiG12/lofi-lobby/blob/0f719f336dcd4bac0d91b58aeb1ef1eb615abfd8/worker/index.js#L756-L770) · [Clock and event shape](https://github.com/YudiG12/lofi-lobby/blob/0f719f336dcd4bac0d91b58aeb1ef1eb615abfd8/worker/index.js#L28-L45).

Use an original synthetic lighthouse flash in our lab. A late visitor sees only the remaining interval. One saved fact can explain a moving scene. This path does not establish that every visible location is a separate object.

### 3. Can the same room name mean two different things?

**[boyney123/cloudflare-room-raiders](https://github.com/boyney123/cloudflare-room-raiders)** · The helpers select a player supervisor by user ID, a room supervisor by room ID and an app runner by that same room ID in another namespace. [Three selectors](https://github.com/boyney123/cloudflare-room-raiders/blob/c88ff4bb62056f818599e8c5d65eeadac3440c20/src/index.ts#L180-L194).

Give two services the string kitchen. Reset the simulated runner. Ask whether the room supervisor should lose its occupancy record. This exposes the namespace that our simple radio example hides.

### 4. Does a fleet need one object per device?

**[decoded-cipher/nodrix](https://github.com/decoded-cipher/nodrix)** · The inspected helpers address project and dashboard objects by different IDs. [Project and dashboard stubs](https://github.com/decoded-cipher/nodrix/blob/c96d039102fbead73d4b08a4fce71fbba2369773/worker/src/platform/durable-objects/stubs.ts#L1-L16). This is evidence of two useful boundaries, not a complete inventory of the system.

Keep four simulated devices and change only the dashboard grouping. A device identity, a place to process telemetry and an audience for updates can be separate decisions.

## The supplied examples, checked against source

### Connections, permission and lifetimes

| Project | What the inspected path establishes | Teaching value or correction |
|---|---|---|
| [akazwz/smail](https://github.com/akazwz/smail) | [One hub named all](https://github.com/akazwz/smail/blob/e689ddf370dd882fda549dc490fa3597e496a92d/worker/src/index.ts#L14-L58) handles [notifications](https://github.com/akazwz/smail/blob/e689ddf370dd882fda549dc490fa3597e496a92d/worker/src/index.ts#L200-L208). It tags sockets by address and sends the string mail to matching sockets. [Hub implementation](https://github.com/akazwz/smail/blob/e689ddf370dd882fda549dc490fa3597e496a92d/worker/src/inbox-hub.ts#L10-L39) | The one-object-per-address hypothesis fails here. The hub rings the bell. Content retrieval is separate. |
| [akazwz/hostc](https://github.com/akazwz/hostc) | [Registration and forwarding](https://github.com/akazwz/hostc/blob/4cd0ca0fc51fda4c14154cc6b0eb8a389d7e0c0c/apps/server/src/index.ts#L85-L120) and [client connection](https://github.com/akazwz/hostc/blob/4cd0ca0fc51fda4c14154cc6b0eb8a389d7e0c0c/apps/server/src/index.ts#L158-L170) use tunnel IDs. [Attachments](https://github.com/akazwz/hostc/blob/4cd0ca0fc51fda4c14154cc6b0eb8a389d7e0c0c/apps/server/src/tunnel.ts#L63-L90) distinguish a client from public streams. | A stable meeting point can join connections. Simulate two endpoints locally without opening a tunnel. |
| [shizaishiwo323/scroll-remote](https://github.com/shizaishiwo323/scroll-remote) | [Viewer validity, holder handover and message guard](https://github.com/shizaishiwo323/scroll-remote/blob/4343a4f2a4357bc75c772e50baff69a63fee7aa6/worker/src/worker.js#L67-L100) distinguish viewing, managing and steering. A former controller can remain connected and lose control. | Stronger than simple pairing. Test an old controller after a new one takes over. |
| [sshkeda/minecraft-server-on-orange-cloud](https://github.com/sshkeda/minecraft-server-on-orange-cloud) | [World selection](https://github.com/sshkeda/minecraft-server-on-orange-cloud/blob/0de9547ef0728b178418017e0fd707bd9699b226/src/internal/worker.ts#L320-L338) uses [survival](https://github.com/sshkeda/minecraft-server-on-orange-cloud/blob/0de9547ef0728b178418017e0fd707bd9699b226/src/internal/worker.ts#L20-L25). The [controller starts a container](https://github.com/sshkeda/minecraft-server-on-orange-cloud/blob/0de9547ef0728b178418017e0fd707bd9699b226/src/internal/worker.ts#L121-L182) with a backup endpoint and [configures inactivity](https://github.com/sshkeda/minecraft-server-on-orange-cloud/blob/0de9547ef0728b178418017e0fd707bd9699b226/src/internal/worker.ts#L50-L62). | Separate stable name, container lifetime and backups. A container timeout is distinct from socket hibernation. No zero-cost or lossless-recovery conclusion. |
| [nanami-0713/relay-kit](https://github.com/nanami-0713/relay-kit) | [Room selection](https://github.com/nanami-0713/relay-kit/blob/d74e224ee3a343df4f70404e52110168d7020d86/workers/relay/src/index.ts#L52-L56) uses a token-derived value. [Agent and phone connections](https://github.com/nanami-0713/relay-kit/blob/d74e224ee3a343df4f70404e52110168d7020d86/workers/relay/src/index.ts#L230-L255) have different roles. | Explore what a relay can observe about endpoints and timing. This review makes no confidentiality guarantee. |
| [shuaiplus/nodecrypt](https://github.com/shuaiplus/nodecrypt) | [The entry point](https://github.com/shuaiplus/nodecrypt/blob/f53c4b74834966aaf257be8bdd9dea3138b8b4f5/worker/index.js#L5-L16) selects a fixed chat-room name. [Membership operations](https://github.com/shuaiplus/nodecrypt/blob/f53c4b74834966aaf257be8bdd9dea3138b8b4f5/worker/index.js#L383-L407) refer to channels. | Multiple user-facing channels can sit behind a shared owner. Treat encryption claims separately. |
| [RavelloH/InsightFlare](https://github.com/RavelloH/InsightFlare) | An [ingest migration guard](https://github.com/RavelloH/InsightFlare/blob/d31e39aaa3a33fa4c8e94763ac7abe0748516671/src/lib/edge/ingest/durable-object.ts#L315-L332) checks object identity against a site. [Flush work](https://github.com/RavelloH/InsightFlare/blob/d31e39aaa3a33fa4c8e94763ac7abe0748516671/src/lib/edge/ingest/durable-object.ts#L2370-L2402) moves pending data toward D1. | Ask when a received event becomes visible in a report. Counting, buffering and persistence can happen at different times. |

### Agents, workspaces and databases

| Project | Specific observation | Lab question |
|---|---|---|
| [fayazara/coworkers](https://github.com/fayazara/coworkers) | [Email routing](https://github.com/fayazara/coworkers/blob/05d315f1d797e74d0d5c2853a492566c86d01c89/src/server.ts#L99-L124) checks a user hub, then resolves a bot using user and bot identity. | Who can decide whether a bot belongs to a user? A teammate spans multiple responsibilities. |
| [rociiu/talorys](https://github.com/rociiu/talorys) | [API entry](https://github.com/rociiu/talorys/blob/ff10be31016c326385c6e5cfcd722fb0f7fdc055/apps/agent/src/index.ts#L9-L32) selects a server-controlled agent name. | Can one owner be a sensible design for a personal application? The routing path alone tells us little about all its storage. |
| [earendil-works/pi-durable-cloudflare](https://github.com/earendil-works/pi-durable-cloudflare) | [Session setup](https://github.com/earendil-works/pi-durable-cloudflare/blob/b68bf924c6668c92a2da3413b4261ed8b8276f32/src/session.ts#L154-L186) arranges an alarm and opens SQLite-backed harness storage. | What can wake unfinished work? Compare a scheduled recovery with a user reconnect. |
| [cloudflare/vibesdk](https://github.com/cloudflare/vibesdk) | [Git export resolution](https://github.com/cloudflare/vibesdk/blob/32c9e429cd2712ea5959a89f65ae434162b89229/worker/agents/index.ts#L46-L56) selects a Space object by agent ID. | Where does the work live when the conversation ends? Scope this finding to the export path. |
| [frostbase-dev/frostbase](https://github.com/frostbase-dev/frostbase) | [Collection routing](https://github.com/frostbase-dev/frostbase/blob/6060592f80d0356fea79391f0157991dbdb18224/agents/db/src/index.ts#L133-L155) combines project and shard. [Gateway and view lookups](https://github.com/frostbase-dev/frostbase/blob/6060592f80d0356fea79391f0157991dbdb18224/agents/db/src/index.ts#L277-L314) use other keys. | A database-shaped product contains multiple coordination decisions. |
| [anolilab/lunora](https://github.com/anolilab/lunora) | [Shard resolution](https://github.com/anolilab/lunora/blob/8af5da2027b76f7dd96e177a309f0b89c62388e2/packages/runtime/src/resolve-shard.ts#L244-L255) accepts a key and an optional region hint. [Adapter](https://github.com/anolilab/lunora/blob/8af5da2027b76f7dd96e177a309f0b89c62388e2/packages/runtime/src/resolve-shard.ts#L90-L114) translates namespace calls. | Change geography while preserving ownership. A hint does not guarantee placement. |
| [aspen-cloud/triplit](https://github.com/aspen-cloud/triplit) | [One Cloudflare adapter](https://github.com/aspen-cloud/triplit/blob/d3029ee13e747abeeab8cf5bf64427f77a142e1f/packages/cf-worker-server/src/hibernation.ts#L16-L40) starts the server inside an object. [Its request route](https://github.com/aspen-cloud/triplit/blob/d3029ee13e747abeeab8cf5bf64427f77a142e1f/packages/cf-worker-server/src/hibernation.ts#L78-L88) selects triplitDB. | A whole server can sit behind one name. This finding applies to this adapter only. |

## Adjacent ideas for the zoom-out chapter

These are project descriptions, not verified substitutes. Ask what each system promises to keep when the process disappears.

| Project README | Comparison to make before adopting |
|---|---|
| [rivet-dev/rivet](https://github.com/rivet-dev/rivet) | Actor identity, SQLite, scheduling and workflow recovery. Verify the storage backend for a specific release before drawing a FoundationDB diagram. |
| [rivet-dev/open-orange](https://github.com/rivet-dev/open-orange) | Workers-compatible deployment and migration claims. Check identity continuity and recovery under cutover. |
| [elliothux/open-compute](https://github.com/elliothux/open-compute) | Single-machine compatible runtime. Compare supported APIs and restart behaviour separately from multi-host failover. |
| [TerseAI/durable-actors](https://github.com/TerseAI/durable-actors) | Alternative stateful functions across languages. Check where a key is routed and which operations survive. |
| [superdurable/dex](https://github.com/superdurable/dex) | Durable workflow execution. Investigate what resumes at a step boundary and what requires a separate idempotency guarantee. |

None of these descriptions establishes that every system uses only a bucket. For the narrower workerd claim, consult [the runtime configuration](https://github.com/cloudflare/workerd/blob/main/src/workerd/server/workerd.capnp). Keep [Cloudflare WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), [billing](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [application ownership](https://developers.cloudflare.com/durable-objects/best-practices/architecture-guidance/) separate.

## Homepage study

[Homepage](HOMEPAGE.md) · [Give me a body](INVERTED-OBJECTS.md) · [Mission 03 for T3](T3-MISSION-03.md)

Keep the radio and swap its speaker. Keep the speaker and swap the application. Explore twelve examples, including a red button that changes jobs halfway through a gesture.

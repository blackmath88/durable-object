# Where deployment ends

[Template main at b0641d3c9a892728a0f14b19db56a6acd1a72f69](https://github.com/blackmath88/effect-foldkit-alchemy-template/tree/b0641d3c9a892728a0f14b19db56a6acd1a72f69) declares a Foldkit website with Cloudflare providers and state. Its manifest and lock resolve Effect 4.1.4, Foldkit 0.170.0, alchemy, @alchemy.run/cloudflare and @alchemy.run/frontend-frameworks 2.0.0-beta.87. No @alchemy.run/domain or radio class is installed by that lock. Confidence is high for source and package contents, unverified for a running deployment.

1. A stack can declare the Worker, Durable Object export, storage backend, migrations and namespace binding. The [pinned Cloudflare package](https://unpkg.com/@alchemy.run/cloudflare@2.0.0-beta.87/src/Workers/DurableObject.ts) supports DurableObject, namespaceId, getByName, jurisdiction and SQLite by default. Review migrations when changing the class or backend.
2. At runtime the Worker authenticates and authorizes a tenant and room, constructs a canonical key and obtains a stub through its binding. [Calling a method](https://developers.cloudflare.com/durable-objects/best-practices/create-durable-object-stubs-and-send-requests/) routes to the object, activating it if necessary. Another key uses the deployed class and namespace. It ordinarily requires no deployment.
3. The constructor creates temporary state. Private object storage survives eviction. Neither a new key nor a Worker binding specifies a physical machine. Managed placement, replicas and failure handling are platform responsibilities. [Self-hosted workerd clustering](../../docs/research/DURABLE-OBJECTS.md) is a separate design.

## Optional Domain mapping

Inspected the npm archives separately. [Domain beta.87](https://unpkg.com/@alchemy.run/domain@2.0.0-beta.87/src/Cloudflare/index.ts) offers layerDurableObjects, with classes for aggregate, view and policy types. The logical units are aggregate ID, view key and policy/source. Commands commit events, state and outbox together per instance. Consumers should handle at-least-once delivery. Backfills require provider setup.

[Current documentation](https://alchemy.run/domain/cloudflare/) describes one model class. [Beta.88 implementation](https://unpkg.com/@alchemy.run/domain@2.0.0-beta.88/src/Cloudflare/index.ts) selects oneClass for Domain version ≥1, despite an older introductory comment. Verify the selected layout and migration path before upgrading. One class still hosts many independent object IDs.

A radio aggregate could own station decisions, a view could group reports by room and a policy could request device delivery. This does not serialize all speakers or make firmware transactional. A direct Radio class is easier to compare first. Open questions include compatibility of future template pins and actual recovery of pending deliveries.

## Adapter contract for future work

Accept fixture, ordered intentions, mode and correlation IDs. Return capabilities, observed events with source and clock, snapshots, and unknowns. Reject unsupported controls explicitly. Compare invariant outcomes and causal order across modes. Keep measured timings separate. Never fill missing runtime hops with model events.

| Experience | Simulation today | Genuine local Workers later | Managed environment later |
|---|---|---|---|
| Radio, decision, permission | Full scripted traces | Real RPC, isolated SQL, two clients, application gate | Same plus remote clients |
| Memory | Forced eviction | Restart with retained storage, observe constructors | Observe lifecycle without promising eviction timing |
| Boundary | Four fresh worlds | Fresh prefixes per trial, actual handoff protocol needed | Same, instrument each owner |
| Placement | Assumed paths | No global placement | Sample available metadata and timings, leave exact host unknown |
| Offline, missing reply | Synthetic faults and executors | Fake endpoints around real owner writes | Controlled test endpoints only, no guarantee of inducing native RPC loss |

No runtime adapter or provisioning is included beyond simulation.

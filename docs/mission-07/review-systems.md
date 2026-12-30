# Hostile systems review

Reviewed all 150 ideas at `daac0cca8826c273a8dbeed7c9df6a67dc9cc11c`: **39 sound, 88 repairable, 23 wrong**. Only eight fail the removal test, mostly because replacing the object would stop the experiment from testing the actual Durable Object runtime. The 38 shortlisted ideas are candidates, not a 30-piece production slate; the test group has no sound Bend it pick. These are judgments from code and documentation read as text, not runtime test results.

## What keeps breaking

- **One record is not one real-world effect:** An atomic claim is not delivery, fairness or synchronization. An alarm is a not-before callback that can retry, and consumer cancel is not instant producer stop ([seat booking tutorial](https://developers.cloudflare.com/durable-objects/tutorials/build-a-seat-booking-app/), [Alarms API](https://developers.cloudflare.com/durable-objects/api/alarms/), [ReadableStream example](https://developers.cloudflare.com/durable-objects/examples/readable-stream/)).
- **The copy is not the authority:** Classic KV can return stale editions and cached misses. A published route is not ownership: stop old writes before enabling new writes, and give cached clients an explicit forward or retry path ([Workers KV read API](https://developers.cloudflare.com/kv/api/read-key-value-pairs/), [Cloudflare's handoff guidance](https://developers.cloudflare.com/durable-objects/best-practices/architecture-examples/#pattern-place-by-load)).
- **Runtime facilities are not policy:** A cold constructor is not an erasure certificate, a test eviction is not a production control, and a tenant's CPU cap is not an output-safety boundary ([object lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/), [Workers Test APIs](https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/), [Workers for Platforms custom limits](https://developers.cloudflare.com/cloudflare-for-platforms/workers-for-platforms/configuration/custom-limits/)).

## Five I would defend

- **`test-u2` Dress rehearsal:** Verify persistence after lab eviction, then verify the armed alarm's effect separately ([Workers Test APIs](https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/)).
- **`alarm-u5` FRAME contact sheet:** Lose the acknowledgement after printing; keep the same batch ID and make the simulated receiver refuse a second print ([Alarms API](https://developers.cloudflare.com/durable-objects/api/alarms/)).
- **`seat-u4` Last slot at the print shop:** Reproduce the race with a wait outside storage, then close it with a conditional claim before the notification ([SQLite storage transactions](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)).
- **`control-b4` The Unsigned Decree:** Let the mayor sign while the town stays on version 40. The failed publish, not the success animation, is the lesson ([control and data planes](https://developers.cloudflare.com/durable-objects/best-practices/architecture-examples/#control-and-data-planes)).
- **`load-u5` The headline act:** Follow a client carrying yesterday's map. Show both that it reaches the new owner and that the old owner cannot still write ([Cloudflare's handoff guidance](https://developers.cloudflare.com/durable-objects/best-practices/architecture-examples/#pattern-place-by-load)).

## Five I would be ashamed to publish as written

- **`memory-u4` The Standby That Must Not Survive:** Losing RAM does not extinguish remote cue lamps ([object lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/)).
- **`meta-b5` Dead-man's-switch pinhole shutter:** Asynchronous cleanup is not a shutter release ([Workers RPC lifecycle](https://developers.cloudflare.com/workers/runtime-apis/rpc/lifecycle/)).
- **`kv-u3` A Hundred Thousand Blinking Wristbands:** A cached BPM value is not a phase clock ([Workers KV read API](https://developers.cloudflare.com/kv/api/read-key-value-pairs/)).
- **`stream-u3` Token-budget inference guillotine:** A consumer cannot zero out upstream work already in progress by canceling its reader ([ReadableStream example](https://developers.cloudflare.com/durable-objects/examples/readable-stream/)).
- **`ttl-u5` Self-wiping clinic intake clipboard:** Clearing an object's storage does not clear a shared screen or prove there are no other copies ([SQLite storage API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)).

One catalogue correction before art: its alarm scene says it deletes only sent keys, but the linked example shown during this review calls `deleteAll()` after the upstream `fetch()`. Teach snapshot-and-delete as an application change, not as the example's guarantee ([Cloudflare's alarm batching example](https://developers.cloudflare.com/durable-objects/examples/alarms-api/)).

# Durable Objects Lab

**Two remotes. One radio.** Turn either dial, then point one remote at another room. What needs its own address?

Download [index.html](./index.html) and open it in a browser. The entire lab works offline. No packages, accounts, audio streams or infrastructure are required.

1. **Radio** · Explore shared identity and independent rooms.
2. **Memory** · Evict the radio and discover what survives.
3. **Town** · Compare four sharding strategies on one workload. Change geography separately.
4. **Twin** · Set a target while the radio is offline and reconcile on reconnect.
5. **Mission** · Lose a reply, retry a job, replace a machine and reject an old result.

Open **Inspect the model** for implementation notes or **Event history** for the last twelve actions. The radio and memory share state. Other experiments are independent. Reload or reset to start over.

Everything is simulated in one tab. No real Cloudflare objects, hardware or agents are contacted. The counters are computed from the model, not measured network traffic.

Run `node test.mjs` with a recent Node release for model and scene checks. Browser testing is separate. See [the build plan](PLAN.md) for live experiments and acceptance criteria.

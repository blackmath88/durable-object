# What workerd processes did on one computer

Real workerd processes, recorded. No cloud account, no Docker. Everything listens on 127.0.0.1. Needs Node 25.

```sh
npm ci
node lab.mjs names      # 1, 2, 1, 3 across a restart
node lab.mjs crash      # three processes, the leading one is killed
node lab.mjs handover   # the same with a polite stop
node lab.mjs stale      # the leader sleeps past its lease and wakes up
node verify.mjs traces/crash.json traces/handover.json
node distill.mjs traces/crash.json > traces/crash.replay.json
node memory.mjs > traces/memory.replay.json   # a class field beside saved state
node turns.mjs > traces/turns.replay.json     # two calls started together, with and without a pause
node idle.mjs > traces/idle.runs.json         # how long an object may be left alone
node names.mjs > traces/names.replay.json     # two names, two files, before and after a restart
```

`bucket.mjs` is a small S3-like store for these tests. It isn't a product and checks no credentials. The full recordings stay local. The `*.replay.json` files are the parts a drawing needs. In the crash and handover files every moment names the raw events it comes from.

This shows processes on one computer, not separate machines, networks or clocks. About 20 seconds after a crash is what we measured with the default lease. It isn't a promise, and a machine that hangs or vanishes from the network can take longer. A request without an answer may or may not have been saved. The counter comes from Cloudflare's workerd repository, Apache 2.0, see `counter/NOTICE.md`. This lab is independent of Cloudflare.

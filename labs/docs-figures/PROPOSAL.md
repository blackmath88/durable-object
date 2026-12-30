# Draft: three small figures for the workerd documentation

Not sent. Achim decides whether, where and in which words it goes out. workerd asks for an issue or discussion before a change that isn't trivial, so this is written as a question, not as a pull request.

---

The documentation explains Durable Objects well in words. Your site can already turn an SVG with alt text into a themed figure, but no page uses it yet. I tried three, in your colours and line weight:

1. **When an instance fails** (`cluster.md`): leader, bucket, about 20 seconds without an answer, takeover at the next epoch.
2. **One class, two names** (`services/durable-objects.md`): alice and bob, two SQLite files, a restart.
3. **Two requests at the same time** (`services/durable-objects.md`): 1 and 2 with your counter, 1 and 1 if something else is awaited in between.

Would you like any of them? If only one, I'd suggest the first.

**What you'd maintain.** Three SVG files of about 7 KB, readable by hand. No script, no font, no motion, no build step.

**How you'd notice they are wrong.** I recorded the behaviour with real workerd processes (1.20261227.1) and a small test bucket on one computer. A script compares the figures with the recordings. You don't have to take it over.

**Reasons to say no.** The first shows an experimental feature that may change. The second repeats what the code says. The third shows a mistake your example doesn't make, and Kenton Varda explained the idea in 2021.

---

Two things I noticed on the way, both on 30 December 2026:

- `services/durable-objects.md` says that `renamedTo` "moves the objects". In my test the entry had to stay: without it the renamed class started at 0, with it the old count was back.
- `cluster.md` says that a request to a crashed leader "waits some seconds". On one computer it was closed within milliseconds, probably because the port refuses at once. A machine that vanishes from the network may well behave as described.

# Draft for workerd: two sentences and up to three figures

Not sent. Achim decides whether, where and in which words it goes out. workerd asks for an issue or discussion before a change that isn't trivial, so this is a question, not a pull request.

---

**Two sentences in the docs that I tripped over** (30 December 2026, workerd 1.20261227.1)

1. `services/durable-objects.md`: "`renamedTo` moves the objects to the new class". The objects stay under the old key, and the new class uses that key only while the entry is there. When I removed the entry, the renamed class started at 0. With the entry back, the old count was back too. Suggestion: *"The new class uses the storage of the old one while this entry is present. Keep the entry."*
2. `cluster.md`: "each one waits some seconds, and then workerd closes the connection". When the process was gone but its computer was still there, requests were closed within milliseconds. Suggestion: *"Requests for these objects fail during this time. Some fail at once, others after some seconds."*

**Figures.** Your docs can already turn an SVG with alt text into a themed figure, but no page uses it yet. I made three, each about 7 KB, with no script, font file, motion or new build step:

1. **One class, two names** (`services/durable-objects.md`): alice and bob, two database files, a restart. If you want only one, I'd take this.
2. **Two requests that overlap** (`services/durable-objects.md`): 1 and 2 with your counter, 1 and 1 if a timer is awaited between reading and writing.
3. **When an instance fails** (`cluster.md`): leader, bucket, about 20 seconds, takeover at the next epoch.

Would any of this help?

**What they are based on.** Recordings of real workerd processes and a small test bucket on one computer. Not separate machines, not a real bucket service. A script compares the numbers in the figures with the recordings. You don't need to take over the lab.

**Reasons to say no.** The first repeats what the example says in code. The second shows a mistake your example doesn't make, and Kenton Varda explained the idea in 2021. The third shows one run of an experimental feature, and a reader could take it for a promise.

---

Before sending: an expert review tried to break the figures with real workerd: writes cut off before and after saving, a slow bucket, two objects, a paused process. The drawn runs held. The review asked for the narrower wording used here.

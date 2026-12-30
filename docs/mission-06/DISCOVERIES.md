# What we found

Mission 06, 30 December 2026. Checked against Cloudflare's documentation of that day and workerd 1.20261227.1 (`33db745`). We ran everything here on a Mac mini. Each run is listed in [measurements.md](./evidence/measurements.md), the long reports are beside it.

## Worth discussing

**1. An object forgets without a crash.** After about ten quiet seconds the object left memory in our runs. Its temporary number started again at 1, the saved one went on. From 10 to 15 seconds it happened 12 times out of 12, up to 9 seconds never in 9. Cloudflare documents the same for its service: an object that can hibernate leaves memory after 10 seconds, any other after 70 to 140. Neither is a promise. → *What if it is saved?*

**2. A crash costs 20 seconds, a polite stop almost nothing.** We killed the process that led an object. Five times the next answer came after 17 to 20 seconds, when its lock had run out. Asked to stop, it handed the lock back and the next one answered after 42 to 44 milliseconds. In both cases the count went on, and the saved pieces that came back had exactly the sizes that were saved. → *What if the machine disappears?*

**3. "One at a time" is almost right.** Two people at once get 1 and 2. If the object waits for something outside between reading and writing, both get 1. Five of five. Two independent reviews named this as the most important picture missing from Cloudflare's examples. → *What if it waits in between?*

**4. Renaming has a trap.** The documentation says that renaming a class "moves the objects". They stay where they are, and the new class only finds them while the rename entry is in the configuration. Without it the count is 0, with it the old count is back. Nothing is lost, but it looks like it.

**5. Drawings beside code age overnight.** Cloudflare changed three of our 19 examples in the 24 hours before we checked. One change says the same as our audit: deleting the data doesn't end the object. `npm run test:drift` now compares our code lines with their text.

**6. workerd has a place for pictures and doesn't use it.** Its documentation turns an SVG with alt text into a figure in its own colours. No page has one.

## Same code, two places

| | Cloudflare's service | workerd on your own computer |
|---|---|---|
| Name leads to the same object | yes | yes, as long as the Worker keeps its own name too |
| Where it runs | Cloudflare chooses, you can hint | here, or in a cluster on the instance that answered first |
| Saved data | kept by Cloudflare | one SQLite file per object, or a bucket in a cluster |
| Class deleted in the configuration | data is deleted | files stay |
| Machine gone | handled by Cloudflare, details not documented | alone: nobody takes over. Cluster (experimental): another instance, after about 20 seconds |

Every cell with its source: [environments.md](./evidence/environments.md). The key-value calls in the counter are the object's own storage, not the separate Workers KV service.

## What changed our mind

- **A drawing of a crash became a recording.** We expected to need three machines. workerd's cluster mode runs on one Mac with a small test bucket.
- **Our own number was wrong.** We first reported a third of a second for the polite stop. A judge found that this was the pause between our questions. We ask every 10 milliseconds now.
- **The spectacular figure isn't the best offer.** The crash looks most impressive. An expert review showed that readers could take it for a promise. For the maintainers we now lead with two corrected sentences and the figure about names.
- **The opening needed no single picture.** Seven attempts to draw "both" as one scene failed or needed a legend. It worked when each line got its own small drawing.

## Left out, and why

- **The device studies** stay ideas. They aren't features of the platform. See [LEGACY-MAP.md](./LEGACY-MAP.md).
- **Facets**, small databases inside one object. The best next picture, but a second lesson.
- **A side-by-side of both environments on the page.** Useful for engineers, confusing for everyone else.
- **Cloudflare's own way of moving an object.** It isn't documented, so we don't draw it.

## Not known

- Whether a beginner understands the page. No human was asked. Model reviews are no substitute.
- How all this behaves with real separate machines, a real bucket service or a broken network.
- Whether maintainers want figures at all.

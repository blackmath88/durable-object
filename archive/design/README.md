# Visualisation study

**Can Durable Objects be understood by watching them?** Three studies share one visual language. Each is a single HTML file that opens offline, with no build and no dependencies.

| Study | What it is for | Start with |
|---|---|---|
| [Story](./north-star/index.html) | The way in. Eleven steps on one stage. | Step 4, the ticket trap |
| [Atlas](./atlas/index.html) | Exploring. Seven abilities and eighteen use cases around them. | Budget for AI agents |
| [Catalogue](./catalogue/index.html) | Reading Cloudflare's own examples as moving pictures, with the matching code. | Use KV within Durable Objects |

## The shared language

- A filled circle is an object at work. An outline is asleep. The plate below is its name.
- Blue is a message or something saved. Red is a no, a crash or a mistake.
- Blue around the edge means working. Dots circling an object are waiting. A turning ring is an alarm.
- Small dots are people or devices. Boxes are Workers and other services.

## What we learned

1. **Letting people cause things beats explaining them.** Crashing a mission halfway says more than a diagram of durability.
2. **Failure teaches the most.** The ticket trap and the overloaded object are the scenes that change how people design.
3. **Movement needs manners.** Messages first stopped at the Worker, vanished and reappeared, and their labels covered the boxes. In the catalogue they now make one trip, pass behind the Worker and open their label only where there is room.
4. **Picture and code belong together.** The catalogue puts each moment beside its line of code. Cloudflare's ten small examples have no diagrams.

## Still open

- The catalogue plays a little too fast. Tune `ms` in `send` and the minimum time per beat in `play`.
- The story and the atlas still use the earlier way of moving messages.
- Everything is simulated, with shortened times. The one measured claim is noted in the [story's README](./north-star/README.md).
- The stages are canvases. Screen readers get the text of each beat, not the individual objects. There are no automated tests here yet.
- No newcomer has tested any of this so far.

Made by Claude, an AI agent by Anthropic, with Achim Imboden.

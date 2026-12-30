# Design north star

**One object on one stage, and the picture never cuts away.** Open [index.html](./index.html) in a browser. It is a single file with no build and no dependencies, and it works offline.

This is a reference for how the lab should look, move and explain. It is a prototype, not a replacement for the lab.

## What to keep

- **One stage.** The same circle stays on screen and changes from step to step. In step 8 it shrinks into a field of about 1,500.
- **One idea per step.** A short title, two or three sentences and something to press.
- **The look carries the meaning.** Filled is awake, outlined is asleep. Blue is a message or something saved to disk. Red means something went wrong.
- **The visitor causes it.** Messages are dots you can follow, and one line says what just happened.
- **Failure is part of the story.** Objects can be crashed, oversold and overloaded.
- **Neutral interface.** System font, greys, pill controls, no decoration. Colour is reserved for meaning.

## The eleven steps

One object: meet it, a name, one at a time, the trap, memory and disk, sleep, an alarm.
Many objects: thousands, patterns (live room, broadcast, collect, mission), overload.
In practice: what deserves a name?

Use Next and Back, the arrow keys, or swipe the stage on a phone.

## What is simulated

Everything on the page is a model running in the browser. Timings are shortened and the overload numbers are illustrative. The one measured claim is the note in step 4. It comes from a separate local run on `workerd` 1.20260730.1 with 100 buyers and 10 seats, five runs per variant. That script is not in this folder.

## Known gaps

- The four patterns share one step and probably need a chapter each.
- The stage is a canvas. Screen readers get the step text and the status line, not the individual objects.
- There are no automated tests here yet.

## Credits

Colours, type sizes and control shapes follow [OpenAI's Apps SDK UI](https://github.com/openai/apps-sdk-ui) (MIT). No OpenAI components, fonts or logos are included. The approach also draws on [Sam Rose](https://samwho.dev/load-balancing/), [The Pudding](https://pudding.cool/process/scrollytelling-sticky/) and [Andrew Usher](https://andrewusher.dev/blog/building-realtime-dashboards-with-durable-objects). Patterns are simplified from [Cloudflare's architecture examples](https://developers.cloudflare.com/durable-objects/best-practices/architecture-examples/).

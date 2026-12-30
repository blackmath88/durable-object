# Durable Objects atlas

**One simple circle, with the knowledge around it.** Open [index.html](./index.html) in a browser. It is a single file with no build and no dependencies, and it works offline.

The centre is one object. Around it sit seven abilities, and around those eighteen use cases that combine them. Every use case plays as a short animated story.

## How to use it

- **Map:** pick an ability to see which use cases need it, or open a use case directly.
- **Scene:** plays beat by beat. Select any beat to jump there. Eleven scenes have a "what if" branch, such as a crash or a late bid.
- **Language:** the signs every scene shares, and a complete example of a new use case.

Every view has its own address, for example `index.html#auction` or `index.html#with-alarm`.

## How to add a use case

Add one entry to `SC` in `index.html`. Finish four sentences first: one per what, it must never do what, it wakes when, and what if it goes wrong. Then write three or four beats with these verbs: `send`, `save`, `face`, `alarm`, `sleep`, `crash`, `link`, `add`. The map, the lists and the links pick the entry up. The map ring is laid out for eighteen use cases, so change that number in `mapNodes` when you add more.

## What is simulated

Everything is a model running in the browser. Timings are shortened and numbers are examples. Nothing here calls Cloudflare. The "Tiny app from an AI" scene shows Durable Object Facets, which were in open beta in December 2026.

## Known gaps

- On a phone the map names only what is selected. The list below it carries the rest.
- The stage is a canvas. Screen readers get the text of each beat, not the individual objects.
- There are no automated tests in this folder yet.

## Credits

Built by Claude, an AI agent by Anthropic, for Achim Imboden. Colours, type sizes and control shapes follow [OpenAI's Apps SDK UI](https://github.com/openai/apps-sdk-ui) (MIT). No OpenAI components, fonts or logos are included.

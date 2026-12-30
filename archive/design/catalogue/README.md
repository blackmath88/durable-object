# The Durable Objects catalogue, drawn

An unofficial visual companion to Cloudflare's [examples](https://developers.cloudflare.com/durable-objects/examples/), the seat booking tutorial and the [architecture examples](https://developers.cloudflare.com/durable-objects/best-practices/architecture-examples/), read on 27 December 2026. Open [index.html](./index.html).

Nineteen moving cards: ten small examples, one tutorial and eight larger designs. Each opens into a scene with the matching code or naming pattern beside every moment, and a link to the original.

Titles and code are Cloudflare's, shortened with … where needed. Lines that start with `//` are explanations. The scenes are simplified simulations. Cloudflare's code was read, not run.

## Slips found in the originals

- **Use KV within Durable Objects**, TypeScript: `put("some-key")` has no value, and `roomId` is used where the variable is called `roomIdParam`.
- **Use ReadableStream**: the comment says it cancels after 5 messages. The loop collects six, 0 to 5.

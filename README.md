# Durable Objects

**A thing that remembers.** One page: the monolith, a three-line answer to "What is a Durable Object?", then 19 drawn examples with applications to try.

**[Open the page](https://durable-objects.bridge-work.ai)**, or download [index.html](index.html) and open it. It is a single file and works offline. Everything on it is simulated or replayed from recordings. No Cloudflare account is contacted.

## Where things are

| | |
|---|---|
| [`index.html`](index.html) | The page. Generated, so do not edit it by hand |
| [`preview/shallows/`](preview/shallows/) | Source of the cover, the definition and the 19 examples |
| [`preview/study07/`](preview/study07/) | Source of the applications, and the build that makes the single file |
| [`labs/`](labs/) | Recordings of real workerd processes and the drawings made from them |
| [`docs/`](docs/) | Mission notes, decisions and research |
| [`archive/`](archive/README.md) | The earlier lab, story, atlas and first prototype, still runnable |

## Build and test

```sh
npm ci && npm --prefix preview/study07 ci
npm run build    # rebuilds index.html
npm test         # builds, tests, and checks that index.html is current
```

`npm run deploy` builds and publishes the page to durable-objects.bridge-work.ai ([config](wrangler.jsonc)). It needs a Cloudflare login. Only the single file is uploaded. GitHub Pages also serves `main`.

Browser checks need `npx playwright install chromium --only-shell` once. Then run `npm run test:shallows`, `test:interruptions`, `test:parity` and `test:figures`. `npm run test:drift` goes online to compare the code lines with Cloudflare's docs.

`npm run archive` serves the earlier lab at http://127.0.0.1:4173. `npm run test:archive` runs its checks.

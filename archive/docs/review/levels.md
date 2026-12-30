# Learning path · review slice for #9

From this checkout, `npm start` opens a loopback server at http://127.0.0.1:4173/. Open the [first question](http://127.0.0.1:4173/#level-01), choose the next request and predict its result. If the external counter is unavailable, use the visible link to the existing [memory lab](http://127.0.0.1:4173/lab.html#memory). [Level 4](http://127.0.0.1:4173/#level-04) through level 10 work independently. Reset clears the current result. Each Run starts fresh.

Use Node 25.8.2 for the local runtime and test commands. With Chromium for Playwright installed, run the following from the root.

```sh
npm ci --ignore-scripts
npm test
npm run test:story
npm run test:browser
npm run test:living
npm run test:learn
```

## Optional counter

Levels 1–3 integrate a previously accepted standalone Worker. Its source, setup and Wrangler migration remain with the operator. It cannot be reconstructed from this public branch. To exercise the integration with a local copy, point the server at the approved TypeScript entry file. The adapter checks the specific SHA-256 in `counter.mjs` before stripping types. It accepts only two or three allowlisted route names via a same-origin POST from the 127.0.0.1 page. It never serves the source. Each run disposes its local Miniflare instance. Only one batch runs at once. No account or deployment is used.

```sh
export LESSON_COUNTER=/absolute/path/to/approved/counter/src/index.ts
npm run test:learn
npm start
```

The separate accepted fixture uses a COUNTERS binding and a SQLite-backed Counter migration. In that fixture run `npm ci --ignore-scripts`, `npm run typecheck` and `npm test` with port 8794 free. Wrangler 4.177.0 verified separate named counters, persisted state after a restart, 20 concurrent increments and fresh storage. These checks cover the storage implementation only. The on-page runtime uses Miniflare 4.20260730.0 with workerd 1.20260730.1.

## What actually runs

The first three levels show a shortened handler for request 2: the per-request variable, the named route, and a field next to stored state. After a run the page says whether the prediction held and why, derived from the chosen route and the actual reply. The listing is a sketch. Its field line is for comparison and does not run. Level 4 shows the whole eviction step, including the saved value it keeps. The rest call the existing browser engine directly in `src/learn.js`, with highlighted lines extracted from `dispatch` in `src/engine.js`. The animated lab links open the original studies separately.

| URL fragment | Source and scope | Observed result |
| --- | --- | --- |
| #level-01 | local stateless handler twice | 1, 1 |
| #level-02 | local named SQL counter twice | 1, 2 |
| #level-03 | local alpha, beta, alpha | 1, 1, 2. Changing beta to alpha gave 1, 2, 3 |
| #level-04 | memory · evict and read | Jazz restored, zero field changes |
| #level-05 | radio · second client read | Jazz at revision 1 |
| #level-06 | decide · shared seller | Ada reserved, Ben refused |
| #level-07 | permission · revoked write then read | denial, revision stays 1 |
| #level-08 | reply · retry same job | one recorded start of 042-01 |
| #level-09 | offline · inject older report | News retained, old report rejected |
| #level-10 | boundary · Kitchen, offline, Studio, reconnect, stale report | Jazz stays reported until News arrives. Old report refused |

The real counter stores each increment. Its output does not demonstrate a volatile class field or the exact getByName example. The seat and job analogies stand in for the speaker and preset exercises. The last example now pauses during a failed delivery. Choose Reconnect and challenge to retry delivery, reject the old report and compare both rooms. The room writes remain independent. No atomic recovery protocol is implied. The separate boundary lab retains its original nine inputs. Full self-contained Worker listings, the remaining runtime exercises and a learner study are outstanding. See Cloudflare’s [definition](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/) and [storage guidance](https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/).

## Review observations

Local Chromium ran all ten cold starts at 360, 768 and 1320 pixels with keyboard activation, reset, back and forward, reduced motion at 360, invalid route and origin checks, both with and without the optional counter. The domain suite passed 13 tests plus five prototype checks. Browser, story and living suites passed. The [epilogue](http://127.0.0.1:4173/#advanced) links the original illustrated hypotheses, atlas and catalogue. The initial reduced-motion unplug frame at #phone was byte-identical to the baseline PNGs at all three widths. Other animation frames were exercised through the existing suite without exhaustive pixel comparison. The original drawing helpers are exported for the static reading diagrams. Reading controls, text, narrow stage height and illustration labels changed only on the new path. The [comparison preview](https://review.durable-objects-03.pages.dev/) stays unchanged.

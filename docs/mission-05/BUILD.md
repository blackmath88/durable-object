# Mission 05 build plan

[Vision and script](README.md) · [Execution prompt](T3.md) · [Baseline review](../review/levels.md)

## 1. Freeze the comparison

Base is draft #10 at c081b46cce265af987caaa80870ae341134be5b5, stacked on #8. Check newer work before editing. Record SHA, routes, fixed screenshots, a short normal-motion sample and test results before the first change. Keep https://review.durable-objects-03.pages.dev/ and its project untouched. Use the existing native HTML, CSS and JS. No framework migration or new component library.

## 2. Complete a vertical slice

Treat opening.html as an editable isolated cover study. It draws the scene procedurally and keeps one bit in page memory. Its replay loop is temporary. Integrate into a separate story module. Replace the loop with the transition into Two things. Never imply the little square survives a reload. See the whole story in README.md.

Inspect index.html and src/entry.js. Give the bare root and new #intro-* hashes a distinct route family. Preserve #level-01 through #level-10, #advanced, #phone, #body, #swap, #button, #owners, #atlas, #code, #lab, #mission, #original, #north, #prototype and legacy lab redirects. Exercise direct loads, cross-family links, browser Back and Forward, refresh and offline caching. Update only tests that intentionally asserted the old empty route. Preserve their old lesson assertions via explicit hashes. Keep the existing drawing routines, studies and timing intact.

Use a stable low-resolution grid, nearest-neighbour scaling, seeded textures and a separate live layer. The silhouette must read against the sky at narrow and wide aspect ratios. No random per-frame grain. Keep control hit targets at least 44 CSS px. Use real DOM copy and buttons. Pause when hidden. Honour reduced motion immediately and during playback. Provide equivalent text and a still frame without any timed prerequisite.

## 3. Prove the lesson

Build deterministic, inspectable transitions for the eight beats, deriving visuals, values and explanations from the same events. First prove the read/read/write/write race and the atomic alternative. Test 4 → 5 twice with unchanged input, then 4 → 5 → 6 with shared saved state. Verify Kitchen, Studio, restart and permission examples. Limit work to the teaching path and integration. Use src/engine.js and src/learn.js where semantics match. Link to the existing exercises after the relevant beats and preserve an obvious way back.

Label browser simulations in context. For Show code distinguish executed source, explanatory sketches and real Worker output. Never substitute invented output on failure. Levels 1–3 depend on an optional operator-held Worker. Preserve the unavailable state and offer a working browser example. No private source, local APIs or runtime dependency in the public story. Do not change the pinned adapter. The public story must work with the network disabled after loading necessary assets.

## 4. Refine and verify

Use $refine-ui. If unavailable use this protocol. Fix font readiness, state, seed, scale and scroll. Render, inspect, change one thing and render again in each round. Keep comparisons and revert regressions.

- Composition at 360×820, 768×1024, 1320×900 and either side of actual breakpoints. Check title and action against the darkest and brightest frames. Ensure no collisions with long copy or at 200% zoom.
- Detail at natural size and enlarged. Check dither stability, edge alignment, line breaks, optical balance, contrast, keyboard focus and tappable controls.
- Interaction at normal speed and sampled start, midpoint and finish. Compare instant vs 180 vs 260 ms for the reveal. Reverse twice mid-transition. Try rapid Next, Back, Escape, reset, tab hiding and reduced motion. Preserve state, scroll and focus. Avoid orphan frames, duplicate events and canvas work behind the lab. Test touch and other browsers where available. Describe emulation accurately.

Follow docs/review/levels.md for Node 25.8.2 and Chromium. Run npm ci --ignore-scripts in a clean worktree, npm test, npm run test:story, npm run test:browser, npm run test:living and npm run test:learn. Add focused domain and Playwright tests for the new story, including the no-counter path. Check changed service worker scope, asset versions and stale reloads where applicable. Do a short newcomer check if available. Never claim owner acceptance from automation.

## 5. Ship an isolated review

Use existing authorised Cloudflare access on bruh. Inspect the account and Pages projects. Prefer a new Pages direct-upload project durable-objects-05-monolith with a non-production branch study-05. Reuse only a verified project dedicated to this mission. If unavailable use a unique new project name. Never deploy to the old project or change domains, production, DNS, billing or other infrastructure.

Build a clean static allowlist from the actual import graph. Review its inventory and scan for private material before upload. Exclude Git metadata, dotfiles, environment files, local adapters, docs, test fixtures, review evidence, original reference images, source maps and unneeded dependencies. Include all public modules and offline assets actually required. Check the installed Wrangler help before running the equivalent of:

    wrangler pages deploy "$PUBLIC_DIR" --project-name durable-objects-05-monolith --branch study-05

Use the returned deployment URL. Verify the root renders the correct cover, run the journey in a fresh browser, check preserved deep links, navigation, missing assets, network requests and console. Verify the original still opens the phone experiment. Report both links, deployed SHA, test results, remaining limitations and evidence. If authentication blocks publishing, preserve the verified bundle and give the precise remaining command. Never invent a URL.

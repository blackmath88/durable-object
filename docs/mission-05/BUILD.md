# Build plan · Mission 05 · The Shallows

Read the [owner direction](README.md) first. The deliverable is a cover, one illustrated definition and the existing catalogue. No new curriculum, private runtime, product shell or framework migration.

## Preserve the working version

- [Legacy deployment](https://review.durable-objects-03.pages.dev/) is PR #8 at [af7ff44](https://github.com/blackmath88/durable-object/tree/af7ff44eab78ce1b72a6c6b9b4847e24f5751639). Its root opens the phone. Its [#mission](https://review.durable-objects-03.pages.dev/#mission) uses the study mapping in src/living.js to open story.html#mission. Capture both before implementation. Do not overwrite this Pages project or alias.
- This branch also includes PR #10. Its root opens a different lesson. Preserve index.html, existing routes, study files, service worker and build behaviour. Put the new entry in a separate directory such as preview/shallows/ and stage it as the root of a separate static output. Keep that output independent of the old service worker and the private Worker.
- Record both baseline SHAs and the current head. Commit implementation on a separate branch. Avoid copying the entire old checkout into the new public bundle.

## Integrate in three passes

1. Extract the first study's composition into the new entry. Retain its seed, black front, right face, scale, silhouettes, restrained grain and reflections. Remove the other canvases, scene selector and replay-to-top loop. Preserve sharp pixels on resize. Pause motion offscreen or in hidden tabs. Honour Pause and changes to reduced motion. Use native vertical scrolling and a working anchor.
2. Read story.html and design/README.md. Reuse their neutral surfaces, system sans, typographic hierarchy, quiet controls, filled and sleeping circles, nameplates, thin connectors, message timing and blue state changes. Keep red for failures. Show the stage alongside the short copy at wide widths and stack on narrow screens. Skip the legacy chapter rail in the new opening. Run two increments on one local model and derive the diagram, visible count and text equivalent from those events. Replay resets once. Scroll reversal cannot enqueue more requests. Keep ornaments decorative, pointer-transparent and outside meaningful diagram marks.
3. Inspect design/catalogue/index.html, including its #counter route, SC entries, Play controls, hash handling and return behaviour. The legacy #code shortcut opens #kv directly. Use the full gallery here. Reuse the actual gallery and detail renderer. Prefer a small scoped adaptation of the existing HTML in the new output with a reproducible build and a check against upstream drift. Avoid global CSS collisions, duplicate IDs, trapped iframe scrolling and competing hash routers. Ensure deep links, Escape, Back, scroll and focus restoration work. Preserve source links and example-to-code correspondence. Do not imply the app executes Cloudflare code.

## Review and delivery

Use $refine-ui with motion review. Render before and after each pass at 360, 768 and 1440 px plus the breakpoint. Inspect composition, then type and pixel detail, then interaction. Compare instant and animated transitions at normal speed. Check pause, reduced motion, keyboard, touch emulation, zoom, interrupted scrolling, resizing and no layout jumps. No decorative overlay on text or diagram marks. Keep captures local. Confirm the dark cover flows into the existing light or dark system theme.

Run the existing checks from package.json in a clean worktree following [local setup](../../archive/docs/review/levels.md). Run npm test and the story, browser, living and learn suites. Add a focused browser check for the new page. Verify the illustrated result is 2 after replay, all 19 cards open, #counter plays, its source link works, Back restores the card, and Legacy version reaches the original. Check the console and static asset requests. Record unavailable checks honestly.

Open a draft PR against study/05-a-thing-that-remembers. Use only authorised bruh Cloudflare access and a separate, dedicated Pages preview project. Check ownership before reusing any project. Upload a reviewed static allowlist only. Exclude docs, private adapters, credentials, tests, local evidence and unrelated studies. No production changes, merges, DNS, billing or extra paid providers. Verify the new URL and the unchanged legacy root and #mission in fresh tabs. Report both URLs, PR, SHA, screenshots, tests, trade-offs and blockers. Never guess a preview URL.

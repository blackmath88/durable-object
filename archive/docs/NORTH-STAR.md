# One object, one stage

[story.html](../story.html) adapts [Claude's design reference at 5d0c706](https://github.com/blackmath88/durable-object/tree/5d0c7062ab3c74c194cd140d7d959abe3693d1ec/design/north-star). The original eleven sketches remain illustrative. The extra chapter, **The missing reply**, uses the executable Mission 02 simulation. All execution remains synthetic.

Open the downloaded file directly or run `npm start` and visit [the story](http://127.0.0.1:4173/story.html) or [the new chapter](http://127.0.0.1:4173/story.html#mission). Desktop chapter list, arrow keys, Back, Next and horizontal stage swipes follow the reference.

Retry after the lost response. Choose either to finish on bruh or to replace it with linuc. In the second path the old result is refused. Expand the event list to compare actual engine decisions. The dots illustrate messages. The engine commits on click, so animation timing cannot alter the outcome. Re-entering a chapter resets it.

## Maintenance

The offline HTML includes a copy generated from src/world.js and src/engine.js. Run `node sync-story.mjs --write` after changing either file and commit the refreshed HTML. Run `node sync-story.mjs` to detect drift. The packer expects the present two-module layout. Revisit it if the import graph grows. After installing the project's Playwright dependency and Chromium, run `node tests/story.js` alongside the original tests.

## Design credits

Retains the reference's system type, light and dark surfaces, filled and outlined objects, and blue message dots with red failures. Chapter numbers, cooler greys and a muted blue refine hierarchy. The original reference credits [OpenAI Apps SDK UI](https://github.com/openai/apps-sdk-ui) (MIT), [Sam Rose](https://samwho.dev/load-balancing/), [The Pudding](https://pudding.cool/process/scrollytelling-sticky/), [Andrew Usher](https://andrewusher.dev/blog/building-realtime-dashboards-with-durable-objects) and [Cloudflare architecture examples](https://developers.cloudflare.com/durable-objects/best-practices/architecture-examples/). No external assets are required.

# What Study 07 reuses

Read from source at `53174f6`. No visual check was made for this page.

| Part | Where | Use it for | Watch out |
|---|---|---|---|
| Drawing primitives | `Stage()` in `preview/shallows/src/catalogue.html` | Three kinds of node: a person (small grey dot), a box, an object (large circle). Black when awake, hollow when asleep, dashed red when crashed. Blue pips are stored, dark pips are in memory. | Drawn on canvas and centred by its own camera. Applications draw SVG beside it, so sizes and line widths must be matched by hand: links 1 px, object outlines 1.5 px, message dots about 11.5 px. |
| Message movement | `pos()` in the same file | A message eases in and out along a cosine curve and takes 620 ms, or 744 ms without a stop in between. | A labelled message grows from a dot into a plate. |
| Steps and playback | `play()`, `mark()` | `play(id, step, go)` jumps to a step by running everything before it unseen. That is how jumping equals playing. | `mark()` scrolls the right column to the active step. This is the one line that can pull a reader away from the gallery. |
| Pausing | `big.P`, `pause()`, `stop()` | `P.i` is the step, `P.play` says if it goes on. | `pause()` only takes effect after the current step. `stop()` clears the drawing, so returning means playing to the saved step again. |
| Addresses | `router.js` | One owner for the hash, Back, Escape, focus loop and the way back to the card. | Applications extend it. They never listen for Escape themselves. |
| Recorded experiments | `doors.js`, `figures/` | `mount(host, options)` returns play, showFinal and destroy. | Loaded with `import()`, which does not work from disk. |
| Colours and type | `:root` in the catalogue styles | `--ink`, `--inv`, `--mid`, `--ring`, `--sub`, `--blue`, `--red`, each for light and dark. | `--blue` belongs to messages. Selection uses the quieter blue from Neutral. |
| Reduced motion | `calm`, `settle()` | Runs a step to its end and draws it still. | The setting can change while the page is open. |

New in Study 07: the gallery rows, one event list per example that several applications read, and the build of the offline files. No framework and no second drawing engine.

## What the design references contribute

- **Neutral 05** (muted accent, quiet4): colour answers in 90 ms, marks settle in 130 ms, a press is felt at once. Its rule that only the one surface carrying the change may move is the reason text and rows stay still.
- **Plum 05**: the state changes first and the picture follows. Nothing waits for a movement, things that leave fade as a copy that can't be clicked, and a folder returns to the scroll position it was left at.

Both are references. None of their code is used here.

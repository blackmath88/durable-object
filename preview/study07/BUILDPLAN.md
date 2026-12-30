# Study 07 · Which part of the drawing can I play?

Build plan for [#15](https://github.com/blackmath88/durable-object/issues/15). Stacked on Study 06 at 0b302bf. This is a separate presentation prototype. The existing Cloudflare build stays intact.

Run from the repo root with Node 24 or later.

```sh
node preview/study07/build.mjs
node preview/study07/test.mjs
```

Serve preview/study07/dist as static files. Never commit dist. The builder calls the Study 06 build first, then checks each integration point before changing the copy. Move those hooks into the real router and catalogue when integrating the gallery.

## 1. Keep the opening

Retain the lagoon, fleck, three-line definition, 19 drawings, links to source and three recorded workerd paths. Read preview/shallows/src/{cover,transition,opening,router,doors}.js, styles.css, catalogue.html and the build script before editing. Keep the catalogue introduction quiet. The earlier four shortcuts and Drawing / Use it / Bend it tabs are superseded by the gallery below.

### Layout decision · right-column gallery

Use the standalone Shallows-Gallery.html study as the layout reference for [PR #16](https://github.com/blackmath88/durable-object/pull/16). This is the preferred direction for implementation. The branch currently contains the earlier tab prototype.

- **Reading order.** Keep the main drawing on the left. In the right column, put the Cloudflare explanation, steps, playback, source and any recorded experiment first. Follow them with **Where would I use this?** Keep technical notes available in a disclosure. Show code for the active step to limit vertical movement.
- **At rest.** Show two rows. Each has a small monochrome drawing with a blue detail, a short title, a one-line premise and a chevron. Make the whole row a button. Use hairline dividers. Use it and Bend it remain editorial labels inside the expanded content. Skip category tabs and filters.
- **When there is more.** Reveal additional ideas in place with a count and an option to show fewer. Test the counter with One place left and A turntable with no motor first, then The last GPU hour and A camera with 24 exposures. Keep the two-row default for all 19 entries.
- **On selection.** Open one row at a time. Fold the Cloudflare steps into a compact return control. Label the example Simulation or Concept. A simulation uses the existing stage and reveals its actions, outcome, optional logic and reset. A concept leaves the original drawing visible. Keep other rows accessible.
- **On return.** The selected row, return control or Escape restores the explanation before leaving the example. Restore the step, playback state, scroll position and keyboard focus. Preserve pilot state across row switches. Only reset on explicit request. Keep existing recorded routes and support direct links to individual ideas.
- **On phones.** Keep the stage above a scrollable reading column, with no horizontal carousel. Let captions wrap. Use native buttons, aria-expanded, visible focus and reduced-motion behaviour. Never auto-scroll someone away from the gallery as the explanation advances.

Deliver review builds as a single offline HTML file with styles, drawings, scripts and traces embedded. No GPT-hosted preview. Keep the full homepage reachable. Opening directly on the counter is fine for a focused layout study.

## 2. Style sources in order

- **The Shallows** owns page composition, the 800px breakpoint, system sans, light and dark surfaces, thin links, solid objects, hollow sleeping objects and bright blue travelling messages. Keep recorded workerd figures distinct. An application sketch is a simulation even if its code resembles the docs.
- **[Neutral 06 reference.ts](https://github.com/blackmath88/effect-ui-neutral/blob/acd015b81c3d1d153c3e1591d685faba627d3bfe/src/neutral/reference.ts)** selects Neutral 05, refined type, muted accent, quiet4 tempo. Follow the frozen [motion](https://github.com/blackmath88/effect-ui-neutral/blob/acd015b81c3d1d153c3e1591d685faba627d3bfe/reference/neutral-05/systems-graphics/public/studies/neutral/css/motion.css) and [accent](https://github.com/blackmath88/effect-ui-neutral/blob/acd015b81c3d1d153c3e1591d685faba627d3bfe/reference/neutral-05/systems-graphics/public/studies/neutral/css/accent.css) for the new controls. Use 90 ms state, 130 ms mark and release, immediate .975 press, muted selection line. Preserve the page font. Neutral’s Inter and its entire theme are outside this change.
- **[Plum 05 Desk.ts](https://github.com/blackmath88/effect-ui-plum/blob/9063c734aff8676b066226f19a364a01fcfaa8e1/plum-05/src/files/motion/Desk.ts)** informs continuity. Commit the action immediately. Only presentation may wait. On interruption, discard stale movement, keep the latest value and restore focus. Reduced motion renders the same outcome. These are design references. No direct Effect UI dependency is assumed.

## 3. Build in small passes

|Pass|What to build|Evidence to keep|
|---|---|---|
|A · Earlier prototype|19 pairs in ideas.js. Four local pilots with Use it and Bend it. The other 15 keep the existing drawing beside a text sketch.|19 keys match the catalogue. Check both treatments and reset.|
|A2 · Gallery integration|Replace the tabs and shortcuts with one reusable row component. Package the standalone HTML.|Check 19 pairs, the four-row counter, a concept, a simulation, Escape, focus restoration and no external runtime dependencies.|
|B · Counter first|Replace separate drawing and pilot clocks with one event list. Keep object identity, step, selected mode and play state independent. Render the last admission as the same blue dot arriving on a groove. Distinguish total taps from capacity if the record keeps running.|15 → tap → 16 → step 0. Switch views ten times without adding an event. Race two doors for one place. Reject the second request.|
|C · Sleeping City|Move the word from each phone into its socket attachment. Save only the room address in storage. Let a visitor close a line or evict the room separately.|Sleep retains all words. Disconnect removes one. Rejoining needs an explicit assignment.|
|D · Night Bus|Route pitch and note separately. Allow a player to give away control of just one parameter. Keep synthesis on the receiving device.|Disconnect a dial. The synth still plays. Make the last accepted change visible without audio.|
|E · Workshop|Use a session event log and a separate simulated executor. Replay a receipt and reject a late result from a replaced runner. Carry a take across devices in the camera variation.|Two observers see one completed job. Retrying a receipt cannot add an output.|
|F · Radio|Follow #5 through metadata, volatile memory, hibernation, permission checks and playback handoff. Carry one station through the whole story.|Replacing the speaker retains the station. The revoked remote cannot retune it.|

## 4. Sparring before expanding

Start with the four pilots. Give an independent critic the feature, ordinary use, proposed twist and exact action sequence. Ask for the strongest technical objection and a competing idea with a different physical interaction. Exchange the alternatives in random order with a separate judge model. Hide author names and reverse order on a second pass.

Judge prompt — “Predict the visible or audible consequence of one action. Name the Cloudflare behaviour responsible. Remove that behaviour. Does the trick survive? Flag any implied guarantee the code cannot support. Choose A, B or neither and give one concrete revision. Reject either option if two taps or a disconnect contradict its explanation.”

Record the pair, objections, both verdicts, code evidence and owner decision in the PR. Keep disagreements. A model vote cannot certify runtime behaviour. No independent judge run is claimed here.

First objections to test

- A local integer plays a record perfectly well. Make two independent players produce one ordered riff before claiming the advantage of a shared counter.
- A phone dropping a word is the strongest example. It teaches exactly which state belongs to the connection.
- Passing a pitch dial needs a real change in who can submit input. A label switch alone leaves this question open.
- A progress indicator cannot prove deduplication. Show both receipt IDs and the single accepted result.

## 5. Gate for promotion

Run the existing Shallows, parity and figure suites plus test.mjs. Add deterministic tests for stale events, reduced motion, rapid mode switches, back navigation, deep links and disposal. Check source contracts for light and dark tokens, focus order, live status, keyboard controls and mobile layout. Keep the access scope of any later multi-device trial separate. Use synthetic rooms with expiring invitations and an authorised join check. No device integration or Cloudflare deployment belongs to this prototype.

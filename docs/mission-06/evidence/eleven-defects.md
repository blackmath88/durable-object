# Shallows: interruption and accessibility audit

The audit targets commit `941e98aa03fc42413246cab18ab4b1efd486199d` of [blackmath88/durable-object](https://github.com/blackmath88/durable-object). The 11 retained findings are ordered by reader impact. Each has a Playwright regression, two baseline failures, two patched passes, and screenshots in `evidence.zip`. Source line numbers refer to the unpatched commit.

## Confirmed defects, worst first

| Test | Severity | Steps and observed failure | Expected behavior | Responsible source and evidence |
|---|---|---|---|---|
| 03 | High | Open `#counter`, focus **All examples**, and press Shift+Tab. Focus leaves the modal instead of cycling to the quiet question. Without a focused in-page control, pressing a key can act on browser chrome rather than the dialog. | Shift+Tab wraps to the last visible control; Tab wraps back. The patched test also checks the nested experiment's Details disclosure. | `preview/shallows/src/router.js:84–95`; `03-1.png`, `03-2.png` |
| 02 | High | Open `#seat/waiting`, `#memory/database`, or `#counter/machine` with normal motion. While **Pause** is visible, turn on reduced motion. All three are still playing afterward. | Stop the experiment and show a useful still without making the reader close and reopen it. | `preview/shallows/src/doors.js:51–57`, `preview/shallows/src/app.js:62–69`; `02-1.png`, `02-2.png` show Waiting |
| 01 | High | Open `#counter`, make `figures/machine.js` fail, and choose **What if the machine disappears?** Only the heading remains. The import rejection never becomes a message in the page. | Explain the load failure in the room and leave **Back to the example** usable. | `preview/shallows/src/doors.js:49–57`; `01-1.png`, `01-2.png` |
| 05 | High | Disable JavaScript and open `#catalogue`. The introduction promises examples, but the grid contains none. | List all 19 existing titles and summaries with links to their original documentation. The animations still require JavaScript. | `preview/shallows/build.mjs:130,213–219`; `05-1.png`, `05-2.png` |
| 11 | Medium | Open `#memory/database` with normal motion. As soon as playback starts, open another tab for 61 seconds, then return. In two native runs, the playhead went from 105 ms and 51 ms respectively to the 14,800 ms end on returning. | Resume near the point where the reader left off, rather than counting hidden time as watched time. | `preview/shallows/src/figures/database.js:342–359`; `11-1.png`, `11-2.png` and the native visibility log |
| 04 | Medium | Open `#memory/database` or `#counter/machine` with normal motion. Inspect the active live regions during playback. The same sentence is written to the figure's live node and to the outer room's live node. | Generate one live-region update for a changed sentence. This is a confirmed duplicate producer, not a claim that every screen reader speaks it twice. | `preview/shallows/src/doors.js:43,53–55`, `figures/database.js:330–334`, `figures/machine.js:1207,1307,1325–1328` under the same source directory; `04-1.png`, `04-2.png` show Database and the QA log includes its accessibility tree |
| 09 | Medium | Open `#memory/database` with reduced motion and print. The experiment is printed over the cover, including the cover title and navigation, because both the dialog and body are fixed. | Print the active experiment in document flow without the background page or modal navigation bleeding into it. | `preview/shallows/src/styles.css:45–51,381–384`, `preview/shallows/src/catalogue.html:23`; `09-print-original.png`, `after/09-print-fixed.png` are actual Chromium print renders |
| 10 | Medium | Enable forced colors and reduced motion, then open `#counter`. Compare the current step's dot with completed steps. The fills resolve to the same color and the shadow disappears. | Expose a visible marker for the current step that does not depend on author colors or box shadows. | `preview/shallows/src/catalogue.html:27–28`; `10-1.png`, `10-2.png` |
| 07 | Medium | Use a 360 × 900 viewport. Load the top, then scroll to 170 px above the explanation section's top. When the bridge fleck is visible and the first drawing is in view, click **Replay**. The first drawing plays with its first sender transparent. | Explicit Replay shows the sender immediately, without waiting for the scroll-linked bridge to land. | `preview/shallows/src/opening.js:349–353`, `preview/shallows/src/transition.js:31–40`; `07-1.png`, `07-2.png` |
| 08 | Low | Open `#counter/machine` and inspect the dialog's accessible name. It is just **Example**, both in the experiment and after returning to the counter example. | Name the dialog from the visible heading at each level, preserving the existing heading text. | `preview/shallows/src/catalogue.html:36`, `preview/shallows/build.mjs:138,289`, `preview/shallows/src/doors.js:43–48`; `08-1.png`, `08-2.png` |
| 06 | Low | Disable JavaScript and visit the cover and explanation. Pause and Replay are still actionable-looking and keyboard reachable, but do nothing. | Do not expose the animation controls until their handlers are available. | `preview/shallows/src/template.html:17,39`; `06-1-cover.png`, `06-1-opening.png`, plus second-run equivalents |

## Coverage and limits

| Area | Probe and result |
|---|---|
| Opening during scroll | Activated the cover arrow, interrupted the movement with wheel events in each direction, and replayed. The explanation still finished at count 2. The separate pre-landing Replay check found 07. |
| Loading and switching | Held the Machine module request, used Back, advanced from Counter to Memory, entered Database, then released Machine. No stale Machine mount and no loss of the active Database room were observed. Forced failure found 01. |
| Back, Forward and deep links | Repeated Back and Forward through two layers, closed to the correct offer and gallery card, and exercised direct `#counter`, `#counter/machine`, `#memory/database`, and `#seat/waiting` entry. No extra history defect was retained. |
| Focus | Verified close-to-offer and close-to-original-card with direct or gallery entry, Escape, **Back to the example**, and browser history. In Database, closing the recorded store with Escape restored focus to its button without closing the room. The existing suite also covers all 19 example closes. The distinct Tab boundary failure is 03. |
| Resizing and rotation | Resized Machine during playback through 320 × 740, 740 × 320, 640 × 450 and 320 × 225. The dialog room and document did not gain horizontal overflow. This simulated rotation by changing viewport dimensions, not device sensors. |
| Native zoom | Used Chromium's zoom shortcuts on the Database room. At 200%, the CSS viewport was 635 × 404 with device pixel ratio 2; at 400%, it was 317 × 202 with device pixel ratio 4. Neither the document nor the room gained horizontal overflow in this probe. |
| Text spacing and 320 px long text | Applied 1.5× line height, .12 em letter spacing, .16 em word spacing, and 2 em paragraph spacing at 320 px. Checked rendered text bounds in Machine, Database, and the Control example, including inline code. No crossing of the viewport's right edge was observed in those samples. |
| Motion and live regions | Changed reduced motion during each of the three recordings. Checked accessibility-tree order and names on the home page and in the Database room, and inspected live-node text in both Database and Machine. Tests found 02, 04 and 08. This did not measure synthesized speech or assistive technology timing. |
| Hidden tab for one minute | Used a real Chromium tab switch and logged `document.hidden` at entry and return. The Database playhead jumped to the end twice (11). With the patch, it was still at 44 ms when sampled two frames after returning from 61 seconds away. The headless regression uses a virtual minute with simulated visibility and suspended animation frames, and also checks that playback then progresses. |
| Forced colors and Windows high contrast | Chromium forced-colors emulation removed all step-dot distinctions in Counter (10). No Windows host or native screen reader was used. |
| Touch plus mouse | In one mobile Chromium context, tapped Seat, clicked its question with the mouse, tapped Back, and clicked All examples. The gallery regained focus on Seat. |
| No JavaScript | The explanation still supplied the original three lines and still drawings. The catalogue and controls failed as in 05 and 06. No animated fallback is claimed. |
| Print | Printed an actual A4 copy of the Database experiment from the baseline and patched builds. The baseline included the cover underneath the experiment; the patch removed it from the print layout (09). |
| Memory and frame time | Opened all 19 examples and three experiment rooms, twice. After forced GC, sampled JS heap was 3.62 MB before traversal, 5.38 MB after the first pass, and 5.53 MB after the second. DOM nodes were 354, 411, then 411; listener counts were 50, 63, then 63. At the same catalogue scroll position, median RAF interval was about 16.7 ms and sampled post-traversal p95 was at most 16.8 ms, with one interval around 50 ms in each sample. These short measurements show first-use growth and occasional stalls, not a demonstrated repeatable leak or sustained frame-rate defect. |
| Browser scope | Playwright drove cached Chromium 159.0.8154.6 for regressions and the repository suite. Installed headed Chromium 156.0.8078.48 supplied native zoom. Firefox and WebKit executables were absent, and their download hosts were outside the network budget. |

No taste items are included.

## Verify locally

Place the attachments outside the checkout or use absolute paths. From the pinned repository root:

```sh
npm ci
npm run build:shallows
REPEAT=2 node /path/to/repro.mjs          # baseline: the retained tests fail
git apply --check /path/to/fix.patch
git apply /path/to/fix.patch
npm run build:shallows
REPEAT=2 node /path/to/repro.mjs          # patched: all retained tests pass
npm run test:shallows
```

`repro.mjs` serves only loopback and blocks requests off that origin. It uses the repository's existing Playwright dependency. In the cloud sandbox, the pinned Playwright package expected a newer Chromium cache revision than the one installed, so a temporary browser-cache alias pointed it at the existing executable without modifying the dependency or downloading a browser. `BROWSER_EXE` can select an existing executable for `repro.mjs` directly.

All 72 existing Shallows checks passed on both the original and final builds. Applying `fix.patch` to a separate clean checkout produced a byte-identical build, and all 11 regressions also passed there using installed Chromium 156.0.8078.48.

# Give me a body · owner review

[Open the preview](https://review.durable-objects-03.pages.dev/) · [Phone](https://review.durable-objects-03.pages.dev/#phone) · [Radio](https://review.durable-objects-03.pages.dev/#body) · [Applications](https://review.durable-objects-03.pages.dev/#swap) · [Button](https://review.durable-objects-03.pages.dev/#button) · [Request nine](https://review.durable-objects-03.pages.dev/#owners) · [Atlas](https://review.durable-objects-03.pages.dev/#atlas) · [Code](https://review.durable-objects-03.pages.dev/#code) · [Lab](https://review.durable-objects-03.pages.dev/#lab)

## Two minutes

1. **0–25 seconds** · Unplug the remote, rewind as keyboard, then as the only player. Restore silently. Remove the equipment and watch the fill disappear while the name and saved mark stay.
2. **25–60 seconds** · Give Radio a speaker, display and dial. Play Harbour. Disconnect A and tune Pines. Offer the screen as a speaker. Bind B, deliver the old report, then press Play. Open Evidence before receiving the report.
3. **60–80 seconds** · Keep the body. Turn the dial for Synth, Clock and Departures. Return to Radio. Look for Pines and a silent speaker.
4. **80–100 seconds** · Hold the red circle for a second and release after reassignment. Rewind with checks. Try the old gesture and a fresh press without authority. Grant the booth permission and try again.
5. **100–120 seconds** · Predict request nine twice. Look for the same speaker and four owners both times. Open Evidence and compare the observe events.

## Inputs and preservation

The clean integration base was PR #3 at 5ab49b35ab37aed2b2cc5f064db52c47e2563b64, including #1 at 96a6aa406dd11f5dea2fad786d61d6fd6cb70930. All six PRs were open. No additional worktrees or repository AGENTS.md were present. Main was e4b8182343919a6800afabc5d6b5efd7daa504bb. Research came by path from #7 at ef78d42560f7eff4e0497e4e6bba57ec670f2499, preserving lab-only notes. Issue #5 and the device note at 10747c1ae9c581deba112e2aa5ccbf4eb80829b7 informed the output model. The linked AirPlay experiment still required a sender.

The complete design directory came once from #6 at 895dddea26afc13e2ce13f3b5b7c4dec20142d98, including #2 at 5d0c7062ab3c74c194cd140d7d959abe3693d1ec and #4 at c58926ee253c19b8d05cc23fb1e7d69a9d02ad3c. Git diff against #6 was empty for design. All three deployed HTML responses also compared byte-for-byte. The original lab moved to lab.html. Legacy hashes redirect there. The standalone Mission still embeds its shared engine via sync-story.mjs.

## Rendered review

Chromium at 800 CSS pixels high. Open the files at native size. The original directory includes the Atlas and catalogue as well. The studies were exercised with Send a message, Budget for AI agents and Use KV within Durable Objects.

| Width | Claude | PR #3 | Opening | Swap | Rejected report | Rooms | Speakers |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 360 | [Original](original/claude-360.png) | [Mission](original/mission-360.png) | [Phone](pass3/phone-360.png) | [Dial](pass3/body-360.png) | [A](pass3/refusal-360.png) | [Ada & Ben](pass3/room-360.png) | [Cleo & Dan](pass3/speaker-360.png) |
| 768 | [Original](original/claude-768.png) | [Mission](original/mission-768.png) | [Phone](pass3/phone-768.png) | [Dial](pass3/body-768.png) | [A](pass3/refusal-768.png) | [Ada & Ben](pass3/room-768.png) | [Cleo & Dan](pass3/speaker-768.png) |
| 1280 | [Original](original/claude-1280.png) | [Mission](original/mission-1280.png) | [Phone](pass3/phone-1280.png) | [Dial](pass3/body-1280.png) | [A](pass3/refusal-1280.png) | [Ada & Ben](pass3/room-1280.png) | [Cleo & Dan](pass3/speaker-1280.png) |

- **Composition** · [First phone](pass1/phone-360.png) and [desktop](pass1/phone-1280.png) showed a mobile gap above the question and outsized desktop labels. Capping the SVG width at 560 and top-aligning mobile copy brought the lesson closer to Claude’s rhythm. The centre circle is smaller to accommodate two devices.
- **Motion** · At [260 ms](pass2/unplug-360.png) the role and unplug label overlapped. Retire the role immediately and fade just the handset. [Same instant after the change](pass3/unplug-360.png). The saved mark remains on [sleep](pass3/asleep-360.png). Pause freezes the loop. Reduced motion goes straight to the outcome. The ninth request follows a single path under the Worker.
- **Touch and access** · [The swap at 360](pass3/body-360.png) keeps the device drawing stable and has separate step controls. A keyboard reversal test caught focus going to the newly selected role instead of Unplug. Focus now follows the primary action. Short screens can scroll. The compact chapter selector replaces the left column.

## Verification and limits

- npm test passed 13 domain and five prototype checks. node sync-story.mjs, npm run test:story and npm run test:browser passed, including both Mission outcomes and the eight existing experiments at 360 and 1280.
- npm run test:living passed locally and with REMOTE=https://review.durable-objects-03.pages.dev/ at 360, 768 and 1280. It checks all three roles, silent restore, both swaps, delayed report and Stop, held and stepped button, refusal without authority, fresh success, both audiences, Atlas cases, Back, replay, offline reload and Code return. No console or page errors in those runs.
- node tests/layout.js passed at 360, 699, 700, 701, 768, 1079, 1080, 1081 and 1280. It exercises touch on the knob, pause, replay, dark appearance, enlarged body text, keyboard focus and rapid Back. node tests/capture.js pass3 regenerates final images.
- node public.mjs produces a fresh temporary directory of 20 public files. Cloudflare Pages project durable-objects-03 uses preview branch review. Deployment 40f4bc4c serves the application at 13bb384. Later review-only changes do not affect the public files. The first hostname handshake failed while TLS was being set up. Both preview hosts subsequently served HTTPS. No existing project, production branch, account configuration or hardware was changed.
- The diagram runs locally and silently. The visual player, grant clocks, schedule, shutter and train services are fictional. Settings persist within replay history in this tab. Deep links prepare scenes. Offline reload requires an initial successful service worker installation. External source links need internet. Original studies keep their own controls, pacing and canvas accessibility limitations. Code offers related examples, not an exact mapping of the new simulator.
- Tests used emulated Chromium viewports and input. No physical handset, Blackbird, screen reader or newcomer evaluation has been completed. A passing trace cannot establish understanding.

**Mission 04** · Give a newcomer a shared presentation remote. Ask them to predict the audience when the remote moves rooms, then choose between moving a presentation and forking it. Record their explanation before revealing the trace. Use the result to decide which transition needs more work.

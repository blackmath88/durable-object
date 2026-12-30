# A machine disappears, the count doesn’t

The figure follows alice through two recordings from three real workerd processes and a test object store on one computer. It is an independent lab illustration, not a demonstration of three physical hosts or an official Cloudflare figure. The two durations measure from the signal to the first successful read, not from process exit to election or service readiness.

## Open and verify

- **machine.html:** Open directly from disk or serve as a static file. There are no dependencies or resource requests. The default is a still storyboard when reduced motion is enabled, with manual stepping available. On a browser without JavaScript, the page shows both storyboards.
- **machine.tgz:** The same HTML, a plain iframe example, exact replay inputs, drawing and player sources, build, proof and Chromium test runner. Extract into a directory and run the commands below. The iframe isolates styles; in a narrow article, either give it room for the expanded details or leave it scrollable as in the example. There is no parent-page script or automatic resize handshake.
- **stills.tgz:** Editable SVG and PNG composition study, the 320/400/760 px render matrix in light and dark, script-disabled stills, frames captured during normal playback, and a text-masked audit. The masked audit hides prose and labels but keeps the counter numerals.

```sh
node prove.mjs                      # verify the distributed HTML before rebuilding it
node build.mjs && node prove.mjs    # reproduce and recheck
CHROME=/path/to/chromium node browser-test.mjs
CHROME=/path/to/chromium node browser-test.mjs --stills --timing
```

In the figure, use Play/Pause, Prev/Next or the timeline. On the focused timeline, arrow keys step by one replay moment, Page Up/Down by ten, and Home/End go to the ends. Pick Details to see the epoch, observed bucket operations and currently selected replay record. “Read the recording” exposes all moments as text.

## Composition study

- **The fixed shelf (selected):** Three outlined slots are processes, not dormant copies. The camera, client and bucket stay put. The old process's slot loses its object; the successor is outlined on claim, filled after the next leader-record write, and shows the count only on the successful read. The bucket remains outside the process slots.
- **The reply receipt (rejected):** It makes the missing reply and return of 3 legible immediately. The disappearing process is too easy to miss, and the strip of blue marks looks like part of the receipt rather than independent storage.
- **The process lanes (rejected):** A maintainer can locate observations quickly, but repeated object glyphs suggest simultaneous copies. Lane lines also make the figure look like a network diagram. At a narrow article width, labels would compete with the blank interval.

## Timing and the final change

| Recording | Signal to first successful read | Same span on screen | Full playback |
|---|---:|---:|---:|
| Killed | 20.033 s | 15.50 s | 28.40 s |
| Asked to stop | 0.325 s | 0.96 s | 20.00 s |

These are different clocks. The timeline thumb follows display time; the numeric clock shows the most recent recorded timestamp. Dense bursts are spread far enough to distinguish operations with identical timestamps. Most of the crash probe run is compressed proportionally to recorded spacing, with a small index-based component to keep co-timed moments individually selectable. Dead air is held; no additional request or count is fabricated. Both replays really include another add returning 5, so it remains as a coda. On polite stop, release at 14 ms and the old process's exit at 5,027 ms are separate; the red span is not the lifetime of that process.

The weakest part of the timed draft was the line from the client to its request's entry process. A stranger might read the line as pointing to the owner, particularly when B was running alice but the client received 3 via C. The final default view keeps just the client's message and failure marks, and the expert view explains the line as ingress. I also put elapsed recorded time beside the empty stage, so the hold reads as waiting rather than a paused player. With the labels masked, the filled counter leaves B, all slots are empty while the bucket keeps its three marks, and the counter reappears in another slot at 3 before advancing to 4. That is a self-review of the images, not evidence from a newcomer study.

## What the recording does and does not prove

The checked-in [crash replay](https://github.com/blackmath88/durable-object/blob/c44e102970c86ea15f46fa814979c22e8c5394e3/labs/workerd-cluster/traces/crash.replay.json) and [handover replay](https://github.com/blackmath88/durable-object/blob/c44e102970c86ea15f46fa814979c22e8c5394e3/labs/workerd-cluster/traces/handover.replay.json) are the inputs. The [distiller](https://github.com/blackmath88/durable-object/blob/c44e102970c86ea15f46fa814979c22e8c5394e3/labs/workerd-cluster/distill.mjs) preserves raw event IDs but not the full traffic or response payloads; the [lab README](https://github.com/blackmath88/durable-object/blob/c44e102970c86ea15f46fa814979c22e8c5394e3/labs/workerd-cluster/README.md) describes the setup and scope. No new workerd experiment was run for this figure.

- **Leader and lease:** The crash has B exiting while epoch 1 still names B, then C claiming epoch 2 after the old lease expiry. In the handover, B explicitly releases the record and A claims epoch 2 before that original expiry. The visible expiry is for the old lease, not a live countdown for each process. No voting, interprocess routing, or networking topology is drawn.
- **Acknowledgement:** The add sequence pairs the observed bucket commit, the active leader's later read of the leader record, and the client reply. Separate ingress reads do not count as the acknowledgement check. The recovery read has its own raw moment; the acknowledgement panel then shows the last add, not a claim that the read repeated that chain. A bucket read in the distilled replay does not expose the record body or the full fencing protocol.
- **Restoration:** The restored sizes and order are 407, 125, 125 B in both runs. The mark on each observed save denotes the matching read-back position and size, not a hash comparison. Distilled moments omit object keys and payloads; the [upstream raw-trace verifier](https://github.com/blackmath88/durable-object/blob/c44e102970c86ea15f46fa814979c22e8c5394e3/labs/workerd-cluster/verify.mjs) checks old-epoch reads and the separate new-epoch snapshot against the full logs. The 307 B snapshot is an outline, not another commit. The shelf tracks observed operations, not current bucket contents.
- **Limits:** The 20.033 s and 0.325 s are measured with discrete probes in these runs, not guarantees of continuous unreachability or failover SLAs. The counter survived this recorded interruption; this says nothing about unacknowledged writes, unrelated state, production storage, or hosting across separate machines.

## Verification scope

- The Node proof checks pinned replay bytes, the embedded arrays, acknowledgement ordering for all ten adds across both recordings, epoch and expiry/release ordering, count and restore continuity, projection invariants, and a reproducible HTML build. It explicitly verifies that removing a moment or changing a count fails for each embedded run.
- Local Chromium opened the standalone file and served it on loopback in a plain article at 320, 400, and 760 px, in both color schemes. It compared SVG, caption, timestamp and expert DOM at every one of the 462 moments, playing them forward through the actual animation callback and then scrubbing them backward through the range input. Separate checks exercised real pointer drag, trusted keyboard events, accessible slider and button names, the live region, and the full transcript. It also checked the reduced-motion still-to-step path and both storyboards with scripting blocked, and monitored console and resource requests.
- The normal-speed pass used Chromium's actual animation clock, not the controlled clock used for exhaustive frame comparison. The final review was done from frames captured on that pass and the text-masked views. No human usability study, assistive-technology listening session, or non-Chromium browser test was performed.

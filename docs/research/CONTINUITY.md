# What should follow you to the next machine?

27 December 2026 · [Field guide](FIELD-GUIDE.md) · [Scenario fixtures](CONTINUITY-CASES.json) · [Device discussion](https://github.com/blackmath88/durable-object/issues/5)

**Pick up the phone. Does the music stop?** If the phone is a radio remote, the programme should keep playing. If it is holding a chord, those notes should stop. If it is the only audio engine, the sound disappears. The same disconnected icon can describe all three situations.

This is a proposal for the existing lab. The examples below use synthetic data. The companion JSON describes expected observations for future tests. It contains no hardware measurements, production logs or new runtime capabilities.

## The next story beat

Leave the circle in place. Label it **Evening set**. Connect a phone and a player. Let the visitor press one button, **Unplug the phone**. First run it as a remote. Rewind and give the very same phone the keyboard role. Finally make it the player. Keep the song, people and disconnect time fixed. Ask what the circle can recover before revealing the outcome.

| Phone's role | What should stop | What should continue | What the next phone gets |
|---|---|---|---|
| Remote | Its ability to send commands on the closed connection | Playback on the independent player while its current session remains valid | A fresh snapshot after authorisation |
| Keyboard | Notes and sustain owned by that connection | The host's loop and everyone else's notes | Saved sound settings after admission, with no held notes |
| Only player | Locally generated audio | The saved arrangement remains available | A silent set awaiting an explicit start |

The central circle represents the logical set. A host plays the sound. The circle never claims that audio is audible merely because it received a command. Mark the host's last report as stale when contact is lost. Only the simulator cutaway can reveal unreported physical state.

## Four applications of the same question

### 1 · The borrowed instrument

**Start.** A loop plays on a host. A guest adjusts the filter to 720 Hz and sustains a chord. A second guest is playing a different part.

**Change.** Disconnect the first guest. Admit another phone to the vacant part. Deliver an old control message from the first phone.

**Evidence.** The first guest's notes end, the loop and second part continue, and the new guest sees 720 Hz. The old message fails without a parameter change. Save, close every window and reload. The sound settings return. Nobody is playing or admitted.

Keep separate identities for the rack, the saved part, the current performance and the temporary right to control a part. The local audio host owns timing. A durable coordinator can remember the arrangement and arbitrate grants without carrying every audio sample. A remembered seat can help someone ask to return. It cannot approve its own return.

### 2 · The radio with a removable face

**Start.** The receiver is playing through a separate sender. Remove the display. Connect another authorised panel. Its first operation reads state without sending Play.

**Change.** Turn off the sender instead. Compare the remote's last report with the actual output. Now press local Stop and deliver an older queued Play. The old request must lose. On restart, restore the chosen station silently.

**Evidence.** Show a durable preference, a bounded playback request, an observation and its age. Keep the logical ID stable across room changes. Replacing hardware advances the binding generation. Reports from a retired unit cannot reclaim control. If gain is fixed, say so and omit the slider.

**Three independent questions.** Can the panel send commands over an existing network? Can the socket power the handset adequately? Can both endpoints negotiate a data connection? A charging symbol answers none of these completely. A control link also says nothing about whether the receiver can decode audio without a sender. The lab should expose these distinctions without touching a real device.

### 3 · The travelling display

**Start.** A small display shows a station. Give the same screen a timer role, then a small creature whose age and name belong to a persistent record. Move the display to another computer. A cable supplies a connection. An authenticated companion or explicit pairing identifies a host.

**Change.** Replace the display with a simpler one. It can draw text but cannot animate. Keep the creature's history and show its name. Reject a late report from the old screen. Do not claim an animation was shown.

| Change | What the existing device must already support |
|---|---|
| New settings | A supported brightness, label or station parameter |
| New composition | A renderer for a bounded set of layouts and actions |
| New behaviour | An interpreter for validated rules with resource limits |
| New driver | A compatible local driver or a separate firmware update |

This turns the cloud-firmware metaphor into a test. Can the same local build perform a new role using only capabilities it already had? A new role can be provisioned without a new physical device. A missing driver cannot be supplied by renaming an object.

### 4 · The project of Theseus

Start with a question, before there is a repository or an agent. Accept a decision using document revision 1. Publish revision 2, save a code checkpoint, then edit again locally. Disconnect the machine. Open the project elsewhere using another model and another interface.

**Expected.** The accepted decision still opens its original evidence and indicates a newer revision exists. Only the verified checkpoint can be restored. The later local edits remain unknown. When the first computer returns, offer a comparison before accepting its work. Remove every model provider. Decisions and their sources should remain readable and exportable.

Use a project as the first candidate for a stable owner. Keep a separately addressable execution attempt only when it needs its own retry, access or lifetime rules. A conversation, repository and checkout can have different sources of truth. The existing [missing reply experiment](https://github.com/blackmath88/durable-object/pull/3) explains one execution. This case asks what makes the larger project continuous after that execution ends.

## Design the contract from both ends

Start with what a person can ask and what a device can prove. Then decide what the deployment must supply. One operation definition can inform a simulated control, an application client, a device adapter and a restricted AI tool. The exposed operations and authority differ by caller.

| Operation | Who decides | Evidence required |
|---|---|---|
| Read snapshot | Authorised reader | Desired revision, last report, freshness and capability list |
| Choose station | Current editor | Expected revision matched and preference saved |
| Play once | Granted controller and local player | Unique request ID, unexpired grant, current binding and no newer stop |
| Stop locally | Physical operator | Local stop wins immediately, invalidating older queued attempts |
| Report output | Authenticated current device | Current generation, valid revision and observation time |

Deploy the supported class and bindings once. Address logical instances at runtime. Admit a physical device through a distinct pairing step. Replacing an instrument should require neither a new cloud deployment nor inheritance of the previous controller's credentials.

## Fit the existing visual work

Use the [combined visual study in PR #6](https://github.com/blackmath88/durable-object/blob/895dddea26afc13e2ce13f3b5b7c4dec20142d98/design/README.md) alongside [PR #3's executable lesson](https://github.com/blackmath88/durable-object/pull/3). They are separate branches.

- **Story** — let the visitor unplug the phone. Keep the circle fixed. Move only the affected links and show a single outcome. Rewind without issuing external actions.
- **Atlas** — select the capability that mattered. Show the same scenario through storage, a live connection and a grant. A case can use several capabilities.
- **Catalogue** — pair each visible change with the exact event that justified it. Show source code only when it matches that implementation. Label authored illustrations separately from executed simulation events.

Carry the catalogue's continuous message path into the other views. Let a reader step manually, open labels away from objects and inspect a text equivalent of the last transition. A packet can pass behind a Worker. It must end where delivery failed.

## Adoption order

1. Attach the three phone roles to the existing radio and offline experience. Compare with the same disconnect action. Keep clock policy independent of connection policy.
2. Extend the physical pixel with a replacement and missing-capability case. Reuse [the original lost-report fixtures](APPLICATION-SCENARIOS.json).
3. Extend the missing-reply lesson with the project checkpoint case. Reuse [the history fork](HISTORY-EXPERIMENTS.md) to compare competing outcomes.
4. Ask a newcomer which state belongs to the person, the temporary connection and the shared object. Collect an explanation before introducing the next abstraction.

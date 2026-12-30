# What if the Durable Object is the radio?

Project knowledge · 27 December 2026 · Working hypothesis

## Why I keep coming back to Durable Objects

What fascinates me is that a device can have a life while its physical body is switched off. I can address it, change its behaviour, give it a schedule, and ask what it last observed. When the hardware comes back, it can pick up the parts that still make sense. How little application software does the hardware need to carry?

I want to tinker with the original AirPort Express as deeply as possible. Keeping a computer running next to it defeats the point of this experiment. My practical test is whether I can change what comes out of the original jack by changing a cloud program while leaving the installed device software untouched.

## How the question changed

1. **Two remotes, one radio.** The [offline lab](./README.md) asks what deserves its own address. Two people can share a station and a revision. An object can be evicted and recover persisted state.
2. **One physical radio.** The Twin scene separates a requested change from the last observation. The hardware can disappear while the record remains available.
3. **The detour through Linuc.** We heard GDS.FM through the A1392. Linuc fetched, decoded and sent the audio. [DR03a](https://github.com/blackmath88/radioplayer_gds.fm/pull/9) then gave the sender a local controller, persistent station selection and reconnect behaviour. Its new adapter was tested offline. Even a perfect live run would still require a sender.
4. **The inversion.** Give the logical radio the application behaviour. Treat the physical unit as a replaceable executor with capabilities it can prove. Ask what the AirPort can do with the other computers powered off.
5. **Invert the tooling too.** Since we own the new interface, define observable operations and failure semantics first. Derive infrastructure, client and AI interfaces from the same definitions wherever their meanings overlap.

The word “firmware” is a metaphor here. A Durable Object has stable identity and durable storage. It can sleep. Its JavaScript heap, timers and open connections are not the durable part. A network outage cannot be allowed to remove physical stop or gain limits.

## Three things to keep separate

| Concept | Example | Survives |
|---|---|---|
| Logical device | radio/living-room, catalogue, schedule, revision | Hardware replacement |
| Physical binding | Authorised unit, generation, verified capabilities | Reconnect of the same unit, until revoked |
| Playback session | One bounded play request, lease and observed output | Controller disconnect only while valid |

In the existing lab, a room identifies a radio. Try moving that radio to another room. Does its history travel with it? If yes, assign the logical radio its own stable ID and treat room as a changeable assignment. Rebinding hardware advances the generation. Late reports from the previous unit cannot reclaim ownership.

## The smallest useful implementation

- **Alchemy** deploys the Worker, Durable Object namespace and bindings. A custom provider is optional for a durable registration or policy with a stable ID, observable state and safe removal. Removing registration revokes authority. It never wipes hardware.
- **The Durable Object** persists policy, station and revision. It resolves schedules, validates requests, deduplicates commands and records observations. Use an alarm for a future action. Never infer that a requested action happened.
- **The local runtime** authenticates outbound, reports capabilities, handles time-sensitive media, enforces limits and reconnects. Prefer a direct station-to-device audio path. A separate media service could simplify codecs later. The object need not carry continuous audio.
- **The AI interface** offers selected typed tools. A model can propose a station by catalogue ID. Authenticated application code supplies device identity and authority. The model never supplies arbitrary network targets or shell commands.

## A contract designed from both ends

| Primitive | Semantics | Appropriate interface |
|---|---|---|
| getSnapshot | Return desired, reported, revision, generation and last observation time | Typed query and read tool |
| setPreferredStation | Store a validated station ID at an expected revision, silently | Durable preference |
| playOnce | Bind one request ID to a generation, deadline and local stop sequence | Explicit runtime command |
| stop | Silence locally first, invalidate outstanding play requests and report | Physical action and runtime command |
| reportState | Record authenticated observations from the current binding only | Device-only protocol |

These are proposed operations. The AirPort has not demonstrated them. Keep a small versioned schema for each operation with input, output, typed errors, required capability, authorisation, retry rules and evidence. Generate Effect clients, simulator fixtures and a restricted JSON Schema tool list. Keep provider lifecycle code and physical safety checks explicit. A repeated deployment must never start music.

**Failure trace.** A play request is delayed. Someone stops the radio locally. The executor advances its stop sequence before acknowledging. The old request arrives with the previous sequence and is rejected, even if its deadline is still valid. After a reboot require a fresh session handshake. Retain the station, boot silent.

## Two directions for the AirPort

**From the hardware up.** Preserve Apple's boot process, OS, drivers, network and audio services wherever possible. Community work on the A1392 K31 running 7.8.1 reports live LED control, ACP management research, custom C execution and a replacement Wi-Fi supplicant. Its automatic-start image is described as built and unflashed. An installed file, a running process, a process that returns after power loss and a process that can use the audio output are four separate claims.

**From the application down.** Reduce the radio to its smallest missing capability. Can an existing service fetch a stream by URL? If so, delegate the media path. Otherwise can a local application feed decoded samples into a supported output? A DAC on the board proves neither. Keep the host adapter as the comparison case.

## Evidence ladder

1. In the offline lab, change a radio from manual selection to a scheduled station using the same simulated executor. Show a stale command losing to local stop and a replaced unit losing authority.
2. Find evidence for an accessible audio service or local PCM interface on this exact model and firmware. Document ownership, release, formats and recovery. If none is available, label the path unresolved.
3. Only with a verified reversible execution path and separate bench approval, test one quiet second of locally generated sound with external senders off. Confirm silence afterwards and normal stock playback after cleanup.
4. Prove direct station playback without Linuc. Separately establish safe startup after power loss and a recovery path. A manually started program can pass the first test and fail the second.
5. Change cloud behaviour from a manual radio to a scheduled bulletin using the identical local build. Demonstrate that the physical unit stays silent after an expired request. Record which machines, if any, still had to stay on.

A companion processor would answer a different research question. Keep its results separate from native A1392 execution.

## Reading and evidence

- [Lab roadmap](./PLAN.md) and [radio audio feasibility](https://github.com/blackmath88/radioplayer_gds.fm/blob/6dc9c8a1ccb555cee5583c2a9111e2127423d3e7/docs/airport-radio/AUDIO-FEASIBILITY.md)
- [A1392 community research](https://github.com/TDSOJohn/airport-express-tools) and [model-specific hardware evidence](https://github.com/blackmath88/radioplayer_gds.fm/blob/6dc9c8a1ccb555cee5583c2a9111e2127423d3e7/docs/airport-radio/HARDWARE.md)
- [Durable Object identity and lifecycle](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/)
- [Alchemy providers](https://alchemy.run/infrastructure-as-code/provider/), [Distilled](https://alchemy.run/blog/2026-10-24-optimizing-distilled/) and [Workers AI function calling](https://developers.cloudflare.com/workers-ai/features/function-calling/)

# Give me a body

**What if I could own a radio before I own a speaker?**

[Homepage](HOMEPAGE.md) · [T3 mission](T3-MISSION-03.md) · [Original device question](https://github.com/blackmath88/durable-object/issues/5) · [Continuity cases](CONTINUITY-CASES.json)

A digital twin begins with a physical thing and asks what to remember about it. Turn the question around. Begin with a named thing and ask what equipment it needs today. It may have several bodies, share a surface, or spend months without one.

“Inverted” is our design exercise. A Durable Object can coordinate the application. Device discovery, permissions, local runtimes and physical effects are ours to design. The following are imagined products and synthetic experiments.

## Twelve things to try

### 01 · The radio that borrows speakers

I leave my kitchen radio at home and take it on holiday. Both statements are true. The wooden box stays put. At the holiday house I lend my radio a speaker for a week. My stations and history arrive. My kitchen volume setting would be much too loud here.

**Try it.** Unplug the speaker mid-song. Select Harbour while the radio has no body. Bind a quieter replacement. Show Harbour, honour its local volume limit and wait for Play. Return the borrowed speaker. It should forget its temporary access.

### 02 · The instrument that changes size

On the train my whole instrument fits on one phone. At home I lay four retired phones side by side. The pattern spreads across a sequencer, synthesizer, sampler and mixer. A physical keyboard joins. I sell one phone. Which quarter of the song did I sell?

**Try it.** Remove the keyboard during a chord. Release its notes. Keep the other parts and host clock running. Collapse the controls onto one screen. Restore the saved score tomorrow in silence.

### 03 · The computer I haven't bought yet

I name my next computer on Monday. I give it a build queue, required tools and a memory budget. The second-hand machine arrives on Friday. Monday's job is already waiting.

**Try it.** Offer a machine with half the required memory. Leave the job queued and explain why. Enrol a suitable machine, retire it and replace it. Recover the last verified result. Credentials and unsaved RAM stay out of the handoff.

### 04 · A lamp that has never been manufactured

I spend a week designing a reading lamp using a warm rectangle on an old phone. On Saturday I build the wooden shade. Later I add a rotary knob. A friend wants the same lamp in a completely different enclosure.

**Try it.** Move the bedtime fade to an LED strip with a lower brightness ceiling. Keep the curve, clamp the output locally and show the requested and applied levels. Share the behaviour without sharing my reading history.

### 05 · An app that becomes furniture

The object knows one thing. When do I need to leave? On my phone I see the route. An e-paper display by the door says “12 minutes”. A mechanical pointer sweeps towards zero. A light in the hallway slowly changes colour.

**Try it.** Move a fictional train departure forward. Watch four expressions of one deadline change. A visitor can see the hallway light without learning my destination. Remove the calendar feed and mark the estimate stale.

### 06 · The red button that outlives its purpose

Monday it starts the radio. Tuesday it casts a workshop vote. Wednesday it's a kick drum. Thursday it fires a photobooth shutter. The button knows pressed, released, held and illuminate.

**Try it.** Hold the button as a drum trigger, then reassign it before release. Deliver the old release late. No photo. Require a fresh press after the new assignment and a separately authorised camera. Then remove the button and let the booth ask for any suitable shutter control.

### 07 · One camera with ten lenses

For a summer trip we create one camera. It has a roll of 36 exposures, a look and a shared contact sheet. Ten consenting friends lend it their phone cameras. Two people reach for the final exposure.

**Try it.** Reserve the last slot once. One person gets it, the other sees “Roll finished”. Decide what happens if the winning upload fails. Close the holiday, expire the capture grants and retain only the agreed album. Use fictional images in the lab.

### 08 · The console scattered across a flea market

Three phones, an old television, a keyboard, a speaker and the working trackpad of a broken laptop. Which games can we play? Tomorrow someone brings another phone. Halfway through a round the television leaves.

**Try it.** Recompose the public board on a spare screen. Keep private hands private. If there is no safe common display, pause rather than revealing a player's cards. The match and its score still have a name.

### 09 · The workshop that fits inside a QR code

An empty seminar room becomes a workshop. The projector is the canvas, phones vote and a handheld device advances the exercise. After lunch we move to another building. Which part of the workshop stayed behind?

**Try it.** Resume the same round on a different projector. Revoke the old display. A copied join code can request admission but cannot restore moderator rights. Archive the approved result separately from private contributions.

### 10 · The project that hires computers

I start with a question. There is no repository yet. Later one machine explores, another builds and a third reviews. I replace every machine and remove every model provider. Can I still explain why we chose revision one?

**Try it.** Pin the accepted source, publish revision two and disconnect an executor with unsynced edits. Recover the verified checkpoint, read and export the decision, flag the gap and compare the returning work. The project owns its explicit records. An executor gets one assignment.

### 11 · The instrument that reproduces

A friend likes my synth and asks for a copy. We put two circles side by side. At first they sound the same. She changes the envelope. I change the patch. Now we have a family tree of instruments that can inhabit different hardware.

**Try it.** Compare moving an instrument to another phone with forking it. A move preserves one identity. A fork creates a second identity with selected settings, provenance and independent edits. No grants, secrets or live notes cross the fork.

### 12 · The object looking for a body

“I am a weather station. I need a temperature sensor and somewhere outdoors to live. A display would be nice.” Browse the drawer of spare hardware through the eyes of the application. What could we build without buying anything?

**Try it.** Offer a display alone. It can show old observations but cannot measure temperature. Add an approved sensor. Now remove the display. Measurements can continue. Separate required capabilities, optional capabilities, permission and observed health.

## The experiment on one stage

**Keep the object. Change its body.** Start with the radio alone. Add speaker A, screen and knob. Tune Harbour, press Play, remove A and change station to Pines. Try the screen as audio output. Explain the missing capability. Bind speaker B and deliver a delayed “playing Harbour” report from A. Keep Pines selected. B starts silent until the visitor presses Play. Show the new report separately from the request.

**Keep the body. Change the object.** Fix the speaker, screen and knob in place. Select Radio, Synth, Clock and Departures in turn. Use the same simulated device runtime. Let the visitor actually turn the knob. It chooses a station, adjusts a filter, sets an alarm or browses trains. Silence the old sound, retire the old binding and require a fresh gesture. Return to Radio and find Pines again. The names are separate and the settings belong to each one.

**A third test for the curious.** Keep both the radio ID and the hardware fixed. Change its rule from manual tuning to a scheduled bulletin. Show the rule revision changing while the device build stays put. A local Stop cancels pending playback. Changing behaviour, replacing hardware and forking an identity are three different operations.

## The minimum contract

| Question | Owner |
|---|---|
| Who remembers the station, score or deadline? | Named application with persistent state |
| What can this unit do? | Device profile with locally enforced limits |
| Who may use it right now? | Explicit grant scoped to role, device, generation and expiry |
| What happened? | A fresh report tied to the current binding, with unknown shown when evidence runs out |
| Who owns timing and physical safety? | Local runtime, including Stop and output ceilings |

In the simulator, distinguish what the visitor sees in a cutaway from what the coordinator has heard. A disconnected device may still be playing. A delayed report cannot take control back. An address, a USB connection or a capability advertisement alone grants no authority.

Design from the required effect backwards. Specify inputs, failure, expiry and retry behaviour. Derive simulator actions and typed adapters from that contract. In a later live build, Alchemy could provision the Worker, namespace and bindings. Runtime names identify application instances. A deployment must never count as a new Play gesture.

## Teaching sequence

Start with the three phone roles. Strip the scene down to the named circle. Rebuild it one capability at a time. Then fix the physical drawing and swap the names. Finally ask who should own a decision when the same speaker is borrowed by two rooms.

For the first release, give the radio and red button full interactions. Use the other ten as short Atlas stories with a prediction and reveal. Preserve the existing Atlas collection. The [mission brief](T3-MISSION-03.md) defines the review checks.

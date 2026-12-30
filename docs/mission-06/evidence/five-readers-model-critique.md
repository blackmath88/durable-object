# Five strangers read a page — READERS.md

**A model's critique, not a user test.** No human was asked. Five simulated readers, one simulated walk each, produced by a language model looking at real screenshots of the real page. Nothing here is evidence about human beings; it is a structured way of finding weak spots in the page. Every document in this deliverable says the same.

Repository: `blackmath88/durable-object` at commit `941e98aa03fc42413246cab18ab4b1efd486199d`, built with `npm run build:shallows`, served from `preview/shallows/dist/`. All raw captures in `shots/`; repairs in `repairs/`.

---

## The five most important findings

1. **The three-machines scene reads as "one name lives on three machines at once."** Machines A, B and C are drawn as three equal boxes; `alice` sits in B; when B dies, C answers. Nothing in the picture carries the actual claim — one object, one machine at a time, held by a lease. The empty machines have no mark that says "empty room," and the handover at 20.02 s lasts two frames of the recording.
2. **"A Durable Object does both" is read as "a Worker with a database attached."** The intro's row 2 draws a database as a separate system, row 3 puts a database-looking slot inside a worker-looking circle, and on the machine page the caption "the shelf outside the process" is drawn as one unmarked panel under all three machines. The florist ended *more* wrong than she started ("a worker and a database together"); the PHP developer concluded "shared storage" and only repaired it at the last stop.
3. **"20 s" reads as a promise, and the page's own counter-evidence is hidden behind a frozen toggle.** The lease bar, the captions and the note "20 s without an answer, shown in 9.3" make 20 s feel like the platform's failover time. The page *already contains* the denial — the "Asked to stop 0.04 s" recording, same system, answers in 44 ms — but switching scenario **pauses the player at 1 ms and does not play again** (source: `setMode` calls `pause()`), so a reader who toggles without pressing Play sees a frozen still and learns nothing. Three of five readers kept "20 s" as a quotable number.
4. **The walked path is all counters.** Cover, three lines, Build a counter, machine disappearance, memory, saved state — every diagram on the path counts numbers. A reader who walks this path and leaves concludes a Durable Object is a fancy counter; the catalogue with rooms, seats, sockets, alarms and streams is off the path. (The Kubernetes engineer only answered "10,000 counters" correctly because he went browsing *after* the path.)
5. **What already works (do not touch):** the mark language is legible without words — black-vs-outline (awake/asleep), blue (message/saved), red (failure) were read correctly by every reader from pictures alone — and the drawer metaphor on the last stop is the page's best teacher: it moved more wrong answers to right than any other stop, including repairing the "database attached" misreading for the designer and the PHP developer.

---

## How this was done

The ten prediction questions and all five readers' "before" answers were written down and filed (`questions.md`, `before-answers.md`) **before** any screenshot was taken. The walk order was fixed by the brief: cover → the three lines → Build a counter → "What if the machine disappears?" → In-memory state → "What if it is saved?". Screenshots were taken at 1440 px; every stop was captured as an animation sequence, not just a still.

**Limitations, stated plainly:**

- While locating the section for the covered-text viewing, one navigation screenshot of Part 1 was taken with the text visible before the covers were applied. The frame-by-frame mark descriptions come only from the covered frames; the "what changes when uncovered" step is the contaminated one.
- During the walkthrough, my first capture of the "Asked to stop 0.04 s" scenario silently failed to press Play, so early reader notes described a drain that the handover recording does not contain. I re-captured the scenario from source-verified behavior (toggle freezes at 1 ms; Play resumes; hand-back at ~5.7 s of playback; answer "3" at 58 ms) and corrected the affected reader notes and answers. The corrections are marked in `answers.json` under `meta.corrections`.
- The florist would really read on a phone; the walk was done at 1440 px for all readers. The repairs are additionally rendered at 390 px.

---

## Part 1 — Pictures only

All text of the section "What is a Durable Object?" was covered (heading, the three lines, the Replay label; diagram numerals were left as marks). The animation was replayed and captured every 0.5 s for 15 s (`shots/part1/`; contact sheet shared as `part1-contact-sheet.png`).

### The picture, before any text

**Quiet state, before the animation runs** (`covered-00-quiet.png`):

- Row 1, right side: a dark dot at the left; two curved grey arrows into a rounded square with a black outline, empty inside; one incoming arrow carries a small pill marked `+1`; two curved arrows out to the right, one ending at a blue-outlined circle marked `1`.
- Row 2, right side: a stack of three horizontal rounded slots with grey outlines; the middle slot holds a solid blue block marked `1`; nothing moves.
- Row 3, right side: a dark dot at the left; two curved grey arrows into a large circle with a black outline; inside the circle a faint dashed rounded rectangle, empty; a grey pill marked `counter` sits under the circle; two arrows lead out, empty.

**What each mark seems to mean, and what someone would conclude:**

| Mark | Naive reading | What a viewer would conclude |
|---|---|---|
| Left dark dot | the origin of requests — "a user" | Someone is sending things in |
| Curved grey arrows | messages flowing in and out | Traffic; direction of work |
| `+1` pill riding an arrow | the content of a message — "add one" | The message is a command |
| Rounded square, empty inside (row 1) | a machine that things pass through | It computes; two `+1` in, two `1` out — **nothing stays** |
| Blue-outlined `1` circles at outputs (row 1) | the answers given back | Each answer is computed fresh; both answers are `1` |
| Stack of three slots (row 2) | shelves, or a drawer unit | **A place where a value sits still**; one slot holds a blue `1` |
| Large circle with dashed box inside (row 3) | a machine that *has an inside* | Unlike the square, it contains a slot — an empty place where something can be kept |
| `counter` pill under the circle | a name tag | You address this thing by name |
| Black fill flashing on the circle at input arrival | the thing "switches on" when spoken to | Activity; dark when working, light when idle |
| Blue arc around the circle's rim during processing | a pulse ring | "Working on it" — progress around the thing |

**The animation, frame by frame** (every 0.5 s, `covered-f00.png` … `covered-f20.png`):

1. Row 1 wakes first. The `+1` pill travels to the square's entrance, flips from solid blue to outline style, and a `1` answer appears at the first outgoing arrow's tip.
2. A second `+1` appears on the lower incoming arrow; a solid blue `1` travels out and settles as a blue-outlined `1` at the second outgoing tip. Row 1 now shows: two `+1` in, two `1` out, square still empty inside. **The two answers are identical.**
3. Row 2 never moves. Its blue `1` sits in the middle slot from first frame to last.
4. Row 3 wakes last. A `+1` pill appears on its upper incoming arrow; the circle fills solid black; a blue arc pulses around its rim; a blue `1` badge materializes inside the circle, replacing the dashed placeholder; a `1` answer leaves.
5. A second `+1` arrives (drawn solid blue while moving); the circle flashes black again; the inside badge becomes `2`; a solid blue `2` leaves and settles at the outgoing tip.
6. Final still: circle light, inside badge `2`, name tag `counter`, answers `1` and `2` at the tips. The dashed placeholder never returns.

**What someone would conclude from the pictures alone:** three kinds of things are being compared. The first does — traffic in, answers out, nothing kept. The second keeps — a value at rest in a shelf, no traffic. The third both keeps and does: commands go in, a number lives inside it, the number **grows** (`1` then `2`, where row 1 answered `1` twice), and the answers track the inside number. The growth is the loudest signal in the whole sequence: row 3's two answers differ (`1`, `2`) while row 1's two answers are the same (`1`, `1`). A viewer would say: *the round thing is the square thing plus the shelf thing — but as one object, and its inside number accumulates.*

**Where a viewer would hesitate:**

- Is the empty square in row 1 "empty" because it is broken, or just because nothing is drawn inside? (The page never denies "broken".)
- Why does row 2's block sit in the **middle** slot? (Suggests "one row among many" — a table — which feeds the database-as-separate-system reading in Part 3.)
- Does the circle's black flash mean "on" or "off"? Both readings are available from the frames.
- The dashed rectangle inside the circle: a storage slot, or a little screen?

### The three lines uncovered

> A Worker does things.
> A database remembers things.
> A Durable Object does both.

**What changes** (noting the contamination disclosed above — the viewer had glimpsed these lines before the covered reading): the labels resolve the roles instantly, and the hesitation about the empty square collapses to "a Worker just does things, that is its nature." The three rows stop being three objects and become an argument with a punchline: "does both" is a claim, not a description. What the text adds that the picture never forced: the assembly reading — *a Worker plus a database, together* — becomes the easiest summary in words, because "both" grammatically points back at "a Worker" and "a database" as the two ingredients. The picture showed fusion (one circle, one inside); the sentence suggests ingredients. That gap is where the "database as a separate thing" wrong idea (Part 3) is born.

---

## Part 2 — Five readers

One after the other, separate notes. Same path for each: cover → three lines → Build a counter → "What if the machine disappears?" → In-memory state → "What if it is saved?". For each stop: what they think it says, where they hesitate, what they'd click, when they leave. "Leaves" = the stop where they stop reading or exit the path. All five "before" answers are in `answers.json`; the movement summary is under each reader.

### Reader 1 — the florist, who was sent the link

*(No technical background. Opens links friends send her. Would really read this on a phone; noted where it matters.)*

**Stop 1, cover.** She sees a black-and-white film still — apes, a big black slab, a huge moon. She thinks it's a poster for a documentary, or a band. The words "A thing that remembers." she reads as a tagline for a memory app, or an obituary service; she slightly shudders. She does not know 2001: A Space Odyssey, so the monolith means nothing to her — it's just "an old film picture." **Thinks:** "Someone made something about remembering. Is this a cloud where you keep photos?" **Hesitates:** the "PAUSE" control top right makes her think a video is about to play; she waits a few seconds for it to start. **Clicks:** the down-arrow circle after ~8 s. **Would leave:** not here — she was sent the link and gives it a chance.

**Stop 2, the three lines.** She reads the left column top to bottom: "A Worker does things." — she pictures a person working. "A database remembers things." — she has heard "database" at the florist wholesaler ("it's in the database"). "A Durable Object does both." — she reads "durable" as sturdy, long-lasting, like durable roses. The moving picture on the right she watches once through: numbers flying into a circle, the circle's number growing from 1 to 2. **Thinks:** "It's a machine that counts things and remembers its count." That is, genuinely, the right idea at her scale. **Hesitates:** nothing in the picture tells her what a "Worker" is; she maps it to "a little robot that does jobs," which is harmless. **Clicks:** Replay, twice, because the movement is pretty. **Would leave:** not yet.

**Stop 3, Build a counter.** She scrolls into a grid of cards and lands on "Build a counter." Subtitle "The hello world. One name, one number." — "hello world" means nothing to her. She watches the numbers on the right panel: A goes 0, 1, 2, 3; B stays 0 and is not connected. **Thinks:** "It counts visitors, like the old visitor counters on websites." This is the first moment she connects it to her own world — she had a visitor counter on her shop's first website in 2006. **Hesitates:** the code boxes (`env.COUNTERS.getByName("A")`) — she skips them entirely; the page still works for her without them, which she says out loud as "the grey boxes are for the technical people." **Clicks:** nothing in the diagram is clickable; she tries to click the "You" dot, nothing happens, she feels slightly foolish. She scrolls to find more words. **Would leave:** the moment she hits the code-first right panel of the *next* card she scrolls past — but the pill "What if the machine disappears?" catches her eye, because it is a sentence she can read.

**Stop 4, What if the machine disappears?** This stop she understands emotionally before technically: the machine with her counter turns red and dies; a bar drains for a long time; then another machine answers "3". **Thinks:** "If the computer breaks, another one takes over and finishes the count, but you wait twenty seconds." That is — for her — a good and true summary. **Hesitates:** "20 s without an answer, shown in 9.3" — she cannot parse this; "shown in 9.3" what? She decides it means the video is shorter than real life, like a time-lapse, which is right. She does not understand the padlock or the lease bar as concepts — she reads the draining red bar as "a battery running out," which happens to be a decent model of a lease. **Clicks:** the two scenario pills, "Killed 20 s" and "Asked to stop 0.04 s", because they are the only things shaped like buttons she understands. Toggling to "Asked to stop" freezes the picture at its very start (the player pauses and does not restart — see Part 3); she waits, sees nothing move, toggles back to "Killed". **She never learns that a nice stop is fast.** She does not scrub, does not open Details. **Would leave:** she is close to her limit here; the log-looking Details stay closed.

**Stop 5, In-memory state.** Basel and Tokyo — she is from Basel; this is the first moment of delight. "The first visitor comes from Basel" — she understands: like knowing a customer is a regular. The object keeps "Basel" as the last city, and shows it to the next visitor. **Thinks:** "It remembers the last person, like a shopkeeper who remembers your face." **Hesitates:** step 3, "the object leaves memory, and its variable is gone" — she reads "leaves memory" as forgetting, which the picture confirms with the empty outline; the word "variable" is noise to her. **Clicks:** "What if it is saved?" because the grey callout ("Fine for a cache. For anything you need to keep, write it to storage") told her there is a difference between remembering and keeping, and she wants the keeping.

**Stop 6, What if it is saved?** alice and bob, each with a drawer underneath. She watches: both have numbers in circle and drawer; quiet; alice's circle goes empty (dash), her drawer still says 2; a new alice starts at 1, drawer grows 3, then 4. **Thinks:** "The circle is what it's thinking right now, the drawer is what it wrote down. If it forgets, the drawer still has it." This is the metaphor that sticks; she re-tells it later in exactly these words. **Hesitates:** "back at 1 in memory and up to 4 in the same store" — why 1 and 4, two numbers? She decides the circle "restarts from the beginning" while the drawer "keeps the total," which is right enough, and she stops asking. **Leaves:** here, satisfied, after about four minutes total. She would not scroll to the catalogue; for her the page was three metaphors: counter, machine takeover, drawer.

**After-answers, movement (vs. `answers.json` "before"):** Q2 (burns down) — from "nothing is left" to "another machine takes over, the drawer keeps the number." Q5 (how long remembered) — from "as long as the website exists" to "it forgets after a while unless it's in the drawer." Q9 (who can change it) — unchanged, still fuzzy. Her model of Q3 (Worker + database) becomes *more* wrong in a specific way: she now says a Durable Object is "a worker and a database together," an assembled thing — the sentence "does both" gave her the assembly reading. Q4 (two "lobby"s) — she now says one, "because the name is the drawer's label" — reasoned from the drawer metaphor, correctly.

### Reader 2 — the 14-year-old

*(Plays games, has seen code in YouTube videos, knows "RAM," "server," "save file" from games, not from school.)*

**Stop 1, cover.** He half-recognizes the monolith from memes ("the 2001 thing?"). "A thing that remembers." reads to him like a save system. The dithered pixel style reads as "retro game," which earns the page goodwill with him. **Thinks:** "This is going to be about how games save." **Hesitates:** nothing; he is the fastest reader of the five. **Clicks:** PAUSE, immediately, to see what pauses — the picture freezes; he unpauses.

**Stop 2, the three lines.** He reads the diagrams before the words: dot → arrows → box → arrows out = "input, process, output," which he knows from a school poster. The stack of slots = "an inventory." The circle with the dashed slot = "a player with an inventory inside." **Thinks:** "Row one is a function, row two is the save file, row three is the player character — it computes AND has an inventory." **Hesitates:** he reads the two identical `1` answers in row 1 vs the `1, 2` answers in row 3 correctly — "the first one forgets between calls, like a fresh page load" — but he does not know the words for it. **Clicks:** Replay several times, watching only row 3. **Would leave:** not yet; the movement holds him.

**Stop 3, Build a counter.** "The hello world" — he knows this phrase from videos; it signals "the easiest program." He watches the auto-play: `+1` badges fly, A counts up to 3, then a wire drops to B which is still 0. **Thinks:** "Two counters, like two save slots. A and B are different names." He maps `env.COUNTERS.getByName("A")` to "selecting player A." **Hesitates:** "Nobody can slip in between" — he reads this as anti-cheat: "you can't dupe items." That is his native framing of single-instance guarantees (duping glitches), and it is correct. **Clicks:** he tries to click the "You" dot and then rapid-clicks the diagram to force faster counting — nothing responds, and this is the moment his attention wobbles: the page is a movie, not a game. **Would leave:** not yet — the dark pill below ("What if the machine disappears?") is exactly the drama he stays for: "the server dies."

**Stop 4, What if the machine disappears?** His home turf, in his own vocabulary: server crash and server migration. He reads the red dashed box as "server down," the draining lease bar as "respawn timer." "After 20.02 s, process C answers 3" — he reads the whole event as: "the server crashed, the players got an error, after the timer another server took the save file and continued." **Thinks:** "So the counter is like a world save — it can't run on two servers at once or the dupe glitches come back; the timer makes sure the old one is really dead." This is — genuinely — the single-instance story, in gamer clothes. **Hesitates:** he clicks "Asked to stop 0.04 s", the picture freezes at the start, and he almost moves on — but the big black Play button is exactly the kind of control he lives in, so he presses it. He sees the lock handed back almost at once and the counter continue on another machine within a breath. His question — "why does the crash wait 20 s?" — he answers himself, correctly enough: "the timer only happens when it dies without warning." **Clicks:** he scrubs the timeline back and forth repeatedly — this is the control he loves — and toggles both scenarios. He opens Details because it looks like a log, reads "ECONNRESET," says "connection reset, I've seen that in the launcher," then closes it; the 413 moments and byte counts are noise to him. **Would leave:** here, after ~3 minutes of scrubbing. "Next example" is tempting, but the pull of the explained mystery is gone once he's summarized it to himself.

**Stop 5, In-memory state** *(walked for him anyway, briefly, because he was asked to)* — "until it leaves memory" — "the server unloaded the chunk." The Basel/Tokyo example bores him slightly ("why cities"), but "first!" is a gamer word and he smiles. **Thinks:** "RAM vs disk, obviously."

**Stop 6, What if it is saved?** alice's circle empties while her drawer keeps 2 — "RAM cleared, save file kept." New alice "back at 1 in memory and up to 4 in the same store" — this is where he stumbles hard: he expects the new alice to load the save file (start at 2), and she starts at 1. **Thinks:** "The counter doesn't read the save on restart? Is that a bug?" He files it as "the example counts requests, not state" only if someone tells him; on his own he concludes the save file "is ahead of the game" and moves on. **Hesitates:** exactly here — the two-number caption. **Leaves:** here; he got what he came for.

**After-answers, movement:** Q1 (two people at once) — from "glitch or lag" to "they get in line; one gets 41, the other 42" (he frames it as "the server ticks one at a time, no dupes"). Q2 — from "save file gone unless autosave" to "the save survives; another server loads it after the timer" (crash) — and he adds, unprompted, "if you shut it down nicely it's instant." Q5 — from "until the server resets at night" to "about 12 seconds in the video, after nobody plays" (he has taken the recording's 12 s as the rule — see Part 3). Q7 — from "everyone disconnects and rejoins" to "the clicks during the timer get an error, then it continues" — he is the only reader who notices the red × on the in-flight request, because he has lived connection errors. Q8 — from "run 10,000 of them" to "one server can hold lots of them, like one server, many worlds" — closest of the five to the right model, from the three-machines picture plus the catalogue he glimpsed.

### Reader 3 — the designer

*(Interaction designer, strong typographic eye, no backend experience. Reads pages as compositions first.)*

**Stop 1, cover.** She stops for a long time — not reading, admiring. The 1-bit dither, the monolith composition, the tiny "PAUSE" control, the scroll cue as a circle arrow. **Thinks:** "Whoever made this has taste and restraint; the tagline is doing real work — 'A thing that remembers' is a benefit, not a feature name." **Hesitates:** she looks for the maker's name / imprint and doesn't find one on the cover; she wonders whether PAUSE pausing a dither animation is a joke (she approves either way). **Clicks:** the scroll cue. She would screenshot this cover for her mood board.

**Stop 2, the three lines.** She reads the layout as a designed argument: three rows, text left, figure right, one row per claim, the third row bolded in both text weight and figure size. The parallel construction is the design idea: same dot, same arrows, same outputs — only the middle glyph changes (square / stack / circle). **Thinks:** "This is a designed syllogism. The circle is being sold as square-plus-stack fused." **Hesitates, professionally:** three things. (a) Row 2 never animates — she watches two full loops to check whether that is a bug or a statement (it is a statement: the database just holds; but she notes that a first-time viewer may read stillness as "broken" in a page where everything else moves). (b) The `+1` pills flip style mid-flight (solid blue while moving, outline once landed) — she reads it as message-in-flight vs. message-received, and checks the footer legend to confirm blue = message; it holds. (c) The circle flashes black on each input — she initially reads the flash as "saving," then corrects to "active," and notes that she had to guess. **Clicks:** Replay twice, timing her watch against the flashes. **Would leave:** no; this is her favorite stop.

**Stop 3, Build a counter.** She reads the two-panel composition: stage left, script right, and notices the steps highlight in sync with the diagram beats — the code box border goes blue exactly when the `+1` badge reaches the circle. She appreciates that the caption lines are full sentences. **Thinks:** "The sync between code highlight and motion is the actual teaching device here, and it's good." **Hesitates:** the accumulating tick marks inside circle A (three white marks top, three blue marks bottom by the end) — she decodes "count of messages received" only by counting them against the increments; she notes no legend covers the ticks. **Clicks:** "Pause after this," to inspect a frozen beat — then "Read the original," out of curiosity about where these examples come from; she comes back. **Would leave:** no.

**Stop 4, What if the machine disappears?** The stop she praises most and mistrusts most. The scrubber, the live captions ("No answer yet; the lock on B still has 19.1 s left"), the red dashed death, the lease bar draining — as a composition it tells the failure story without jargon. **Thinks:** "This is the best thing on the page — a scrubbable incident." **Hesitates:** (a) the "Saved" blocks gain white checkmarks at the end — she scrubs back and forth twice to find *when* the checks appear, and only on the second pass ties them to the "reads saved piece" captions; she notes nothing in the picture alone says "verified". (b) "20 s without an answer, shown in 9.3" — she parses the compression correctly and likes the honesty, but notes the number 20 s is presented with the confidence of a constant; nothing marks it as this recording's setting. (c) She toggles "Asked to stop 0.04 s" — **the player freezes at 1 ms**; she almost concludes the scenarios are identical, then sees the Play button, presses it, and watches the fast hand-back. Her note, verbatim: "the toggle that doesn't play is the page's one real bug-shaped thing." **Clicks:** both scenarios, scrubs, opens Details (reads "Leader record · B · epoch 1," says "raft-adjacent, cute," scrolls the log). **Would leave:** no.

**Stop 5, In-memory state.** The "first!" badge makes her smile; she checks the visual conventions again — black circle awake, outline asleep — and confirms the footer legend matches her inference. Basel/Tokyo read to her as "friendly localization." **Thinks:** "Awake/asleep is a well-built binary; the dash (—) inside the asleep circle for 'no value' is elegant." **Hesitates:** "last city" rendered inside the circle as two stacked lines ("Basel" over "last city") — she reads value-over-label, and confirms from the other cards that inside-the-circle text is always value/label; consistent. **Clicks:** "What if it is saved?" **Would leave:** no.

**Stop 6, What if it is saved?** The drawer metaphor: she reads the drawers as filing-cabinet tabs under each circle — per-object, not shared — and notes the visual rhyme with row 2 of the three-lines section (slots) is deliberate: the database stack from the intro returns as *each object's own drawer*. That rhyme is what makes her change her mind about the intro: the stack was never "a separate database system," it was storage-as-such. **Thinks:** "Oh — the drawer belongs to alice. The intro's row 2 was about the *role*, and here the role gets owned by each object." She is the only reader who repairs her own "Worker + database attached" reading here, and only because of this visual rhyme. **Hesitates:** the paired numbers ("2 in her store," "back at 1 in memory and up to 4") require re-reading; she suggests — as a designer — that memory-value and store-value need distinct shapes, not just distinct positions (circle vs. drawer), at small sizes. She pulls her browser narrow at this stop and finds the page holds. **Leaves:** at the end of the path, then goes back to the catalogue grid "for the pictures" — the path retained her, but the catalogue is what she'd send a colleague.

**After-answers, movement:** Q3 — from "if the diagram looks the same, same thing" to "no — the database *inside* belongs to the object; that's the difference the drawer shows" (repair via stop 6). Q7 — from "a spinner, hopefully" to "there is a gap; the request errors and the counter waits out the lease" — from the red × and the timer. Q5 — from "forever from the user's point of view" to "12 seconds quiet in that recording, though I know I shouldn't generalize the recording's number" (wrong number, self-noticed). Her answers move the most of the five readers.

### Reader 4 — the PHP developer from 2010

*(Sessions in MySQL, one Apache box, SELECT ... FOR UPDATE as a reflex. Reads every example as "where does the state live and who locks it." Will not be impressed by pictures; will be impressed by failure handling.)*

**Stop 1, cover.** He gets the 2001 reference (he's older), smirks, scrolls. "A thing that remembers" — he thinks "sessions? memcached?" and stays suspicious of anything that claims memory without a disk story. **Hesitates:** the PAUSE control makes him wonder what loop is running. **Clicks:** scroll cue. **Would leave:** if the page did not show him state handling in the first two minutes, here; the tagline buys him exactly one scroll.

**Stop 2, the three lines.** Instant translation table: Worker = a PHP script, stateless per request; database = MySQL; "does both" = an object with a table row baked in. **Thinks:** "So it's ActiveRecord with an RPC endpoint, or a stored procedure with an IP address." **Hesitates:** he looks at row 3's circle and asks the 2010 question: *where is the table?* Nothing in the picture shows him the storage engine; the dashed slot could be RAM or disk, and that distinction is the whole game to him. **Clicks:** Replay once, deliberately, to see whether the `2` inside the circle survives a replay — it does not (the animation resets), which he notes as "the figure is a demo, not the system." **Would leave:** no — the code in the next stop hooks him.

**Stop 3, Build a counter.** `env.COUNTERS.getByName("A")` he reads as a registry lookup (his word: "a factory with a string key"); `await stub.increment()` he reads as an RPC. The caption "Nobody can slip in between" is, to him, the entire value proposition: this is `UPDATE counters SET n = n + 1` with the row lock and the read-back fused, no lost update, no `SELECT`-then-`UPDATE` race. **Thinks:** "Right — this is the bug I fixed in 2009 with a transaction, except the transaction boundary is the object." **Hesitates:** the callout below ("That holds while the object only waits for its own storage. If it waits for something outside, such as a fetch, another request can slip in.") — he reads it twice, recognizes it as the equivalent of "don't hold a row lock across an external HTTP call," and appreciates it; he notes it is the only caveat on the page and that most visitors will never scroll to it. **Clicks:** "Read the original" — he wants the real Cloudflare code, finds the pattern familiar, comes back. Then "What if the machine disappears?" — because that is his actual nightmare: the box dies between the UPDATE and the COMMIT.

**Stop 4, What if the machine disappears?** This stop converts him. He reads the recording with his own vocabulary: "Process B saves a piece to the shelf outside the process" = write-ahead log; the padlock with "alice / B" and the bar = a lease lock, time-based, ~20 s; the event log in Details (ECONNRESET loops, "checksLeader") = client retries against a leader lease — "so it's single-leader per name, like a tiny version of what we built around MySQL with heartbeat and DNS." **Thinks:** "One named leader per counter, a lease that outlives the process, and storage that is written *before* the answer — save at 9 ms, answer at 10 ms. That's sync write-then-answer. OK, this is not a cache." **Hesitates:** (a) "20 s without an answer, shown in 9.3" — he does the arithmetic, understands the compression, but asks the operational question the page does not answer: *is the 20 s a setting?* He toggles to "Asked to stop 0.04 s"; the player freezes; he presses Play and watches the hand-back finish in a blink — which half-answers him ("the 20 s is the lease remainder on a silent death, not a fixed delay") but he still files the setting-vs-constant question as open. (b) The shelf: "the shelf outside the process" — he immediately asks "shared shelf or per-object shelf?" The picture shows one shared "Saved" panel under all three machines, and he concludes **shared storage** — which is wrong for the real system (per-object SQLite), and he only discovers his error at stop 6's Details. (c) The in-flight request dies with a red × — he nods: "at-most-once for that request; the count survived via the log. Correct trade." **Clicks:** Details immediately (the only reader who opens it before watching the whole animation), reads the log top to bottom, then "Asked to stop 0.04 s", presses Play, compares. **Would leave:** no; he is engaged now.

**Stop 5, In-memory state.** "The object keeps that in a variable" — he reads `this.location` and thinks `$_SESSION['city']`, per-object. "After a quiet while the object leaves memory, and its variable is gone" — he reads: session GC, and he has *lost data to exactly this* in 2010 (sessions in `/tmp` on a load balancer). The grey callout "Fine for a cache. For anything you need to keep, write it to storage." is, verbatim, the sentence he used to say to juniors. **Thinks:** "This page is older than it looks, in a good way." **Hesitates:** nothing on this stop; it is the easiest for him. **Clicks:** "What if it is saved?" — to finally see the storage engine.

**Stop 6, What if it is saved?** The drawers under alice and bob answer his stop-4 question — per-object storage — and the Details text confirms it in words he respects: "These are object-local SQLite databases... This is not Workers KV." He reads the `.sqlite` file listing ("46474a...sqlite") with the comfort of a man who has opened many databases by hand. **Thinks:** "One SQLite file per object name. So the 'shelf' in the machine recording was per-object after all — the shared panel in that diagram misled me, the drawers here got it right." **Hesitates:** "After the kill and restart, alice is back at 1 in memory and up to 4 in the same store" — he parses this correctly (constructor starts fresh, each ask bumps both memory and store) but notes the page never spells out that the example *chooses* not to rehydrate from store — a 2010 PHP dev would expect the constructor to `SELECT` the last value, and its absence looks like a bug in the example, not a property of the platform. **Clicks:** Details, stays a while reading the recording caveats ("The trace logs a 12-second wait, not the instant of eviction") — he calls this "the most honest footnote I've seen on a marketing page." **Leaves:** at the end of the path, then reads the Cloudflare docs from "Read the original."

**After-answers, movement:** Q1 — from "you need a lock, or lost update" to "the lock is built in; they queue" — he now trusts the `increment` boundary. Q3 — from "yes, same thing, better plumbing" to "no — the database is *inside the object* and single-writer by name; that's the difference. My Worker-plus-MySQL has two systems and a network between them; this has one." This is the biggest single correction on the whole page, and it happened at stop 6, not before. Q4 (two "lobby"s) — from "depends on your schema" to "one — the name is the key; the second `getByName` finds the first" — correct. Q6 — from "in the database, that's the point" to "in memory during the burst, saved to the object's own SQLite before the answer" — the save-then-answer order he read in Details. Q7 — from "depends where the state is" to "the request fails; the lease expires; the next one continues from the saved value — ~20 s in the recording after a silent death, effectively instant when handed back; don't know if the lease duration is a setting."

### Reader 5 — the engineer who runs Kubernetes

*(SRE, distributed systems. Reads everything as a failure-domain question. Least patient with decoration, most patient with evidence.)*

**Stop 1, cover.** He notes the aesthetic in one second ("nice dithering") and scrolls. "A thing that remembers" — his internal translation: "stateful workload." He is already asking the question the page must answer for him: *what is the failover story, and what is the consistency model?* **Clicks:** scroll cue. **Would leave:** here, if this were not his job — he says so; the page is one tagline away from losing him.

**Stop 2, the three lines.** He reads the diagram as a claim about serialization: two inputs to one circle, answers `1` then `2` — strictly ordered. Row 1's two identical `1` answers read to him as "stateless replicas" — same input, same output, no shared state. **Thinks:** "The third picture is an actor with a mailbox. Single-instance, ordered delivery. Fine — that's the claim. Where's the placement story?" **Hesitates:** the scale question — nothing on this section says whether the circle is a process, a thread, or a scheduled task; he parks the question, correctly guessing the answer is on the machine page later. **Clicks:** Replay once, specifically watching the *ordering* of the two input arrows (they arrive sequentially — he notes the figure never actually draws simultaneous arrival; it draws ordered arrival, which is the honest claim). **Would leave:** no.

**Stop 3, Build a counter.** `getByName` he reads as service discovery; `increment()` as an RPC to a single actor; "Nobody can slip in between" as the actor-model guarantee. **Thinks:** "Erlang-with-a-lease, or a StatefulSet of size 1 with a network name. The interesting bit is what happens on node loss — which is literally the next link." **Hesitates:** one thing only — he looks for the storage-write timing on this page and does not find it (it is in stop 4's Details, "save 125 B @ 9 ms → answer count=2 @ 10 ms"); he notes that the page's strongest claim ("writes it back" in step 2's caption) has no visible write-path evidence at this stop. **Clicks:** "What if the machine disappears?" before the auto-play finishes — he is the only reader who interrupts the animation.

**Stop 4, What if the machine disappears?** The recording gives him almost everything he came for: a lease ("19.863 s"), an epoch, a leader record, client retries failing fast (ECONNRESET) while the lease is held, then takeover and a verified read-back (the checkmarks) before answering. **Thinks:** "Single-leader per name, lease-based fencing, write-ahead then answer. It's a per-name Raft-lite with the log local to the object. The event log in Details is the proof of work — this is recorded, not animated. That's why I'm still here." **Hesitates:** three things, all sharp. (a) *Three boxes, one object:* machines A, B and C are drawn as three equal rooms and `alice` appears in B, then C. He initially reads it correctly (one object, migrating after lease expiry) — but he catches himself and says: "A casual reader will see 'the counter runs on three machines' — redundancy — not 'one at a time, moved by a lease.' The picture doesn't deny the cluster reading; the lease bar does the denying, and only if you already know leases." (b) *The 20 s:* he reads the caption and the Details "Lease: 19.85 s left of 19.863 s" and asks the same question as the PHP dev — setting or constant? — and notes the page never says. He toggles to "Asked to stop", finds the player frozen, presses Play, and sees the 44 ms hand-back — "good, that's the honest contrast" — but notes the freeze would have hidden it from anyone who doesn't reflexively press Play. (c) *The shared "Saved" panel:* one storage card under all three machines; he correctly guesses it is per-object storage "because otherwise the lease would be pointless" — but he marks the picture as ambiguous, and the florist and PHP dev both misread it. **Clicks:** Details first, reads the whole log, toggles "Asked to stop 0.04 s", presses Play, scrubs to the takeover moment and steps frame by frame with `>`. **Would leave:** no — this is the stop that earns the page its credibility with him.

**Stop 5, In-memory state.** Eviction, read as pod eviction: idle → descheduled → state gone. "After a quiet while" — he asks *how long* and finds no number on this page (the number, 12 s, appears only as a recording in stop 6). **Thinks:** "The in-memory page is honest about the cache semantics; the callout is the right warning. But 'a quiet while' is the knob that matters for capacity planning, and it isn't here." **Clicks:** "What if it is saved?" **Would leave:** no.

**Stop 6, What if it is saved?** The drawers resolve his stop-4 ambiguity — per-object storage, drawn per-object. He reads the sequence: memory 2 / store 2 → evicted without crash (the "Quiet" beat matters to him: eviction is not failure) → new instance, memory restarts at 1, store counts 3 → 4. **Thinks:** "Memory is a cache; the store is the source of truth. The instance-ID note in Details even admits the eviction timing is approximated — good." **Hesitates:** (a) the same quirk the PHP dev flags: the example never rehydrates memory from the store — he correctly identifies it as "the example counts requests, the store accumulates them; nothing in the platform requires starting at 1," but notes both he and the PHP dev had to *reason* to that conclusion; the picture alone supports the "storage and memory diverge" reading, which is true here and meaningless in general. (b) He checks the Details caveats ("Bob's number before the kill is his last answer, not evidence that his memory survived the quiet") and calls them "unusually honest." **Clicks:** Details, reads fully. **Leaves:** at the end of the path — then goes back to the catalogue to see the alarm and hibernation examples, because those are the two that matter operationally.

**After-answers, movement:** Q1 — refined: "serialized by the actor; strictly ordered — 41 then 42, no lost update, *provided* the handler doesn't await external I/O (the page's own callout)." Q2 — from "depends on the storage story" to "at most the in-flight request is lost; the count survives to the last acknowledged save; failover after the lease — 20 s in this recording after a silent kill, near-instant on a graceful hand-back; I could not tell if the lease duration is configurable." Q4 — from "if creation is idempotent, one; split-brain, maybe two" to "one — the lease fences a second leader; that's what the machine page shows." Q8 — from a bin-packing question to "many objects per process, scheduled across machines — the catalogue's fan-out card shows the placement pattern" (he is the only reader who went to the catalogue, so the only one who could answer this). Q10 — from "the docs need to define the guarantee" to "save-before-answer with lease fencing, per name — I saw the order in the Details log."

---

## What the five readers changed, in one table

| Question | Florist | 14-year-old | Designer | PHP dev 2010 | K8s engineer |
|---|---|---|---|---|---|
| Q1 two clicks at once | — | fixed (queue, no dupe) | — | fixed (lock built in) | refined (ordered; caveat noted) |
| Q2 burn-down | fixed (takeover + drawer) | fixed (save survives) | fixed (request errors, lease) | fixed (lease + log) | refined (RPO = last acked save) |
| Q3 Worker + DB same | **worse** (assembled) | — | fixed (drawer = owned) | **fixed late** (stop 6 only) | — |
| Q4 two "lobby"s | fixed (one, by name) | — | — | fixed (name is the key) | fixed (lease fences) |
| Q5 how long remembered | fixed (forgets; drawer) | **wrong number** (12 s) | **wrong number** (12 s) | — | — |
| Q7 machine moves | fixed (wait + finish) | fixed (errors then timer) | fixed (gap + error) | fixed (lease; maybe setting) | fixed (lease; maybe setting) |
| Q8 10,000 counters | — | fixed-ish (many per server) | — | — | fixed (schedule, not machines) |
| Q10 what durable means | fixed (drawer survives) | fixed (save file) | — | fixed (sync write-then-answer) | fixed (order seen in log) |

"—" = no meaningful movement. "**Worse**" = the page planted or strengthened a wrong idea. Q9 (who may read or change it) moved for nobody: the page never addresses access or naming authority. Details per reader in `answers.json`.

---

## Part 3 — Wrong ideas the page could plant

Now read from the source (`preview/shallows/src/`) and the embedded workerd recordings. Sorted by damage: damage to the reader's model of the system, weighted by how many of the five readers actually acquired the idea. **A model's critique, not a user test.**

### 1. One name lives on three machines at once — *the most harmful*

- **The mark:** the "What if the machine disappears?" stage draws three equal boxes A, B, C (`renderWide`: same size, same stroke, same label style); `alice` sits only in B; on B's death C answers. Idle machines carry nothing inside. The handover (lease expiry at 20.01 s, claim at 20.12 s, answer at 20.30 s of real time) occupies two moments of the recording. The still storyboard repeats it: panel 1 "Running" (alice in B), panel 3 "Taken over" (alice in C).
- **Why it plants:** three equal rooms plus one occupant that changes rooms reads as replication or hot standby. The page's own claim — one object, single instance, fenced by a lease — is carried only by the lease bar, and only for readers who already know what a lease is.
- **Who fell:** the Kubernetes engineer explicitly flagged it as the reading a casual viewer will take. The 14-year-old landed on the right story only by accident of gamer vocabulary ("can't run on two servers or the dupe glitches come back").
- **The source knows:** the drawing code is commented "Three process places: A, B, C (empty when idle; never dormant copies of alice)" — the authors were aware; the picture just doesn't say it.

### 2. A Durable Object is a Worker with a database attached — *second most harmful*

- **The marks:** (a) The intro's row 2 draws "a database" as a separate system; row 3's dashed slot inside the circle is, per the source comment, "the same tile as in the database" — a deliberate rhyme; the sentence "does both" composes the two ingredients grammatically. (b) On the machine page, the caption "Process B saves a piece to the shelf outside the process" is drawn as **one unmarked panel spanning all three machines**, with the lock (labeled `alice`) on the left and "Saved" pieces on the right, belonging to nobody in particular.
- **Why it plants:** a fused single thing is what the page means; an assembly of two things is what the marks most easily give. And the shared shelf suggests a separate storage *system* you might have to provision.
- **Who fell:** the florist ended *more* wrong than she began ("it's a worker and a database together"). The PHP developer concluded "shared storage" at the machine page and only corrected at the last stop ("the shared panel in that diagram misled me, the drawers here got it right"). The Kubernetes engineer flagged the panel as ambiguous on sight.

### 3. Twenty seconds is a promise — *third most harmful*

- **The marks:** the toggle label "Killed 20 s"; the captions "No answer yet; the lock on B still has 19.1 s left"; the timing note "20 s without an answer, shown in 9.3"; the Details ledger "Lease: 19.85 s left of 19.863 s" and "lease 20 s nominal (epoch 2)"; the storyboard caption "After 20 s, process C reads the pieces and answers 3."
- **Why it plants:** the same confident number in five places reads as a platform property. It is one recording's lease remainder, measured on one laptop against a *test* object store (the recording's own `setting`: "Three workerd processes and a test object store on one computer. Not three machines.").
- **The page already contains the denial, and hides it:** the "Asked to stop 0.04 s" recording shows the same system answering in 44 ms when the lock is handed back — but `setMode` calls `pause()` and renders moment 0; the chosen recording **freezes at 1 ms until the reader presses Play**. The florist never pressed Play. Three of five readers left quoting "~20 s" as if it were an SLA, with "is it a setting?" open.
- **Who fell:** florist, PHP developer, Kubernetes engineer — the three who tried hardest to extract an operational number.

### 4. A Worker is broken because it forgets

- **The marks:** the intro's row 1, "A Worker does things.", is a square with a "crisp" empty interior (source comment: "clean empty interior") that answers "1" twice ("Asked again, it answers 1 again. It kept nothing." is the screen-reader beat); row 3's bold contrast "does both" makes forgetting look like the Worker's defect.
- **Why it plants:** statelessness is a design, not a fault; a plain Worker with KV, or a DO used deliberately, are both fine architectures. A reader who thinks Workers are broken reaches for Durable Objects everywhere, or distrusts Workers.
- **Who fell:** strongest in the florist's assembled model ("a worker and a database together" implies the worker alone is incomplete); visible in the 14-year-old's "the first one forgets between calls" framing, which is accurate but was delivered as a defect.

### 5. A Durable Object is a fancy counter (the counter as the only use)

- **The marks:** the walked path is all counting: the cover ("A thing that remembers."), the intro's `counter` nameplate, "Build a counter" ("One name, one number."), the machine recording's `alice` counting 1-2-3, the memory example counting requests, the saved example counting to 4. The catalogue — 19 examples including WebSocket rooms, a seat map, alarms, fan-out, per-user constellations — is a scroll away and off the path; the deep "door" questions exist on only three examples (counter, memory, seat).
- **Why it plants:** readers with coordination problems (rooms, queues, presence) never connect them; the product reads as a visitor-counter service.
- **Who fell:** the florist, explicitly and permanently ("It counts visitors, like the old visitor counters on websites" — her final model). Partially the 14-year-old (save-slot model).

### 6. Twelve seconds is the eviction timer

- **The mark:** the saved page caption "After 12 quiet seconds with no crash, alice's temporary number is gone" — with the honest caveat buried in Details ("The trace logs a 12-second wait, not the instant of eviction. ... The first loss of memory is drawn just before the next request, not timed.").
- **Why it plants:** 12 s becomes the idle-eviction rule readers quote for capacity planning. It is one trace's quiet period.
- **Who fell:** the 14-year-old ("about 12 seconds after nobody plays") and the designer (who at least noticed she was generalizing).

### 7. Memory and storage diverge arbitrarily / the example looks buggy

- **The mark:** the saved page's paired numbers ("A new alice starts at 1 in memory and counts on to 3 in the same store", "back at 1 in memory and up to 4") come from the example's own code choice — `field = 0` on every new instance, `kv` counting requests; the example never reads the saved count back into memory.
- **Why it plants:** either "the platform doesn't rehydrate" (wrong — the code just doesn't ask) or "the example is buggy" (it isn't — it demonstrates that memory is temporary *by construction*). Both the PHP developer and the Kubernetes engineer had to reason their way past it; the 14-year-old didn't and filed it as a bug.
- **Note:** the Details on this page do explain the code path; the first view doesn't.

### 8. One name, one number (a Durable Object stores exactly one value)

- **The mark:** the subtitle "The hello world. One name, one number." plus every path diagram showing exactly one number per object.
- **Why it plants:** storage looks like a single cell rather than arbitrary state (rows, streams, sockets). The catalogue's KV and stream examples contradict it, but they are off the path. Low damage: the sentence is literally true for this example.

*(Two further candidate wrong ideas were considered and dropped in the final reread — see the last section.)*

---

## Part 4 — Repairs

For the three most harmful wrong ideas, the smallest change to a picture or its timing — no new sentence anywhere, and the owner's three lines untouched. All repairs were applied to a **copy** of the built page (`session/dist-repairs/`, repository untouched), rendered before/after at 1440 and 390 px in `repairs/`. The exact source change is in `repairs/machine.js.patch`.

### Repair 1 — ghost slots in idle machines (wrong idea 1)

- **Change:** in the machine page's drawing, idle machines A and C get a faint dashed circle where `alice` sits in the leader machine — the same dashed-placeholder vocabulary the intro section already uses for "an empty place where something can be kept." Two circles added; nothing removed; no text.
- **Why smallest:** the page already owns the dashed-placeholder mark; the repair only moves it to where the ambiguity is born.
- **Effect:** the stage now reads "three empty rooms, one occupied" — the occupant is visibly singular. The lease bar keeps doing the fencing story; the picture stops contradicting it.
- **Renders:** `repairs/repair1-2-before-1440.png` vs `repairs/repair1-2-after-1440.png` (mid-drain, machines A/C gain ghost slots; killed B unchanged), and the 390 px pair.

### Repair 2 — alice's nameplate on the saved shelf (wrong idea 2)

- **Change:** the "Saved" half of the shelf gets the grey monospace nameplate pill that already sits under every `alice` circle on the page. Both halves of the shelf are then marked as alice's own: her lock on the left, her pieces on the right. One pill and one word reused from the page's existing vocabulary; no new sentence.
- **Why smallest:** the nameplate already means "this is alice's" everywhere else on the page; the repair repeats an existing mark in the one place where ownership was unstated.
- **Effect:** the shelf stops reading as a shared or external database system; it reads as *alice's shelf*. The saved page's drawers already draw per-object storage correctly — this makes the machine page agree with them.
- **Renders:** same before/after pairs as Repair 1 (nameplate under the saved tiles), 1440 and 390 px.

### Repair 3 — the chosen recording plays (wrong idea 3)

- **Change:** one word in the player: switching scenario calls `play()` instead of leaving the player paused at moment 0. The page's own convention already does this — the figure auto-plays when the door is first opened; the repair makes the toggle obey the same rule.
- **Why smallest:** it adds nothing, removes nothing, and only changes *when* existing pictures are seen. (Considered and rejected: stretching the handover timeline to hold the open-lock beat longer — a real option, but the freeze, not the beat length, is what hid the evidence.)
- **Effect:** every reader who toggles "Asked to stop 0.04 s" now sees the 44 ms hand-back — the page's own denial that 20 s is a promise. The florist (who never presses Play) still keeps the 20-s reading, which is honest: her remaining error comes from the caption sentence, which must stay.
- **Renders:** `repairs/repair3-before-toggle-1440.png` (frozen at 1 ms) vs `repairs/repair3-after-toggle-1440.png` (playing, 6 ms in) and `repairs/repair3-after-later-1440.png` / `repairs/repair3-after-handback-1440.png` ("After 44 ms, process A answers 3."); same story at 390 px.

**What the repairs do not touch:** the owner's three lines (different file, untouched), every caption and note (no sentence added or removed anywhere), the recordings themselves (the embedded traces are byte-identical), the lease bar, the scrubber, the Details inspector, the still storyboards (the repairs live in the interactive drawing only — the still storyboard was left as-is to keep the change minimal; applying Repairs 1-2 there too would be a natural follow-up).

---

## What already works and must not be touched

- **The mark language.** Black = awake, outline = asleep, blue = message/saved, red = failure, dashed = empty or approximate. All five readers — including the florist — read it correctly from pictures alone. This is the page's engine.
- **The drawer metaphor on "What if it is saved?"** — the per-object drawers, each openable to its recorded SQLite file. It produced the single largest batch of corrected answers (Q2, Q3, Q4, Q10) and repaired the "database attached" misreading for two readers by itself. Do not touch the drawers.
- **The honesty devices.** The Details inspectors with their caveats ("The trace logs a 12-second wait, not the instant of eviction"), the recorded-ness footnotes ("three processes and a test store on one computer, not three machines. Independent of Cloudflare."), the write-order ledger ("save 125 B @ 9 ms → answer count=2 @ 10 ms"). These are what earned the page the Kubernetes engineer's and the PHP developer's trust.
- **The two callouts.** "That holds while the object only waits for its own storage..." (the boundary condition of the serialization claim) and "Fine for a cache. For anything you need to keep, write it to storage." — both praised, unprompted, by the two professional readers.
- **The sync between code highlight and diagram beats** in the example pages, the full-sentence captions, the scrubber, the `<`/`>` stepping, the reduced-motion still storyboards, the catalogue grid, and the cover ("A thing that remembers." plus the monolith — the designer would steal it).
- **The owner's three lines** — kept exactly as they are throughout this whole exercise.

---

## Reread as someone who loves the page

The brief asks: which of my findings were merely clever? Removed, with reasons:

- **Removed: "the blue arc can be misread as saving."** I floated it in Part 1 (the pulse ring during processing). No reader was actually harmed — the designer corrected herself within one loop, and the arc's meaning is covered by the work-pulse context. Clever observation, no damage; cut from the wrong-ideas list.
- **Removed: the designer's "Basel first, so the maker is Swiss."** Flavor, not a finding. Kept out of the findings; it remains only as texture inside her walkthrough.
- **Removed: the "middle slot suggests a table with rows" hesitation as a standalone wrong idea.** On its own it is pedantry; it survives only as one clause inside wrong idea 2, where it does real work explaining the database rhyme.
- **Kept after doubt: wrong idea 8 ("one name, one number").** I nearly cut it as clever — the sentence is literally true for the example. It stays because the florist's final model ("visitor counter") genuinely rests on it; damage, not cleverness, is the test.
- **Kept after doubt: the 14-year-old's "is that a bug?" at stop 6.** Nearly cut as a reader quirk; it stays because it is the *only* place where a reader suspected the page of being wrong about its own subject, and wrong idea 7 depends on it.

**And the finding I am least sure of:** wrong idea 3's freeze. A page that pauses on toggle is defensible as "respect the reader's playhead" — but since the page auto-plays on open, the asymmetry looks unintentional, and it hides the page's best counter-evidence. I kept the repair; if the owner intended the freeze, Repair 3 is the one to reject.

---

*Deliverables: this file, `answers.json` (ten questions, before/after per reader), `repairs/` (REPAIRS.md, before/after renders at 1440 and 390 px, `machine.js.patch`). Raw captures in `shots/`. Working evidence in `questions.md` and `before-answers.md`.*

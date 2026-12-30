# How the thirty applications were chosen

The four examples with flagships (counter, WebSocket server, WebSocket Hibernation, session per object) were given by the mission. This page is about the other fifteen.

## Who did what

| Role | Who | Saw |
|---|---|---|
| First list | the thirty ideas of [issue 15](https://github.com/blackmath88/durable-object/issues/15) | |
| Creative engineers | two models from two labs, 60 ideas each | the first list, the documentation |
| Systems engineer | a model from a third lab | 150 ideas, shuffled, without authors |
| Product designer | a fresh Claude agent | the same file and nothing else |
| Judge | a model from a fourth lab, two separate runs | ideas with both reviews, the second time in fully reversed order |
| Decision where the runs differed | the lane lead (Claude) | everything |

Claude was also the lead, so the designer is not independent of the lead. The judge is independent of everyone who wrote or reviewed. All reviews were done from text. Nobody saw a rendered picture.

Files: [`ideas.json`](ideas.json), [`review-systems.md`](review-systems.md), [`review-design.md`](review-design.md), [`judge-forward.json`](judge-forward.json), [`judge-reversed.json`](judge-reversed.json).

## Result

The two runs agree on **23 of 30**. ✕ marks a disagreement. The columns give the id each voice preferred. Origin: 13 from the first list, 6 from set A, 11 from set B.

| Example | | Chosen | Engineer | Designer | Judge 1 | Judge 2 | Origin |
|---|---|---|---|---|---|---|---|
| memory | Use it | Standby (`u4`) | wrong | u4 | u4 | u4 | set B |
| memory | Bend it | Carbon paper (`b2`) | sound | b2 | b2 | b2 | first list |
| meta | Use it | Forty windows (`u2`) | repairable | u2 | u2 | u2 | set B |
| meta | Bend it | Dub the same film twice (`b1`) | sound | b1 | b1 | b2 ✕ | first list |
| kv | Use it | The price as of the board (`u4`) | repairable | u4 | u4 | u4 | set B |
| kv | Bend it | Print the delay (`b3`) | sound | b3 | b3 | b3 | first list |
| stream | Use it | The first broken page (`u5`) | sound | u5 | u5 | u5 | first list |
| stream | Bend it | The infinite postcard (`b4`) | repairable | b4 | b4 | b4 | set B |
| alarm | Use it | One envelope (`u4`) | repairable | u3 | u3 | u4 ✕ | set A |
| alarm | Bend it | A picture of applause (`b3`) | repairable | b3 | b3 | b3 | first list |
| ttl | Use it | Borrowed dressing room (`u3`) | sound | u5 | u3 | u5 ✕ | first list |
| ttl | Bend it | The fading chalk (`b5`) | repairable | b5 | b5 | b5 | set B |
| test | Use it | Two years in one afternoon (`u4`) | repairable | u4 | u4 | u4 | set B |
| test | Bend it | Cut the power anywhere (`b2`) | repairable | b2 | b5 | b2 ✕ | first list |
| seat | Use it | Dibs (`u3`) | repairable | u3 | u3 | u4 ✕ | set B |
| seat | Bend it | Book a rest (`b4`) | repairable | b4 | b4 | b4 | first list |
| control | Use it | Evening mode (`u5`) | wrong | u5 | u5 | u5 | set B |
| control | Bend it | Conduct by taking notes away (`b1`) | sound | b5 | b1 | b5 ✕ | first list |
| out | Use it | One antenna, five hundred ears (`u1`) | repairable | u1 | u1 | u1 | set A |
| out | Bend it | First listener (`b4`) | repairable | b4 | b4 | b4 | set A |
| in | Use it | One fox, three times (`u5`) | repairable | u5 | u5 | u2 ✕ | set A |
| in | Bend it | A crowd plays one typewriter (`b4`) | sound | b4 | b4 | b4 | first list |
| user | Use it | The tool library (`u3`) | repairable | u5 | u3 | u3 | set B |
| user | Bend it | Duet with yesterday (`b4`) | sound | b4 | b4 | b4 | first list |
| load | Use it | The loud roof (`u4`) | repairable | u4 | u4 | u4 | set A |
| load | Bend it | Forwarding addresses (`b1`) | repairable | b1 | b1 | b1 | set B |
| timers | Use it | Three trays (`u2`) | sound | u2 | u2 | u2 | first list |
| timers | Bend it | Twelve bells, one arm (`b4`) | sound | b4 | b4 | b4 | set B |
| tenants | Use it | Other people's cartridges (`u2`) | repairable | u2 | u2 | u2 | set A |
| tenants | Bend it | Exquisite corpse (`b1`) | sound | b1 | b1 | b1 | first list |

## The seven disagreements

- **alarm, use.** The oven asks an alarm to be punctual, which it is not. The envelope shows batching, retry and "arrived while sending" in one gesture.
- **ttl, use.** Deleting an object's storage does not clear a clinic's screen. After that repair the alarm is only the cleaner. In the dressing room it is the whole point.
- **test, bend.** The year in thirty seconds speeds up time like "Two years in one afternoon". Placing the power cut is a gesture nothing else has. It is close to "Carbon paper", so the difference is kept sharp: there one chooses what to trust, here when it breaks.
- **seat, use.** The print shop is the race for the last place, which the nightclub doors already show. Dibs is about the hold running out.
- **control, bend.** Two booths compared side by side would be the third pair of lagging copies after the egg price and the timetable. The struck note is heard instead.
- **meta, bend.** One run found the double dub too close to "Duet with yesterday". In the dub the reader sees two finished texts, in the duet one moment of parting. Engineer and designer both put the dub first.
- **in, use.** The coin slot fails technically: bouncing contacts create different ids, so nothing is recognised as a repeat. The fox carries one id three times.

## Objections that changed something

- Lost memory does not switch off a lamp. In "Standby" every lamp goes dark on its own.
- A stolen bike is never stopped while riding. The question is asked at the next unlock.
- A late alarm does not lengthen the exposure in "A picture of applause", and does not lengthen a hint's life on the climbing wall. The deadline decides, not the wake-up.
- A CPU limit does not protect one tenant's data from another. Missing bindings do.
- Promoting a busy sender comes after the trouble began. "The loud roof" shows the neighbours waiting first.

## Where we did not follow a review

- **The removal question.** "Would it lose its interesting property without this Durable Object behaviour?" The brief for the engineer was too strict ("could a small server with a database do it?"), and 142 of 150 ideas failed. That was a mistake in the brief. The judge was told to ask about the behaviour, not the product. Read this way, all thirty pass: each stops making sense when the lag, the loss, the single alarm, the one decision or the early stop is taken away. None of them proves that only Cloudflare could do it.
- **The alarm example.** The engineer wrote that Cloudflare's example deletes everything after sending. The current page deletes only the keys that were sent, as the site says. The judge checked this separately and agrees. Nothing was changed.

## How the finished applications were judged

Every build was judged by a model from a different lab than its builder. The judges read and ran the code. No judge saw a picture.

| Build | Examples | Builder's lab | Judge's lab | Checks passed |
|---|---|---|---|---|
| Gallery and counter | counter | Google | OpenAI | 7 of 9 |
| Sleeping city | hib | Google | OpenAI | 4 of 8 |
| Night bus | ws | OpenAI | Google | 7 of 8 |
| Workshop | session | OpenAI | Google | 6 of 7 |
| Batch a | memory, test, ttl, user | Google | OpenAI | 3 of 7, again 3 of 7 after repairs |
| Batch b | kv, control, meta, stream | OpenAI | Zhipu | 7 of 7 |
| Batch c | alarm, timers, in, seat | Google | OpenAI | 2 of 7, again 2 of 7 after repairs |
| Batch d | out, load, tenants | OpenAI | Zhipu | 7 of 7 |

The scores do not compare across judges: the OpenAI judge was the strictest, and it never judged b or d. "Unsure" counts as not passed. In a and c that includes the full test suite, which could not be installed in the judge's sandbox, and whether a reader would recognise the drawings.

The second round on a and c no longer listed the first round's defects, but found new ones. Those were repaired as well. Nobody has judged the state after that.

The most useful finding: the rule displayed for "One envelope" lost an edit that was saved between a lost receipt and the retry, while the drawing next to it did the right thing. The builder's test did not run the rule. The rule now seals the envelope before sending, and the test executes the displayed text.

Not followed:

- **A selected option that does nothing when pressed.** "Order of arrival" is already chosen when the typewriter opens. Pressing the current choice again changes nothing anywhere else either.
- **Two whole passes before the rest is sold.** One pass is enough to hear the gap later, and it keeps the surprise within three presses.
- **Repeated messages in batch c.** They would cut a movement short, but no button in those eight applications sends a message twice.

## Too good to lose

`control-b5` a banned word that reaches one listening booth later · `seat-b3` one minute of searchlight over the city in your colour · `out-b1` shop blinds breathing with one buoy in the Atlantic · `load-b4` hear a handover go wrong as a double strike · `kv-b2` a canon whose second voice is the delay · `ttl-b2` a note that dies faster the more it is read · `memory-b4` a telephone that forgets · `alarm-b5` a lamp that admits it came late.

## Limits

One judge model ran twice. That tests whether order matters, not whether another judge would agree. Scores were never averaged across roles. The owner has not chosen any of these thirty.

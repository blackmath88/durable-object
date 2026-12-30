# Give me a body

A proposal for a later chapter. Nothing here is built. It continues [issue #5](https://github.com/blackmath88/durable-object/issues/5).

## The turn

The gallery asks: *you have this mechanism, where would you use it?* The mechanism comes first, and a venue, a camera or a street is found for it.

This chapter turns the sentence round. There is a radio. It has a name, a favourite station and a history. It has no speaker. **What does it need from the world to be heard?** The Durable Object is no longer something behind a device. The device is something the radio currently wears.

## Six sentences

The whole chapter is one page and one radio. Each sentence is spoken by the radio, and each can be tested by the reader. They come in this order because each one needs the one before it.

| The radio says | What the reader does | What becomes visible | Limit to say out loud |
|---|---|---|---|
| **I have a name.** | Opens the same name from two places. | One radio, not two. | A name is an address, not a permission. Someone who knows it still has to be allowed in. |
| **I remember my station.** | Changes the station while no hardware is connected. | The preference is written down. Playback shows as *unknown*. | A wish is not an observation. Only a report from the hardware may say "playing". |
| **I can sleep.** | Lets it get quiet. | Memory empties, the name and station stay. | Cloudflare decides when. Sleep is not a power button. |
| **I can wake.** | Sends a message, or lets the seven o'clock alarm ring. | It reads what it wrote down and carries on. | An alarm can come late, and can come twice. The bulletin needs an ID so it is not read out twice. |
| **I can reject commands.** | Takes a remote's permission away, then lets its delayed message arrive. | A refusal. The station doesn't move. | It can refuse a command. It can't make an unreachable speaker fall silent. |
| **I can change bodies.** | Unplugs unit A, plugs in unit B, then lets A's late report arrive. | Same name, station and history. A's report is refused. If B has no speaker, the radio says what it is missing. | The sound stops during the change. Identity moves at once, audio does not. |

The last picture is the first one again: a name with nothing attached. After six sentences the reader sees a radio in it.

## How it is put together

Four things stay apart, on the page and in the code:

1. **Identity**: the object's name. Never changes.
2. **Wishes**: station, volume, schedule. Written to storage, with a version number.
3. **Body**: which unit is bound now, under which number, and what it says it can do: play a stream, show text, report a button. Exactly one body has the current number. Everything with an older number is refused, which settles late reports and late commands with one rule.
4. **Observations**: what the current body last reported, and when. Without a report, the answer is "unknown", never the wish.

Changing behaviour, for example from a manual radio to a morning bulletin, changes the object and not the unit. The unit keeps a small local rule that nobody can override from outside: a local stop beats any play that was sent earlier.

The gallery's event lists carry over unchanged. The chapter needs one list, `radio:main`, with these events: `wish`, `bind`, `report`, `command`, `quiet`, `wake`, `revoke`. Every picture is computed from it.

## Which applications lead here

The reader should be able to arrive with every part already understood.

| Sentence | Prepared by |
|---|---|
| I have a name | The counter: two doors, one room |
| I remember my station | The memory example: what was only a hint, and what was the only record |
| I can sleep | Sleeping city |
| I can wake | The alarm and timer examples |
| I can reject commands | Night Bus: the late message of a lost phone |
| I can change bodies | The workshop and Relay camera: the session survives its machines |

No new category in the gallery. When the chapter exists, one line at the end of the Relay camera row can lead to it: *The camera kept its picture and changed its hands. What if something kept its name and changed its body?*

## Before building it

- **Simulation first, and labelled.** The six sentences work without hardware, in the same offline file.
- **Hardware is a separate claim.** Issue #5 describes a real unit that has played audio sent by a computer. Whether it can fetch and play a stream alone is an open question there. This chapter must not suggest that it is solved.
- **One decision for the owner:** does the radio speak in the first person on the page? This proposal recommends it for the six sentences only. Explanations stay in the site's normal voice, otherwise a metaphor starts making technical promises.
- **Finished when** someone who has never seen the site can answer: what was the radio while nothing was plugged in?

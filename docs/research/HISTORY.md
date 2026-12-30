# What can disappear while the name stays?

27 December 2026 · [Lab roadmap](../../archive/PLAN.md) · [Experiments and replay check](HISTORY-EXPERIMENTS.md) · [Application studies](APPLICATION-BOUNDARIES.md)

Imagine a record you can send a message to. Instead of reading the last ticket, changing a value and writing it back from two different computers, both computers ask the same ticket office to reserve it. The office must still check and record the reservation correctly. The address tells us where the decision belongs. It says nothing about who may ask, when to commit or what to do after a lost reply.

The architectural shift is from finding a server that holds an entity to **addressing the entity and letting the runtime find or activate its handler**. A Durable Object can handle an entire room, repository or session. A row is a useful starting analogy, and often the wrong unit of coordination.

## A history of moving responsibilities

These are related design moves in different systems. The dates anchor events and publications. They do not establish a chain of invention.

| Historical move | What moved behind the interface | What developers still decide |
|---|---|---|
| 1970s · [Smalltalk](https://worrydream.com/EarlyHistoryOfSmalltalk/) and [Hewitt, Bishop and Steiger, 1973](https://ijcai.org/proceedings/1973/31) | A receiver can choose how to handle a message. The actor formalism also addresses concurrent computation. | Protocol and behaviour. A method call need not be asynchronous. Objects alone supply neither distribution nor persistence. |
| 1986 · [Erlang work begins](https://erlang.org/download/armstrong_thesis_2003.pdf#page=15) | Lightweight processes isolate ordinary process state and exchange messages. [PIDs and registered names](https://www.erlang.org/doc/system/ref_man_processes.html) are distinct. | Which process starts, what address to use and how to handle delay. Registration can hide a replacement PID. A name alone does not restore state. |
| 1996 · [OTP project starts](https://erlang.org/download/armstrong_thesis_2003.pdf#page=18) | A supervisor implements a specified restart strategy. [OTP](https://www.erlang.org/doc/apps/stdlib/supervisor.html) and [Akka](https://doc.akka.io/libraries/akka-core/current/general/supervision.html) make fault handling a design concern in its own right. | Which failures should spread, how often to retry and what to reconstruct. Restarting a child cannot recover a fact that was never saved. |
| 2014 · [Orleans report, pp. 1–2](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/Orleans-MSR-TR-2014-41.pdf) | A [virtual actor](https://www.microsoft.com/en-us/research/project/orleans-virtual-actors/) has a logical existence independent of its current activation. Address it while dormant and the runtime can activate it. | Identity, persistence and the consequences of a repeated call. Virtual memory is the authors' analogy. An activation may reconstruct selected state rather than restore a byte-for-byte heap. |
| 2020 · [Durable Objects beta](https://blog.cloudflare.com/introducing-workers-durable-objects/) · 2024 · [SQLite storage announcement](https://blog.cloudflare.com/sqlite-in-durable-objects/) | A namespace routes calls to named stateful compute with private persistent storage. The managed runtime handles placement and activation. SQLite came later. | What must be decided together, storage writes, transaction scope, authorisation, hot keys and coordination across owners. [An external await can allow interleaving](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/). |

**Confidence boundary.** Orleans gives us a precise conceptual comparison. The reviewed sources do not establish direct influence on Cloudflare's design. [Kenton Varda explicitly describes Cloudflare OS as a successor to Sandstorm](https://news.ycombinator.com/item?id=49365536). He is discussing an application platform and its permissions and execution environment. That statement does not establish one Sandstorm-style security sandbox per Durable Object.

## The surprising turns

### A world the inhabitants could program

In [LambdaMOO](https://lambda.moo.mud.org/pub/MOO/html/ProgrammersManual_7.html), objects have verbs with their own owners and permissions. The surprising move was letting inhabitants change the behaviour of things inside their shared world. In our lab, two radios could receive the same messages and follow different house rules. Start with a tiny catalogue of validated rules. The visitor can change behaviour without granting permission to run arbitrary code.

### A connection that grants exactly one power

[E's vats and turns](https://www.erights.org/talks/promises/paper/tgc05-submitted.pdf) separate immediate local work from messages delivered later. Its capability approach raises another question. What can this reference actually do? [Sandstorm's Powerbox](https://docs.sandstorm.io/en/latest/developing/powerbox/) made connecting isolated applications a user decision. Give a guest the power to request one track without giving them the master volume control. Check the grant when a queued request arrives. A public string naming a room is different from an authority-bearing reference. Revocation of a previously delegated ability needs a mechanism such as a checked intermediary.

### A past you can interact with

[Spritely Goblins](https://files.spritely.institute/docs/guile-goblins/0.10/What-is-Goblins_003f.html) describes working with past snapshots. Give the learner a fork just before Ada's ninth request. In one future she still has permission. In the other she loses it. The lab can revisit its synthetic history. It cannot undo a printout or an external payment. This is the strongest new interaction for the existing story.

### One history, several copies of a world

[Croquet](https://www.croquet.io/croquet/croquet/index.html) coordinates replicas using shared event order and simulation time. A replica can advance a deterministic model locally. Compare that to a central room deciding and sending snapshots. In the music example, let different phones render the same score locally. Let only one owner decide who can edit. Sharing a score, ordering edits and generating sound are three different jobs.

### The cell as a teaching device

[Kay's own account](https://userpage.fu-berlin.de/~ram/pub/pub_jf47ht81Ht/doc_kay_oop_en) describes cells and networked computers as inspirations. Use the familiar circle. Ask visitors which signals it accepts and what can be known from the outside. Keep the analogy small. The code still has explicit handlers, storage and authorisation.

## What the current platform adds

- [Facets](https://developers.cloudflare.com/dynamic-workers/usage/durable-object-facets/) let a parent load a child class from a Dynamic Worker and mediate access. A named child has separate SQLite storage. The class, the child identity, and permission to reach it are separate choices. A facet is not automatically a public address, an independent host or an OTP restart policy.
- [Agent internals](https://developers.cloudflare.com/agents/agent-class/internals/) show how PartyServer and Agent layer behaviour on DurableObject. [Workspace](https://developers.cloudflare.com/agents/tools/filesystem/) and [dgit](https://github.com/littledivy/durable-git) turn a file tree or a repository into a useful coordination unit. Persisting files and resuming interrupted execution require different evidence.
- [workerd cluster mode](https://github.com/cloudflare/workerd/blob/main/site/docs-site/content/docs/cluster.md) moves deployment responsibility back to the operator. Shared bucket storage helps the runtime coordinate leadership. Hosts, routing, credentials, connectivity and failure recovery still matter.

## The decision that remains

Ask four questions before naming the object.

1. Which two actions must never both succeed?
2. Which facts must survive the loss of the running instance?
3. Who may send each command, including a command already in transit?
4. Which consequences happen elsewhere and require their own acknowledgement?

For a shared speaker, two users can each keep a favourite station. Only one selection can drive that speaker at a given instant. That is why the person, room and speaker are competing design choices.

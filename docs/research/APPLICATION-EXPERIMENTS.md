# Which experiments should we build?

27 December 2026 · [Code and claim review](APPLICATION-BOUNDARIES.md) · [Six example runs](APPLICATION-SCENARIOS.json) · [Earlier radio experiments](EXPERIMENTS.md)

**Keep the radio as the opening. Borrow Pairmodoro's shared logic immediately. Make the pixel the next physical example, and use Git to see whether the learner can transfer the idea to software.**

This is a design recommendation. It rewards visible surprises, reuse of existing controls and a checkable outcome. The ordering does not reflect stars or measured performance.

| Priority | Experiment | Why it earns a place | Depends on |
|---|---|---|---|
| Foundation | One room, two hosts | A demo and a Worker can disagree even when their screens look identical | Shared transition function and trace |
| 1 | Did the pixel change? | Two identical remote observations can hide two physical outcomes | Twin, delivery receipts |
| 2 | Two authors, one branch | A rejected write and an out-of-date list need different repairs | Versioned owners |
| 3 | The alarm that rang twice | Many deadlines, one wake slot, no time travel | Logical clock and durable schedule |
| 4 | Eight musicians, one tempo | Sharing a timeline does not require sharing Play | Radio and client clocks |
| 5 | One referee, two truthful views | The audience boundary is testable on the wire | Per-recipient projections |
| 6 | Three kinds of retry | A promise, a journal and a byte offset answer different questions | Operation and delivery IDs |
| 7 | Is the lobby empty or overloaded? | Both feel slow, but adding shards can worsen one | Scripted arrivals and queue |
| Later | Workspace, approvals and facets | Separate saved bytes, paused work and delegated execution | Local runtime evidence |

## Foundation · Same rules, different hosts

Extract one room transition that takes a saved record, command and explicit logical time. Return the next record, observable events and requested effects. Keep clocks, storage, socket delivery, alarm registration and authorisation adapters outside. Apply the same validation rules regardless of host.

- Manual host for tests and step-by-step replay. Browser host for interactive runs with an injected clock and synthetic transport. Both must call the same transition.
- Feed the four last-listener scenarios from [the first round](EXPERIMENTS.md) through both hosts. Compare saved state and ordered decisions after every action. Exclude host-specific delivery IDs from that equality.
- A future local Worker test should exercise restart, attachment restoration and alarm wiring. Browser equivalence cannot establish those properties. Pairmodoro's mock host and PartyKit's alarm restart fixture are complementary precedents.
- Do not add a separate simulation of every product below. Attach each to the existing Radio, Memory, Town, Twin or Mission experience.

## 1 · Did the pixel change?

Start from a single blue pixel, version 6. A visitor proposes orange. Show moderation as a decision before publishing version 7. Keep a physical cutaway hidden until the learner makes a prediction.

| Run | Latest approved | Latest report | Simulated device | What the sender can say |
|---|---:|---:|---:|---|
| Device offline before dispatch | 7 | 6 | 6 | This command was never sent |
| Applied, report lost | 7 | 6 | 7 | Outcome unknown |
| Read back, then delayed report 6 | 7 | 7 | 7 | Device reported 7 |

The observer sees the same version pair in the first two runs. A real device report still cannot prove that a human saw a working LED. Never expose the model's hidden device state as a sender observation. For the repair, request a report and ignore older revisions. Repeat with a one-off action such as printing a ticket. A retry now needs a durable receipt keyed by operation ID. Keep everything synthetic.

## 2 · Which copy of the score is correct?

Ada and Bo read A from the same branch. Both prepare edits. Ada commits B. Drop the catalogue update. Bo tries to replace A with C. Inspect the authoritative branch, Bo's receipt and the public list. The branch has B, Bo is refused, and the list still shows A. Refreshing the list updates the projection without rewriting history. Bo must review B before preparing another change.

**Bend** Remove the expected-version check in the toy model. Bo can now displace B unintentionally. Restore it and rerun. Move Bo to another repository with the same branch name and the writes can both succeed. This establishes independent decisions. Do not turn it into a latency benchmark. The catalogue in our exercise displays branch heads to make lag legible. dgit's inspected bookkeeping updates listing metadata.

## 3 · The alarm that rang twice

Give jobs 0, 1 and 2 deadlines of 10, 10 and 25 seconds. Show only one alarm slot. Delay the first callback to 17, then deliver it twice. The first pass completes jobs 0 and 1 and selects 25. The duplicate does no extra work. At 25 the queue empties. Model local completion records, never infer exactly-once external delivery.

**Bend** A last-minute bid extends a deadline from 30 to 40. Deliver the old wake at 30. Re-read current state and leave bidding open. In another run deliver the wake at 45 and try a bid at 41. A correct toy handler checks the actual deadline before accepting the bid. The clock determines expiry even when the alarm runs late.

**Cleanup** Replace the auction with a reminder. Compare a temporary delivery error with a permanently gone subscriber. Only the latter clears stored subscription data and the alarm. Try the same address again. Require fresh enrolment before scheduling. A retained identity is not a continuing grant.

## 4 · Eight musicians, one tempo

Give two browsers different clock offsets. Mark the same downbeat on their local clocks. Run again against a common future start in server time. Show offset estimate and residual uncertainty under asymmetric delivery. Then stop playback for one musician. Does the other stop? Compare per-person and room-wide transport policies on the same score. A shared tempo, shared transport and shared authority are independent choices. Avoid real-time audio claims from this model.

## 5 · Who gets to know?

Use an original weather station exercise. Two observers submit readings. Only a calibrated instrument may change the official value. All viewers get the official temperature. Only the operator gets exact sensor positions. First hide the positions in the interface while sending the full object. Inspect both payloads. Then project before sending. Assert that restricted fields are absent from the public payload, including replay and reconnect snapshots.

**Transfer** Give two synthetic users separate owner databases. Hold the signed-in user constant while changing the requested owner. The correct route refuses the mismatch before reaching the other store. Private SQL alone cannot make that decision.

## 6 · What does “again” mean?

| Mechanism | Repeat | Evidence |
|---|---|---|
| Shared in-flight promise | Three simultaneous reads, then one after completion | Two upstream starts if the first three overlap and succeed |
| Durable journal | Operation Q accepted, receipt lost, Q retried | One row, second reply confirms Q, zero new insertions |
| Resumable upload | Store four bytes, lose receipt, resend from offset zero | Stale offset refused, read four, resume from four |

Use only synthetic public reads in the first example. Sharing by URL alone would conflate private responses. Evict between attempts to show why a volatile map and a committed journal differ.

## 7 · One lobby, many rooms

Run arrivals at 0 and 15 seconds with a 12-second patience limit. The first player leaves before the second arrives. Repeat with 20 seconds of patience. Now split those two players into different queues and compare. Finally simulate a burst of 40 arrivals with an explicitly invented capacity of four admissions per second. Show unmatched people separately from unprocessed requests. A sparse population and a processing bottleneck have different remedies. Keep game traffic outside the lobby.

## Handoff and evidence

[APPLICATION-SCENARIOS.json](APPLICATION-SCENARIOS.json) gives six design fixtures across the first three experiments. Each action starts with logical seconds and an operation name, followed by its arguments. Jobs use zero-based indexes. Checkpoint action counts are one-based. Each run starts from a fresh copy of its seed. Expected fields are partial assertions. The fixtures are proposed inputs, not a supported import format or captured runtime traces.

The next implementation should make decisions inspectable from the first click. Record the actor, owner, expected version, observed version, decision, recipient and delivery evidence only when known. Test separately what the operator, remote and physical device can see. Keep the manual clock deterministic. No external devices or real services are needed.

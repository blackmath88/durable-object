# Measurements behind the report

30 December 2026, Mac mini, macOS 27.2, workerd 1.20261227.1. Made with `labs/workerd-cluster`. The values are in `traces/stops.runs.json` and `traces/idle.runs.json`. The full recordings of these ten stops are too large for the repository and stay local.

## Killed (SIGKILL), five times

The number after "crash" is an extra pause in milliseconds before the kill, so that the lock has a different time left.

| Run | Lock had left | First answer after | Leader and epoch | Counts |
|---|---|---|---|---|
| crash-0 | 19843 ms | 20016 ms | b1 → c2 | 1 2 3 read 3 4 5 |
| crash-1300 | 18545 ms | 18638 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| crash-1950 | 17893 ms | 17974 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| crash-2600 | 17248 ms | 17358 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| crash-650 | 19195 ms | 19253 ms | b1 → a2 | 1 2 3 read 3 4 5 |

## Asked to stop (SIGTERM), five times

Asked again every 10 milliseconds. With 150 milliseconds between questions the same measurement gave about 330, which was mostly our own pause. A polite stop isn't always without errors: some questions in between got no answer. In the hostile review's own run one question was even answered by the old leader first.

| Run | Lock had left | First answer after | Leader and epoch | Counts |
|---|---|---|---|---|
| stop-1 | 19845 ms | 43 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| stop-2 | 19852 ms | 43 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| stop-3 | 19851 ms | 42 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| stop-4 | 19853 ms | 44 ms | b1 → a2 | 1 2 3 read 3 4 5 |
| stop-5 | 19848 ms | 42 ms | b1 → a2 | 1 2 3 read 3 4 5 |

## Left alone

| Quiet for | Number in memory still there |
|---|---|
| 5 s | 3 of 3 |
| 8 s | 3 of 3 |
| 9 s | 3 of 3 |
| 10 s | 0 of 3 |
| 11 s | 0 of 3 |
| 12 s | 0 of 3 |
| 15 s | 0 of 3 |

The saved number went on in all 21.

Cloudflare's documentation of the same day says about its own service: "Currently, it is after 10 seconds of inactivity while in this state" for objects that can hibernate, and "after 70-140 seconds of inactivity" for others. Source: [Lifecycle of a Durable Object](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/).

## Examples that changed at Cloudflare

| Example | Changed | What |
|---|---|---|
| Alarms | [30 December, 06:34 UTC](https://github.com/cloudflare/cloudflare-docs/commit/ddf074ee) | Checks the answer, deletes only what was sent |
| Time To Live | [30 December, 06:24 UTC](https://github.com/cloudflare/cloudflare-docs/commit/07377075) | Only the data expires, not the object |
| Seat booking | [30 December, 00:36 UTC](https://github.com/cloudflare/cloudflare-docs/commit/29afe8d9) | Sends the seats as JSON |

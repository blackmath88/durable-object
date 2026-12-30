// Do the numbers and words in the three figures match the recordings? node check.mjs
// It can't judge arrows, alt text or whether the behaviour is general.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const at = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const trace = (n) => JSON.parse(at(`../workerd-cluster/traces/${n}.replay.json`));
const texts = (f) => {
  const svg = at(f);
  assert(/<title[^>]*>[^<]+</.test(svg) && /<desc[^>]*>[^<]+</.test(svg), `${f}: title and description`);
  assert(!/<script|https?:\/\/(?!www\.w3\.org\/2000\/svg)|animation/.test(svg), `${f}: no script, link or motion`);
  assert(svg.length < 10_000, `${f}: small enough to read`);
  return [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1].trim());
};
// The words must appear in this order.
const inOrder = (f, words) => {
  const all = texts(f);
  let from = 0;
  for (const w of words) {
    const i = all.indexOf(w, from);
    assert(i >= 0, `${f}: "${w}" is missing or out of order`);
    from = i + 1;
  }
};

const crash = trace('crash');
const cut = crash.moments.findIndex((m) => m.kind === 'signal');
const [early, late] = [crash.moments.slice(0, cut), crash.moments.slice(cut)];
const of = (list, kind, field) => list.filter((m) => m.kind === kind).map((m) => m[field]);
assert.equal(crash.moments[cut].signal, 'SIGKILL');
assert.deepEqual(of(late, 'restores', 'bytes'), of(early, 'savesCommit', 'bytes'), 'the same commits come back');
assert(Math.abs(crash.signalToFirstAnswerMs - 20_000) < 1000, 'about 20 seconds');
assert(of(late, 'claims', 'epoch')[0] && late.find((m) => m.kind === 'claims').tMs >= crash.leaseExpiresMs, 'claimed after the lease expired');
const { before, after } = crash.leader;
const [a1, a2, a3] = of(early, 'answer', 'count');
const [again, a4, a5] = of(late, 'answer', 'count');
inOrder('cluster-takeover.svg', [
  `INSTANCE ${before.node}`, `leader · epoch ${before.epoch}`, `INSTANCE ${after.node}`, `takes over · epoch ${after.epoch}`,
  `leader: ${before.node}, epoch ${before.epoch}`, ...of(early, 'savesCommit').map((_, i) => `commit ${i + 1}`),
  `answers ${a1}`, `${a2}`, `${a3}`, 'SIGKILL', `about 20 s, until the lease of ${before.node} expires`,
  `claimed: ${after.node}, epoch ${after.epoch}`, 'commits 1, 2, 3', `answers ${again}`, `then ${a4}, ${a5}`,
]);

const names = trace('names');
const told = names.moments.map((m) => (m.kind === 'answer' ? `${m.name} ${m.count}` : m.kind));
assert.deepEqual(told, ['started', 'alice 1', 'alice 2', 'bob 1', 'exit', 'files', 'started', 'alice 3', 'exit', 'files']);
const [first, second] = names.moments.filter((m) => m.kind === 'files').map((m) => m.files);
assert.deepEqual(first.map((f) => f.file), second.map((f) => f.file), 'the same two files after the restart');
const values = (files) => files.map((f) => f.rows[0].value).sort();
assert.deepEqual([values(first), values(second)], [[1, 2], [1, 3]]);
inOrder('counter-names.svg', ['1. GET /alice', '1', '2. GET /alice', '2', '3. GET /bob', '1', '5. GET /alice', '3', '_cf_KV: count = 3', '_cf_KV: count = 1']);

for (const run of trace('turns').runs) {
  const replies = run.replies.map((r) => r.after).sort();
  assert.deepEqual([replies, run.finalCount], run.pause ? [[1, 1], 1] : [[1, 2], 2]);
}
inOrder('one-object-two-requests.svg', ['PUBLISHED EXAMPLE', 'get() -> 0', 'put(1)', 'get() -> 1', 'put(2)', 'Final count: 2', 'get() -> 0', 'get() -> 0', 'put(1)', 'put(1)', 'Final count: 1']);
console.log('The three figures match the recordings');

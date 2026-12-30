import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const blocks = [...html.matchAll(/<script id="rules">([\s\S]*?)<\/script>/g)];
assert.equal(blocks.length, 1, 'Expected exactly one inline rules block');
const { ADDRESS, initial, receive, schedule, view } = runInNewContext(
  blocks[0][1] + '\n;({ ADDRESS, initial, receive, schedule, view });',
  Object.create(null),
  { filename: 'index.html#rules', timeout: 1000 }
);
const send = (state, kind, props = {}) => receive(state, { to: ADDRESS, kind, ...props });
const empty = initial();
assert.equal(view(empty).canSeat, true);
assert.strictEqual(send(empty, 'seat', { to: 'cast/other' }), empty);
const held = send(empty, 'seat');
assert.equal(held.memory.top, '↑');
assert.equal(held.disk.mould, 'ribbed spiral');
assert.equal(empty.disk.mould, null);
assert.equal(schedule(held).length, 0);
assert.match(view(held).castLabel, /unknown/i);
const idle = send(held, 'release');
const plan = schedule(idle);
assert.ok(plan.every((entry, i) => !i || entry.after > plan[i - 1].after));
assert.ok(plan.at(-1).after < 10000);
const [sleep] = plan.filter(e => e.kind === 'host-sleep');
const [ring, retry] = plan.filter(e => e.kind === 'alarm');
assert.equal(ring.id, retry.id);
assert.strictEqual(send(idle, 'alarm', { id: 'foreign-alarm' }), idle);

const sleeping = send(idle, sleep.kind);
assert.equal(sleeping.awake, false);
assert.equal(sleeping.memory, null);
assert.equal(view(sleeping).missing, true);
assert.equal(view(sleeping).mark, 'lost');
assert.strictEqual(sleeping.disk, idle.disk);
assert.match(view(sleeping).castLabel, /unknown/i);
assert.equal(view(sleeping).cast, false);

const wake = send(sleeping, ring.kind, { id: ring.id });
assert.equal(wake.awake, true);
assert.equal(wake.disk.receipt.cast, idle.disk.mould);
assert.equal(wake.disk.receipt.top, null);
assert.equal(wake.disk.alarm, null);
assert.equal(view(wake).cast, true);
assert.equal(view(wake).mould, 'impression');
assert.equal(view(wake).missing, true);
assert.strictEqual(send(wake, retry.kind, { id: retry.id }), wake);
assert.strictEqual(send(wake, 'seat'), wake);

// The loss requires a host sleep, not the mere arrival of an alarm.
const awakeRing = send(idle, ring.kind, { id: ring.id });
assert.equal(awakeRing.disk.receipt.top, '↑');
assert.equal(view(awakeRing).missing, false);
console.log('Rules pass: ordered impression and cast, host sleep and loss, unknown before report, duplicate alarm.');

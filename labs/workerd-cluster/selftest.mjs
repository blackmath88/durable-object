import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { startBucket } from './bucket.mjs';
import { verify } from './verify.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const readTrace = async (path) => JSON.parse(await readFile(path, 'utf8'));
const bucket = await startBucket({ onEvent: () => {} });
try {
  const url = bucket.url + '/lab/explicit';
  const put = (body, headers) => fetch(url, { method: 'PUT', body, headers });
  const contenders = await Promise.all(['one', 'two'].map((body) => put(body, { 'If-None-Match': '*' })));
  assert.deepEqual(contenders.map((r) => r.status).sort(), [200, 412]);
  const [winner] = contenders.filter((r) => r.status === 200);
  assert(winner.headers.get('date'));
  const first = winner.headers.get('etag');
  const get = await fetch(url);
  assert.equal(get.headers.get('etag'), first);
  assert.equal(await get.text(), contenders[0].status === 200 ? 'one' : 'two');
  const list = await fetch(bucket.url + '/lab?list-type=2&prefix=explicit');
  assert.match(await list.text(), /<Key>explicit<\/Key>/);
  const replace = await put('updated', { 'If-Match': first });
  assert.equal(replace.status, 200);
  assert.notEqual(replace.headers.get('etag'), first);
  assert.equal((await put('bad', { 'If-Match': first })).status, 412);
  assert.equal(await (await fetch(url)).text(), 'updated');
  assert.equal((await fetch(url, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(url)).status, 404);
  console.log('PASS bucket CAS race, current and stale ETags, read/list after write, Date and delete');
} finally { await bucket.close(); }

const original = await readTrace(join(root, 'traces/crash.json'));
verify(original);
const scratch = await mkdtemp(join(tmpdir(), 'cluster-lab-selftest-'));
try {
  const old = original.events.find((e) => e.source === 'client' && e.kind === 'reply' &&
    e.body === '{"path":"/alice","count":4}');
  assert(old);
  const mutations = [
    ['repeat-after-crash', (t) => { t.events[old.id - 1].body = '{"path":"/alice","count":3}'; }, /acknowledged count/],
    ['skip-after-crash', (t) => { t.events[old.id - 1].body = '{"path":"/alice","count":5}'; }, /acknowledged count/],
    ['lost-recovered-state', (t) => {
      const readId = t.inferred.find((i) => i.kind === 'clientRecovery').firstReadWithSuccessorOpen;
      t.events[readId - 1].body = '{"path":"/alice","count":2}';
    }, /2 !== 3/],
    ['competing-leader-in-same-epoch', (t) => {
      const claim = t.events.find((e) => e.method === 'PUT' && e.key?.endsWith('/leader.json') &&
        e.status === 200 && JSON.parse(e.requestRecord).epoch === 2);
      claim.requestRecord = JSON.stringify({ ...JSON.parse(claim.requestRecord), epoch: 1 });
    }, /two leaders/],
  ];
  for (const [label, mutate, reason] of mutations) {
    const changed = structuredClone(original);
    mutate(changed);
    const file = join(scratch, label + '.json');
    await writeFile(file, JSON.stringify(changed));
    const result = spawnSync(process.execPath, ['verify.mjs', file], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, reason);
    console.log('PASS verifier rejected ' + label);
  }
} finally { await rm(scratch, { recursive: true, force: true }); }

const name = 'interrupt-' + randomUUID();
const output = join(root, 'checks', name + '.json');
const child = spawn(process.execPath, ['lab.mjs', 'crash', name], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
let stdout = '', stderr = '', targetSent = false;
let interrupt;
child.stdout.setEncoding('utf8').on('data', (data) => {
  stdout += data;
  if (!targetSent && stdout.includes('Sent SIGKILL to ')) {
    targetSent = true;
    interrupt = setTimeout(() => child.kill('SIGINT'), 220);
  }
});
child.stderr.setEncoding('utf8').on('data', (data) => { stderr += data; });
const timer = setTimeout(() => child.kill('SIGINT'), 15000);
try {
  const [code, signal] = await once(child, 'close');
  assert(targetSent && code === 130 && signal === null, stdout + stderr);
  const trace = await readTrace(output);
  assert.equal(trace.outcome, 'interrupted');
  const starts = trace.events.filter((e) => e.source === 'process' && e.kind === 'start');
  assert.equal(starts.length, 3);
  assert(trace.events.some((e) => e.purpose === 'recoveryProbe'));
  const address = trace.events.find((e) => e.source === 'bucket' && e.kind === 'listen').address;
  for (const s of starts) {
    assert(trace.events.some((e) => e.kind === 'exit' && e.pid === s.pid));
    assert.throws(() => process.kill(s.pid, 0), { code: 'ESRCH' });
  }
  for (const addressToCheck of [address, ...starts.flatMap((s) => [s.http, s.cluster])]) {
    const [host, port] = addressToCheck.split(':');
    const socket = createConnection({ host, port: Number(port) });
    try { await assert.rejects(once(socket, 'connect'), { code: 'ECONNREFUSED' }); }
    finally { socket.destroy(); }
  }
  if (process.argv.includes('--keep-interrupt')) {
    await mkdir(join(root, 'checks'), { recursive: true });
    await rename(output, join(root, 'checks', 'interrupt.json'));
  }
  console.log('PASS SIGINT mid-recovery: exit 130, 3 child PIDs gone, all 7 ports refused connections');
} finally {
  clearTimeout(timer);
  clearTimeout(interrupt);
  await rm(output, { force: true });
}

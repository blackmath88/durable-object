import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { createConnection, createServer } from 'node:net';
import { arch, platform, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { startBucket } from './bucket.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const HOST = '127.0.0.1';
// A polite stop is over in milliseconds, so ask often. Otherwise the pause between questions is what gets measured.
const pollMs = process.argv[2] === 'handover' ? 10 : 150;
const die = (message) => { throw new Error(message); };
const experiment = process.argv[2] ?? '';
const traceName = process.argv[3] ?? experiment;
const phaseMs = Number(process.argv[4] ?? 0);
const experiments = ['storage', 'names', 'crash', 'crash-minimal', 'handover', 'stale'];
if (!experiments.includes(experiment) || !/^[a-z][a-z0-9-]*$/.test(traceName) ||
    !Number.isInteger(phaseMs) || phaseMs < 0 || phaseMs > 2900 || process.argv.length > 5 ||
    (phaseMs && experiment !== 'crash')) {
  die('Usage: node lab.mjs storage|names|crash|crash-minimal|handover|stale [trace-name [crash-delay-ms]]');
}
if (process.versions.node.split('.')[0] !== '25') die('Use Node 25');
if (!['linux', 'darwin'].includes(platform())) die('This lab requires Linux or macOS signals');

const workerd = await realpath(join(root, 'node_modules/.bin/workerd'));
const esbuild = await realpath(join(root, 'node_modules/.bin/esbuild'));
const origin = performance.now();
const startedUnixMs = Date.now();
const trace = {
  schema: 1, experiment, traceName, startedUnixMs, crashDelayMs: phaseMs, pollMs,
  timestamp: 'tMs is monotonic elapsed milliseconds; unixMs is wall time; wallMs is wall time minus startedUnixMs',
  platform: { os: platform(), arch: arch(), kernel: release(), node: process.version },
  workerd: {
    package: JSON.parse(await readFile(join(root, 'node_modules/workerd/package.json'), 'utf8')).version,
    version: execFileSync(workerd, ['--version'], { encoding: 'utf8' }).trim(),
  },
  events: [], inferred: [],
};
const event = (source, kind, fields = {}) => {
  const unixMs = Date.now();
  const entry = { id: trace.events.length + 1, tMs: Math.round(performance.now() - origin),
    unixMs, wallMs: unixMs - startedUnixMs, source, kind, ...fields };
  trace.events.push(entry);
  return entry;
};
const infer = (kind, basis, fields) => trace.inferred.push({ kind, basis, ...fields });
const controller = new AbortController();
const live = new Set();
const stop = (signal) => {
  process.exitCode = signal === 'SIGINT' ? 130 : 143;
  controller.abort(new Error(signal));
};
const onInt = () => stop('SIGINT');
const onTerm = () => stop('SIGTERM');
process.on('SIGINT', onInt);
process.on('SIGTERM', onTerm);
const active = () => controller.signal.throwIfAborted();
const pause = (ms) => sleep(ms, undefined, { signal: controller.signal });
let bucket, workspace, project, failure;
let nextRequest = 0;
const clusterKey = randomBytes(32).toString('hex');
const endpoint = (port) => HOST + ':' + port;

// Reserve together so workerd's two listeners cannot receive the same port.
// The small release-to-bind race is surfaced as a startup failure.
async function ports(n) {
  const listeners = [];
  try {
    for (let i = 0; i < n; i++) {
      const s = createServer();
      await new Promise((ok, no) => { s.once('error', no); s.listen(0, HOST, ok); });
      listeners.push(s);
    }
    return listeners.map((s) => s.address().port);
  } finally {
    await Promise.all(listeners.map((s) => new Promise((ok) => s.close(ok))));
  }
}

async function launch(label, clustered, prior) {
  const [httpPort, clusterPort] = await ports(clustered ? 2 : 1);
  const data = prior?.data ?? join(workspace, label);
  await mkdir(data, { recursive: true });
  active();
  const args = ['serve', 'cloudflare.config.json', '--data-dir', data, '-s', 'http=' + endpoint(httpPort)];
  // Deliberate allowlist: don't forward the caller's AWS/proxy/etc. environment.
  const env = { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: workspace, TMPDIR: workspace,
    TZ: 'UTC', WORKERD_ESBUILD: esbuild };
  if (clustered) {
    args.push('--experimental', '--cluster-addr', endpoint(clusterPort));
    Object.assign(env, {
      AWS_ENDPOINT_URL: bucket.url + '/via/' + label,
      AWS_REGION: 'us-east-1', AWS_VIRTUAL_HOSTED_STYLE_REQUEST: 'false',
      // Only fixed pretend signing inputs, recognized by no external service.
      AWS_ACCESS_KEY_ID: 'loopback-test-only', AWS_SECRET_ACCESS_KEY: 'not-an-aws-secret',
      WORKERD_CLUSTER_BUCKET: 's3://lab/cluster', WORKERD_CLUSTER_KEY: clusterKey,
    });
  }
  const child = spawn(workerd, args, { cwd: project, env,
    stdio: ['ignore', 'ignore', 'pipe'] });
  const node = { label, child, httpPort, clusterPort, data };
  live.add(node);
  child.once('spawn', () => {
    node.start = event('process', 'start', { node: label, pid: child.pid,
      http: endpoint(httpPort), cluster: clusterPort ? endpoint(clusterPort) : null });
  });
  let pending = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    pending += chunk;
    let newline;
    while ((newline = pending.indexOf('\n')) >= 0) {
      event('stderr', 'line', { node: label, pid: child.pid, text: pending.slice(0, newline) });
      pending = pending.slice(newline + 1);
    }
  });
  child.stderr.once('end', () => {
    if (pending) event('stderr', 'line', { node: label, pid: child.pid, text: pending });
  });
  node.closed = new Promise((ok) => {
    child.once('error', (error) => event('process', 'error', { node: label, error: error.message }));
    child.once('exit', (code, signal) => {
      node.exit = event('process', 'exit', { node: label, pid: child.pid, code, signal });
    });
    child.once('close', () => { live.delete(node); ok(); });
  });
  return node;
}

function signal(node, signal, reason = 'experiment') {
  const sent = node.child.kill(signal);
  return event('process', 'signal', { node: node.label, pid: node.child.pid, signal, sent, reason });
}

// One HTTP request per connection. No automatic replay, redirect, or pooling.
function request(node, path, { port = node.httpPort, purpose, timeoutMs = 1000, waiting = false,
  readOnly = false } = {}) {
  active();
  const requestId = ++nextRequest;
  const headers = readOnly ? { 'x-cluster-lab-probe': 'read' } : {};
  const start = event('client', 'request', { requestId, method: 'GET', path, purpose, node: node.label,
    address: endpoint(port), timeoutMs, headers });
  return new Promise((resolve) => {
    let response, chunks = [], done = false;
    const req = get({ host: HOST, port, path, headers, agent: false, signal: controller.signal }, (res) => {
      response = res;
      event('client', 'headers', { requestId, status: res.statusCode });
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => finish('reply', { status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', (e) => finish('error', { error: e.code ?? e.name, message: e.message }));
    });
    const timer = setTimeout(() => {
      finish('timeout', { message: 'Lab deadline; request outcome is unknown' });
      req.destroy();
    }, timeoutMs);
    const heartbeat = waiting ? setInterval(() => {
      event('client', 'pending', { requestId, headersSeen: Boolean(response) });
    }, 1000) : undefined;
    const finish = (kind, fields) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(heartbeat);
      resolve({ start, end: event('client', kind, { requestId, ...fields }) });
    };
    req.on('error', (e) => finish('error', { error: e.code ?? e.name, message: e.message }));
  });
}

async function ready(node) {
  const deadline = performance.now() + 10000;
  while (performance.now() < deadline) {
    active();
    if (!live.has(node)) die(node.label + ' exited during startup; see stderr in trace');
    const { end } = await request(node, '/ready', { port: node.clusterPort, purpose: 'ready' });
    if (end.kind === 'reply' && end.status === 200) return end;
    await pause(80);
  }
  die('Startup deadline: ' + node.label);
}

async function localReady(node) {
  const deadline = performance.now() + 10000;
  while (performance.now() < deadline) {
    active();
    if (!live.has(node)) die(node.label + ' exited during startup; see stderr in trace');
    const ok = await new Promise((resolve) => {
      const socket = createConnection({ host: HOST, port: node.httpPort });
      socket.once('connect', () => {
        event('client', 'tcpConnect', { node: node.label, address: endpoint(node.httpPort) });
        socket.destroy();
        resolve(true);
      });
      socket.once('error', (e) => {
        event('client', 'tcpError', { node: node.label, address: endpoint(node.httpPort), error: e.code });
        resolve(false);
      });
    });
    if (ok) return;
    await pause(80);
  }
  die('Startup deadline: ' + node.label);
}

function countOf(result) {
  if (result.end.kind !== 'reply' || result.end.status !== 200) return null;
  const body = JSON.parse(result.end.body);
  if (body.path !== result.start.path || !Number.isSafeInteger(body.count) || body.count < 0 ||
      (body.count === 0 && !result.start.headers['x-cluster-lab-probe'])) {
    die('Unexpected counter reply at event ' + result.end.id);
  }
  return body.count;
}

function findLeader(key) {
  const e = trace.events.filter((e) => e.source === 'bucket' && e.method === 'PUT' &&
    e.appliedUnixMs !== undefined && e.key.endsWith('/leader.json') && (!key || e.key === key))
    .sort((a, b) => b.storeSeq - a.storeSeq)[0];
  if (!e) die('Could not observe leader.json');
  return { e, data: JSON.parse(e.requestRecord) };
}

function leases(nodeId) {
  return trace.events.filter((e) => e.source === 'bucket' && e.method === 'PUT' &&
    e.appliedUnixMs !== undefined && e.key.endsWith('/nodes/' + nodeId + '.json'))
    .sort((a, b) => a.storeSeq - b.storeSeq)
    .map((e) => ({ e, data: JSON.parse(e.requestRecord) }));
}

function resolveNode(record, nodes) {
  const lease = leases(record.data.node).at(-1);
  const node = lease && nodes.find((n) => n.start?.cluster === lease.data.address);
  if (!node || lease.e.via !== node.label || record.e.via !== node.label) {
    die('Unable to match leader identity to its lease, endpoint and PID');
  }
  return { lease, node };
}

async function transition() {
  const nodes = [];
  for (const label of ['a', 'b', 'c']) {
    const node = await launch(label, true);
    await ready(node);
    nodes.push(node);
  }
  const write = (node) => request(node, '/alice', { purpose: 'counter', timeoutMs: 12000 });
  const prime = [];
  for (const node of [nodes[1], nodes[0], nodes[2]]) {
    const reply = await write(node);
    if (countOf(reply) !== prime.length + 1) die('Unexpected initial count');
    prime.push(reply);
  }
  if (phaseMs) await pause(phaseMs);
  const before = findLeader();
  const { node: old, lease } = resolveNode(before, nodes);
  const survivors = nodes.filter((n) => n !== old);
  const expectedSignal = { crash: 'SIGKILL', handover: 'SIGTERM', stale: 'SIGSTOP' }[experiment];
  const disruption = signal(old, expectedSignal);
  if (!disruption.sent) die('Could not signal the observed leader');
  console.log('Sent ' + expectedSignal + ' to ' + old.label + ' (PID ' + old.child.pid + ', epoch ' +
    before.data.epoch + ')');
  if (experiment === 'stale' && platform() === 'linux') {
    let seen;
    for (let i = 0; i < 20; i++) {
      const state = (await readFile('/proc/' + old.child.pid + '/status', 'utf8'))
        .match(/^State:\s+(.*)$/m)?.[1];
      if (state) event('process', 'state', { node: old.label, pid: old.child.pid, state,
        observer: 'linux-proc-status' });
      if (state?.startsWith('T ')) { seen = true; break; }
      await pause(5);
    }
    if (!seen) die('Linux did not report the SIGSTOP target as stopped');
  }
  const probes = [];
  let firstAnswer, recovered, after, replacement;
  const deadline = performance.now() + 43000;
  while (performance.now() < deadline) {
    const r = await request(survivors[probes.length % survivors.length], '/alice',
      { purpose: 'recoveryProbe', readOnly: true, timeoutMs: 9000, waiting: true });
    probes.push(r);
    const count = countOf(r);
    if (count !== null) {
      firstAnswer ??= r;
      if (count !== 3) die('Read-only probe observed unexpected count ' + count);
      const current = findLeader(before.e.key);
      if (current.data.epoch > before.data.epoch && current.data.epoch === current.data.from &&
          current.data.node && current.data.node !== before.data.node) {
        recovered = r;
        after = current;
        replacement = resolveNode(after, nodes);
        break;
      }
    }
    await pause(pollMs);
  }
  if (!recovered) die('No observed takeover with a successful state read');
  if (experiment === 'stale') {
    const newestOldLease = leases(before.data.node).at(-1);
    if (Date.now() <= newestOldLease.data.expires_ms) die('Old lease has not expired');
    const resume = signal(old, 'SIGCONT');
    if (!resume.sent) die('Failed to resume the old leader');
    const answer = await request(old, '/ready', { port: old.clusterPort, purpose: 'resumedReady' });
    const result = await waitClosed(old, 3500);
    const fenceLine = trace.events.find((e) => e.source === 'stderr' && e.pid === old.child.pid &&
      e.id > resume.id && e.text.includes('lease lapsed'));
    infer('resumedOldProcess', [newestOldLease.e.id, after.e.id, resume.id, answer.end.id,
      ...(fenceLine ? [fenceLine.id] : []), ...(result ? [old.exit.id] : [])],
      { exitedBeforeCleanup: result, leaseLapseReported: Boolean(fenceLine) });
  }
  const followup = [];
  for (const node of survivors) {
    const r = await write(node);
    if (countOf(r) !== 4 + followup.length) die('Unexpected post-failure count');
    followup.push(r);
  }
  if (experiment !== 'stale') {
    if (!await waitClosed(old, experiment === 'handover' ? 10000 : 1500)) {
      die('Target did not exit after ' + expectedSignal);
    }
    if (experiment === 'crash' && old.exit.signal !== 'SIGKILL') die('Target exit was not SIGKILL');
  }
  infer('leaderChange', [old.start.id, lease.e.id, before.e.id, disruption.id,
    replacement.node.start.id, replacement.lease.e.id, after.e.id],
  { objectKey: before.e.key, from: { label: old.label, node: before.data.node, epoch: before.data.epoch },
    to: { label: replacement.node.label, node: after.data.node, epoch: after.data.epoch } });
  const firstHeaders = trace.events.find((e) => e.kind === 'headers' &&
    probes.some((r) => r.start.requestId === e.requestId));
  infer('clientRecovery', [disruption.id, lease.e.id, after.e.id,
    ...(firstHeaders ? [firstHeaders.id] : []), ...probes.flatMap((r) => [r.start.id, r.end.id])],
    { firstSuccessfulRead: firstAnswer.end.id, firstReadWithSuccessorOpen: recovered.end.id,
      signalToFirstSuccessfulReadMs: firstAnswer.end.tMs - disruption.tMs,
      signalToFirstReadWithSuccessorOpenMs: recovered.end.tMs - disruption.tMs,
      signalToFirstHttpHeadersMs: firstHeaders ? firstHeaders.tMs - disruption.tMs : null,
      oldLeaseRemainingAtSignalMs: lease.data.expires_ms - disruption.unixMs });
  infer('countContinuity', [...prime, recovered, ...followup].map((r) => r.end.id),
    { acknowledgedWrites: [...prime, ...followup].map(countOf), recoveredRead: countOf(recovered) });
  console.log(experiment + ': ' + old.label + ' epoch ' + before.data.epoch + ' → ' + replacement.node.label +
    ' epoch ' + after.data.epoch + '; first successful read ' + (firstAnswer.end.tMs - disruption.tMs) +
    ' ms after signal; counts 1, 2, 3 → read 3 → 4, 5');
}

async function crashMinimal() {
  const a = await launch('a', true);
  await ready(a);
  const b = await launch('b', true);
  await ready(b);
  const prime = await request(a, '/alice', { purpose: 'counter', timeoutMs: 12000 });
  if (countOf(prime) !== 1) die('Minimal run expected first increment to be 1');
  const before = findLeader();
  const { node: old, lease } = resolveNode(before, [a, b]);
  const s = signal(old, 'SIGKILL');
  if (!s.sent || !await waitClosed(old, 1500) || old.exit.signal !== 'SIGKILL') die('SIGKILL not observed');
  const probe = await request(old === a ? b : a, '/alice',
    { purpose: 'recoveryProbe', readOnly: true, timeoutMs: 9000, waiting: true });
  if (probe.start.unixMs >= lease.data.expires_ms) die('Minimal probe started after lease expiry');
  infer('singleProbeBeforeExpiry', [prime.end.id, old.start.id, lease.e.id, before.e.id, s.id,
    old.exit.id, probe.start.id, probe.end.id], {
    leaseRemainingAtRequestMs: lease.data.expires_ms - probe.start.unixMs,
    requestElapsedMs: probe.end.tMs - probe.start.tMs,
  });
  console.log('Single read probe: ' + probe.end.kind + ' ' + (probe.end.error ?? probe.end.status ?? '') +
    ' in ' + (probe.end.tMs - probe.start.tMs) + ' ms');
}

async function waitClosed(node, ms) {
  const timeout = new AbortController();
  try {
    return await Promise.race([node.closed.then(() => true),
      sleep(ms, false, { signal: AbortSignal.any([controller.signal, timeout.signal]) })]);
  } finally { timeout.abort(); }
}

async function names() {
  let node = await launch('a', false);
  await localReady(node);
  const replies = [];
  for (const path of ['/alice', '/alice', '/bob']) {
    replies.push(await request(node, path, { purpose: 'counter' }));
  }
  const stopped = signal(node, 'SIGINT');
  if (!await waitClosed(node, 3000)) die('Single instance did not stop on SIGINT');
  active();
  node = await launch('a', false, node);
  await localReady(node);
  replies.push(await request(node, '/alice', { purpose: 'counter' }));
  const counts = replies.map(countOf);
  if (counts.join() !== '1,2,1,3') die('Names sequence did not match: ' + counts.join(', '));
  infer('nameIsolationAndRestart', [stopped.id, node.start.id, ...replies.map((r) => r.end.id)], { counts });
  console.log(counts.join(', '));
}

async function storage() {
  const node = await launch('a', true);
  const isReady = await ready(node);
  const probe = trace.events.find((e) => e.source === 'bucket' && e.method === 'PUT' &&
    e.key.endsWith('.probe') && e.status === 200)?.key;
  if (!probe) die('No observed startup probe');
  const probeEvents = trace.events.filter((e) => e.source === 'bucket' && (
    e.key === probe || e.query?.prefix === probe));
  const puts = probeEvents.filter((e) => e.method === 'PUT');
  const list = probeEvents.find((e) => e.status === 200 && e.listedKeys?.includes(probe));
  const deleted = probeEvents.find((e) => e.method === 'DELETE' && e.status === 204);
  if (puts.map((e) => e.status).join() !== '200,412,200,412' || !list || !deleted) {
    die('Unexpected startup probe transcript');
  }
  infer('startupProbeAccepted', [...probeEvents.map((e) => e.id), isReady.id], { probe });
  console.log('workerd /ready: 200; startup probe: 200, 412, 200, 412; list saw key; DELETE 204');
}

try {
  workspace = await mkdtemp(join(tmpdir(), 'workerd-cluster-lab-'));
  project = join(workspace, 'counter');
  await mkdir(project);
  for (const file of ['index.js', 'cloudflare.config.json']) {
    await copyFile(join(root, 'counter', file), join(project, file));
  }
  if (experiment !== 'names') {
    bucket = await startBucket({ onEvent: (entry) => event('bucket', 'request', {
      ...entry, startedWallMs: entry.startedUnixMs - startedUnixMs,
    }) });
    event('bucket', 'listen', { address: new URL(bucket.url).host });
  }
  if (experiment === 'storage') await storage();
  else if (experiment === 'names') await names();
  else if (experiment === 'crash-minimal') await crashMinimal();
  else await transition();
  active();
  trace.outcome = 'complete';
} catch (error) {
  failure = error;
  trace.outcome = controller.signal.aborted ? 'interrupted' : 'failed';
  trace.error = error.message;
} finally {
  const children = [...live];
  for (const n of children) if (!n.exit && n.child.pid) signal(n, 'SIGKILL', 'cleanup');
  await Promise.all(children.map((n) => n.closed));
  if (bucket) {
    await bucket.close();
    event('bucket', 'close', { address: new URL(bucket.url).host });
  }
  if (workspace) await rm(workspace, { recursive: true, force: true });
  process.off('SIGINT', onInt);
  process.off('SIGTERM', onTerm);
}
if (experiment === 'handover' && trace.outcome === 'complete') {
  const crash = await readFile(join(root, 'traces/crash.json'), 'utf8').then(JSON.parse, () => null);
  const waited = (t) => t.inferred.find((i) => i.kind === 'clientRecovery').signalToFirstSuccessfulReadMs;
  if (crash?.outcome === 'complete') console.log(`${waited(crash) - waited(trace)} ms sooner than the recorded crash`);
}
// An interrupted or failed run never replaces a complete one.
const destination = join(root, trace.outcome === 'complete' ? 'traces' : 'checks', traceName + '.json');
const temporary = destination + '.' + process.pid + '.tmp';
for (const d of ['traces', 'checks']) await mkdir(join(root, d), { recursive: true });
await writeFile(temporary, JSON.stringify(trace, null, 2) + '\n');
await rename(temporary, destination);
console.log('Trace: ' + destination);
if (failure) {
  console.error(failure.message);
  process.exitCode ||= 1;
}

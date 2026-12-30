import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const isBucket = (e) => e.source === 'bucket' && e.kind === 'request';
const put = (e) => isBucket(e) && e.method === 'PUT' && e.status === 200 &&
  Number.isSafeInteger(e.appliedUnixMs);
const terminal = new Set(['reply', 'error', 'timeout']);
const rec = (e, field = 'requestRecord') => JSON.parse(e[field]);
const assertSequence = (actual, expected, message) => assert.deepEqual(actual, expected, message);
// workerd src/workerd/server/cluster/log.rs:641–672, not decimal key segments.
const epochDir = (epoch) => {
  const hex = epoch.toString(16);
  return String.fromCharCode(123 - hex.length) +
    [...hex].map((c) => (15 - parseInt(c, 16)).toString(16)).join('');
};

function storageCheck(bucket, via) {
  const writes = bucket.filter((e) => e.via === via && e.key.endsWith('.probe') && e.method === 'PUT');
  assertSequence(writes.map((e) => e.status), [200, 412, 200, 412], 'startup probe PUT results');
  const [create, duplicate, replace, stale] = writes;
  assert(writes.every((e) => e.key === create.key && e.delivery === 'finish'));
  assert.equal(create.condition.ifNoneMatch, '*');
  assert.equal(duplicate.condition.ifNoneMatch, '*');
  assert.equal(replace.condition.ifMatch, create.etag);
  assert.equal(stale.condition.ifMatch, create.etag);
  assert(create.etag && replace.etag && create.etag !== replace.etag);
  assert(bucket.some((e) => e.via === via && e.status === 200 && e.query.prefix === create.key &&
    e.listedKeys?.includes(create.key) && e.storeSeq > create.storeSeq && e.storeSeq < duplicate.storeSeq));
  assert(bucket.some((e) => e.via === via && e.method === 'DELETE' && e.status === 204 &&
    e.key === create.key && e.storeSeq > stale.storeSeq));
}

export function verify(t) {
  assert.equal(t.schema, 1);
  assert.equal(t.outcome, 'complete', 'trace does not represent a complete experiment');
  assert.equal(t.workerd.package, '1.20261227.1');
  assert.match(t.workerd.version, /^workerd 2026-12-27(?:\n|$)/);
  assert.match(t.platform.node, /^v25\./);
  const events = t.events;
  for (const e of events) {
    if (isBucket(e) && e.method === 'PUT' && e.status === 200) assert(put(e), 'accepted write without a time at event ' + e.id);
    if (e.source === 'client' && e.kind === 'request') {
      assert(['ready', 'resumedReady', 'counter', 'recoveryProbe'].includes(e.purpose), 'unknown request purpose at event ' + e.id);
    }
  }
  assert(events.length > 0);
  let time = -1;
  const calls = new Map(), children = new Map();
  for (const [i, e] of events.entries()) {
    assert.equal(e.id, i + 1);
    assert(Number.isSafeInteger(e.tMs) && e.tMs >= time);
    assert(Number.isSafeInteger(e.unixMs) && e.wallMs === e.unixMs - t.startedUnixMs);
    time = e.tMs;
    assert(['client', 'bucket', 'process', 'stderr'].includes(e.source));
    if (e.source === 'process') {
      if (e.kind === 'start') {
        assert(!children.has(e.pid));
        assert.match(e.http, /^127\.0\.0\.1:\d+$/);
        if (e.cluster !== null) assert.match(e.cluster, /^127\.0\.0\.1:\d+$/);
        children.set(e.pid, { start: e });
      } else {
        const child = children.get(e.pid);
        assert(child && child.start.node === e.node && !child.exit);
        if (e.kind === 'exit') child.exit = e;
        else assert(['signal', 'state'].includes(e.kind));
      }
    }
    if (e.source !== 'client' || e.kind.startsWith('tcp')) continue;
    if (e.kind === 'request') {
      assert(!calls.has(e.requestId));
      const owner = [...children.values()].find((c) => !c.exit && c.start.node === e.node &&
        [c.start.http, c.start.cluster].includes(e.address));
      // The first readiness attempt may precede the asynchronous 'spawn' callback.
      assert(owner || (e.purpose === 'ready' && events.some((s) => s.kind === 'start' &&
        s.node === e.node && s.cluster === e.address)));
      calls.set(e.requestId, { start: e });
    } else {
      const c = calls.get(e.requestId);
      assert(c && !c.end, 'client event without a live call');
      if (e.kind === 'headers') {
        assert(!c.headers);
        c.headers = e;
      } else if (terminal.has(e.kind)) {
        c.end = e;
        if (e.kind === 'reply') assert.equal(e.status, c.headers?.status);
      } else {
        assert.equal(e.kind, 'pending');
        assert.equal(e.headersSeen, Boolean(c.headers));
      }
    }
  }
  for (const c of children.values()) assert(c.exit, 'child exit not observed');
  for (const c of calls.values()) assert(c.end, 'request completion not observed');
  for (const i of t.inferred) {
    assert(i.basis.length > 0 && i.basis.every((id) => Number.isSafeInteger(id) && events[id - 1]?.id === id));
  }
  const callList = [...calls.values()];
  const starts = [...children.values()].map((c) => c.start);
  const bucket = events.filter(isBucket).sort((a, b) => (a.storeSeq ?? Infinity) - (b.storeSeq ?? Infinity));
  const seqs = bucket.filter((e) => e.storeSeq !== undefined);
  assert(seqs.every((e, i) => Number.isSafeInteger(e.storeSeq) && e.storeSeq > (seqs[i - 1]?.storeSeq ?? 0)));
  assert.equal(new Set(bucket.map((e) => e.requestId)).size, bucket.length);
  if (t.experiment !== 'names') {
    const b = events.find((e) => e.source === 'bucket' && e.kind === 'listen');
    assert.match(b.address, /^127\.0\.0\.1:\d+$/);
    assert(events.some((e) => e.source === 'bucket' && e.kind === 'close' && e.address === b.address));
    for (const s of starts) {
      storageCheck(bucket, s.node);
      assert(callList.some((c) => c.start.address === s.cluster && c.start.path === '/ready' &&
        c.start.purpose === 'ready' && c.end.kind === 'reply' && c.end.status === 200));
    }
  }
  if (t.experiment === 'storage') {
    assert.equal(starts.length, 1);
    return 'storage probe and readiness';
  }
  const writes = callList.filter((c) => c.start.purpose === 'counter');
  const count = (c) => {
    assert(c.end.kind === 'reply' && c.end.status === 200, 'expected a full HTTP 200 counter reply');
    const body = JSON.parse(c.end.body);
    assert.equal(body.path, c.start.path);
    assert(Number.isSafeInteger(body.count) && body.count >= 0);
    return body.count;
  };
  const counters = new Map();
  for (const w of writes) {
    assert(!w.start.headers['x-cluster-lab-probe']);
    const expected = (counters.get(w.start.path) ?? 0) + 1;
    assert.equal(count(w), expected, 'repeated, missing or regressing acknowledged count at event ' + w.end.id);
    counters.set(w.start.path, expected);
  }
  const said = t.inferred.find((i) => i.kind === 'countContinuity' || i.kind === 'nameIsolationAndRestart');
  if (said) assertSequence(said.acknowledgedWrites ?? said.counts, writes.map(count), 'summary differs from the replies');
  if (t.experiment === 'names') {
    assert.equal(bucket.length, 0);
    assert.equal(starts.length, 2);
    assertSequence(writes.map((c) => c.start.path), ['/alice', '/alice', '/bob', '/alice']);
    const first = children.get(starts[0].pid);
    assert(first.exit.id > writes[2].end.id && first.exit.id < starts[1].id);
    assert(writes.slice(0, 3).every((w) => w.start.address === starts[0].http) &&
      writes[3].start.address === starts[1].http && starts[1].id < writes[3].start.id);
    return '1, 2, 1, 3 across restart';
  }

  const minimal = t.experiment === 'crash-minimal';
  assert(['crash', 'handover', 'stale', 'crash-minimal'].includes(t.experiment));
  assert.equal(starts.length, minimal ? 2 : 3);
  assertSequence(writes.map((c) => c.start.path), Array(minimal ? 1 : 5).fill('/alice'));
  if (!minimal) assert.equal(new Set(writes.slice(0, 3).map((w) => w.start.node)).size, 3);
  const records = bucket.filter((e) => e.key.endsWith('/leader.json'));
  const keys = new Set(records.map((e) => e.key));
  assert.equal(keys.size, 1, 'this experiment should touch exactly one object');
  const leaderKey = [...keys][0];
  const owners = new Map();
  let last, lastValue;
  const applied = [];
  for (const e of records) {
    if (e.method === 'GET' && e.status === 200) {
      assert(last && e.responseRecord === last.requestRecord && e.etag === last.etag,
        'leader GET did not return latest applied revision');
    }
    assert(!(e.method === 'DELETE' && e.status === 204), 'leader record unexpectedly deleted');
    if (!put(e)) continue; // Rejected conditional PUTs do not elect leaders.
    const r = rec(e);
    assert(Number.isSafeInteger(r.epoch) && Number.isSafeInteger(r.from) &&
      r.epoch >= 1 && r.from <= r.epoch && r.from >= 0 && typeof r.node === 'string');
    assert(r.epoch >= (lastValue?.epoch ?? 0), 'epoch went back');
    if (last) assert.equal(e.condition.ifMatch, last.etag, 'leader update was not a CAS');
    else assert.equal(e.condition.ifNoneMatch, '*', 'first leader was not a conditional create');
    if (r.node !== '') {
      if (owners.has(r.epoch)) assert.equal(r.node, owners.get(r.epoch), 'two leaders named in one epoch');
      else owners.set(r.epoch, r.node);
    }
    last = e;
    lastValue = r;
    applied.push({ e, r });
  }
  const resolve = (entry, priorTo) => {
    const lease = bucket.findLast((e) => put(e) && e.id < priorTo &&
      e.key.endsWith('/nodes/' + entry.r.node + '.json'));
    assert(lease, 'leader could not be tied to a process lease');
    const record = rec(lease);
    assert.equal(record.node, entry.r.node);
    const s = starts.find((s) => s.cluster === record.address);
    assert(s && s.node === lease.via && s.node === entry.e.via);
    return { s, lease, record };
  };
  const disruption = events.find((e) => e.source === 'process' && e.kind === 'signal' &&
    e.reason === 'experiment');
  assert(disruption?.sent);
  assert.equal(disruption.signal, ({ crash: 'SIGKILL', 'crash-minimal': 'SIGKILL',
    handover: 'SIGTERM', stale: 'SIGSTOP' })[t.experiment]);
  const before = applied.findLast(({ e }) => e.id < disruption.id);
  assert(before && before.r.node && before.r.from === before.r.epoch);
  const old = resolve(before, disruption.id);
  assert.equal(disruption.pid, old.s.pid, 'wrong process signaled');
  assert(writes[minimal ? 0 : 2].end.id < disruption.id);
  const exit = children.get(old.s.pid).exit;
  if (disruption.signal === 'SIGKILL') assert(exit.signal === 'SIGKILL' && exit.id > disruption.id);

  const probes = callList.filter((c) => c.start.purpose === 'recoveryProbe');
  assert(probes.length > 0);
  for (const p of probes) {
    assert(p.start.id > disruption.id && p.start.address !== old.s.http);
    assert.equal(p.start.headers['x-cluster-lab-probe'], 'read');
    if (p.end.kind === 'reply' && p.end.status === 200) assert.equal(count(p), minimal ? 1 : 3);
  }
  if (minimal) {
    assert.equal(probes.length, 1);
    assert(exit.id < probes[0].start.id && probes[0].start.unixMs < old.record.expires_ms);
    return 'single crash probe before lease expiry: ' + probes[0].end.kind +
      ' ' + (probes[0].end.error ?? probes[0].end.status ?? '');
  }
  const after = applied.find(({ e, r }) => e.id > disruption.id && r.from === r.epoch &&
    r.epoch > before.r.epoch && r.node && r.node !== before.r.node);
  assert(after, 'no successor opened a later epoch');
  const successor = resolve(after, after.e.id);
  assert.notEqual(successor.s.pid, old.s.pid);
  const claim = applied.find(({ r }) => r.node === after.r.node && r.epoch === after.r.epoch &&
    r.from === before.r.epoch);
  assert(claim && claim.e.id < after.e.id, 'no recovery claim pointing to the prior epoch');
  const objectPrefix = leaderKey.slice(0, -'leader.json'.length);
  const recovering = (e) => e.id > claim.e.id && e.id < after.e.id && e.via === successor.s.node;
  assert(bucket.some((e) => recovering(e) && e.method === 'GET' && e.status === 200 &&
    ['log/', 'snapshot/'].some((kind) =>
      e.key.startsWith(objectPrefix + kind + epochDir(before.r.epoch) + '/'))), 'no old epoch data read');
  assert(bucket.some((e) => recovering(e) && put(e) &&
    e.key.startsWith(objectPrefix + 'snapshot/' + epochDir(after.r.epoch) + '/')), 'no new epoch snapshot');
  const successful = probes.filter((p) => p.end.kind === 'reply' && p.end.status === 200);
  const recovered = successful.find((p) => p.end.id > after.e.id);
  assert(recovered && recovered.end.id < writes[3].start.id, 'no recovered read before writes resumed');
  if (t.experiment === 'handover') {
    assert(applied.some(({ e, r }) => e.id > disruption.id && e.id < after.e.id &&
      r.node === '' && r.epoch === before.r.epoch), 'no observed release');
    assert(exit.id > disruption.id && exit.code === 0);
  }
  if (t.experiment === 'stale') {
    const resume = events.find((e) => e.source === 'process' && e.kind === 'signal' &&
      e.signal === 'SIGCONT' && e.pid === old.s.pid && e.reason === 'experiment');
    assert(resume?.sent && resume.id > recovered.end.id);
    const lastLease = resolve(before, resume.id);
    assert(resume.unixMs > lastLease.record.expires_ms, 'resumed before the last observed lease expired');
    assert(callList.some((p) => p.start.purpose === 'resumedReady' && p.start.id > resume.id));
    if (t.platform.os === 'linux') {
      assert(events.some((e) => e.kind === 'state' && e.pid === old.s.pid &&
        e.id > disruption.id && e.id < after.e.id && e.state.startsWith('T ')));
    }
    const resumed = t.inferred.find((i) => i.kind === 'resumedOldProcess');
    const cleanup = events.find((e) => e.kind === 'signal' && e.pid === old.s.pid && e.reason === 'cleanup');
    const fence = events.find((e) => e.source === 'stderr' && e.pid === old.s.pid &&
      e.id > resume.id && e.text.includes('lease lapsed'));
    assert.equal(resumed.exitedBeforeCleanup, !cleanup);
    assert.equal(resumed.leaseLapseReported, Boolean(fence));
    if (fence) assert(resumed.basis.includes(fence.id));
  }
  // Corroboration, not a reconstruction of SQLite or a proof of causation.
  for (const w of writes) {
    const expected = w.end.id < disruption.id ? before : after;
    const prefix = objectPrefix + 'log/' + epochDir(expected.r.epoch) + '/';
    const upload = bucket.find((e) => put(e) && e.key.startsWith(prefix) && e.via === expected.e.via &&
      e.id > w.start.id && e.id < w.end.id);
    assert(upload && records.some((e) => e.method === 'GET' && e.status === 200 &&
      e.via === upload.via && e.responseRecord === expected.e.requestRecord &&
      e.storeSeq > upload.storeSeq && e.id < w.end.id), 'missing upload and leader re-read before counter reply');
  }
  const summary = t.inferred.find((i) => i.kind === 'clientRecovery');
  assert(summary?.basis.includes(after.e.id) && summary.basis.includes(disruption.id));
  assert.equal(summary.signalToFirstSuccessfulReadMs, successful[0].end.tMs - disruption.tMs);
  assert.equal(summary.signalToFirstReadWithSuccessorOpenMs, recovered.end.tMs - disruption.tMs);
  const firstHeaders = probes.find((p) => p.headers)?.headers;
  assert.equal(summary.signalToFirstHttpHeadersMs, firstHeaders ? firstHeaders.tMs - disruption.tMs : null);
  assert.equal(summary.oldLeaseRemainingAtSignalMs, old.record.expires_ms - disruption.unixMs);
  const leadership = t.inferred.find((i) => i.kind === 'leaderChange');
  assert.equal(leadership.objectKey, leaderKey);
  assertSequence(leadership.from, { label: old.s.node, node: before.r.node, epoch: before.r.epoch });
  assertSequence(leadership.to, { label: successor.s.node, node: after.r.node, epoch: after.r.epoch });
  assert([before.e.id, old.s.id, old.lease.id, after.e.id, successor.s.id].every((id) =>
    leadership.basis.includes(id)));
  return old.s.node + ':' + before.r.epoch + ' → ' + successor.s.node + ':' + after.r.epoch +
    ', first successful read ' + (successful[0].end.tMs - disruption.tMs) + ' ms, writes 1–5';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('Usage: node verify.mjs traces/*.json');
    process.exitCode = 2;
  }
  for (const file of files) {
    try { console.log('PASS ' + file + ': ' + verify(JSON.parse(await readFile(file, 'utf8')))); }
    catch (error) {
      console.error('FAIL ' + file + ': ' + error.message);
      process.exitCode = 1;
    }
  }
}

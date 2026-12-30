// Reduces a recorded crash, handover or stale run to the moments a drawing needs.
// Every moment keeps the ids of the raw events it comes from. Nothing is added that was not observed.
// node distill.mjs traces/crash.json > traces/crash.replay.json
import { readFileSync } from 'node:fs';

const trace = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { events, inferred } = trace;
const byId = new Map(events.map((e) => [e.id, e]));
const change = inferred.find((i) => i.kind === 'leaderChange');
if (trace.outcome !== 'complete' || !change) throw new Error('Needs a complete run with a leader change');
const object = change.objectKey.replace(/leader\.json$/, '');
const zero = events.find((e) => e.purpose === 'counter' && e.kind === 'request').tMs - 1;
const moments = [];
const add = (kind, ids, fields) => moments.push({ tMs: byId.get(ids.at(-1)).tMs - zero, kind, ...fields, events: ids });
const replyTo = (request) => events.find((e) => e.requestId === request.requestId && e.source === 'client' &&
  ['reply', 'error', 'timeout'].includes(e.kind));

for (const e of events) {
  if (e.source === 'client' && e.kind === 'request' && ['counter', 'recoveryProbe'].includes(e.purpose)) {
    const end = replyTo(e);
    const what = e.purpose === 'counter' ? 'add' : 'read';
    add('ask', [e.id], { what, name: e.path.slice(1), node: e.node });
    if (end.kind === 'reply') add('answer', [e.id, end.id], { what, node: e.node, count: JSON.parse(end.body).count });
    else add('noAnswer', [e.id, end.id], { what, node: e.node, error: end.error ?? end.kind });
  }
  if (e.source === 'bucket' && e.key?.startsWith(object) && e.status === 200) {
    const part = e.key.slice(object.length);
    if (part === 'leader.json' && e.method === 'PUT') {
      const { node, epoch, from } = JSON.parse(e.requestRecord);
      add(!node ? 'released' : epoch === from ? 'leads' : 'claims', [e.id], { node: e.via, epoch });
    } else if (part === 'leader.json') add('checksLeader', [e.id], { node: e.via });
    else if (e.method === 'PUT') add(part.startsWith('log/') ? 'savesCommit' : 'savesSnapshot', [e.id], { node: e.via, bytes: e.bytes });
    else if (e.method === 'GET') add('restores', [e.id], { node: e.via, bytes: e.bytes });
  }
  if (e.source === 'process' && e.reason !== 'cleanup' && ['signal', 'exit'].includes(e.kind) &&
      e.id > change.basis[2] && e.node === change.from.label) {
    if (e.kind === 'signal') add('signal', [e.id], { node: e.node, signal: e.signal });
    else if (!events.some((s) => s.reason === 'cleanup' && s.pid === e.pid && s.id < e.id)) add('exit', [e.id], { node: e.node, code: e.code, signal: e.signal });
  }
}
moments.sort((a, b) => a.tMs - b.tMs || a.events.at(-1) - b.events.at(-1));
const lease = byId.get(change.basis[1]);
const recovery = inferred.find((i) => i.kind === 'clientRecovery');
console.log(JSON.stringify({
  schema: 1, kind: 'recorded', experiment: trace.experiment,
  recordedAt: new Date(trace.startedUnixMs).toISOString(), platform: trace.platform, workerd: trace.workerd,
  setting: 'Three workerd processes and a test object store on one computer. Not three machines.',
  leader: { before: { node: change.from.label, epoch: change.from.epoch }, after: { node: change.to.label, epoch: change.to.epoch } },
  leaseExpiresMs: JSON.parse(lease.requestRecord).expires_ms - trace.startedUnixMs - zero,
  signalToFirstAnswerMs: recovery.signalToFirstSuccessfulReadMs,
  moments,
}, null, 1));

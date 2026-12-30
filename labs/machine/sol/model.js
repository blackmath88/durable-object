// The build inlines this module. The browser and proof use the same functions.
export const MODES = ['crash', 'handover'];
export const NAME = {crash:'Killed', handover:'Asked to stop'};
export const sec = ms => (ms / 1000).toFixed(3) + ' s';
export const mark = m => m.events.at(-1);
export const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function points(trace) {
  const ms = trace.moments;
  const count = (n, what='add') => ms.findIndex(m => m.kind === 'answer' && m.what === what && m.count === n);
  const signal = ms.findIndex(m => m.kind === 'signal');
  const claim = ms.findIndex(m => m.kind === 'claims');
  const read = count(3,'read');
  const fail = ms.findIndex(m => m.kind === 'noAnswer');
  const exit = ms.findIndex(m => m.kind === 'exit');
  return {one:count(1), two:count(2), three:count(3), signal, claim, read, fail, exit, four:count(4), five:count(5)};
}

export function describe(m) {
  const node = m.node.toUpperCase();
  switch (m.kind) {
    case 'ask': return 'Client asks ' + node + (m.what === 'read' ? ' to read alice.' : ' to add one to alice.');
    case 'answer': return 'Client gets ' + m.count + ' via ' + node + (m.what === 'read' ? ' (read).' : ' (add one).');
    case 'noAnswer': return 'No count via ' + node + ': ' + m.error + '.';
    case 'signal': return node + ' receives ' + m.signal + '.';
    case 'exit': return node + ' exits (' + (m.signal || 'code ' + m.code) + ').';
    case 'savesCommit': return 'Bucket accepts a ' + m.bytes + ' B commit from ' + node + '.';
    case 'savesSnapshot': return 'Bucket accepts a ' + m.bytes + ' B snapshot from ' + node + '.';
    case 'restores': return node + ' reads ' + m.bytes + ' B from the bucket.';
    case 'checksLeader': return node + ' reads the leader record.';
    case 'released': return node + ' clears the leader record, epoch ' + m.epoch + '.';
    case 'claims': return node + ' claims epoch ' + m.epoch + '.';
    case 'leads': return node + ' writes the leader record at epoch ' + m.epoch + '.';
    default: throw Error('Unknown replay moment: ' + m.kind);
  }
}

export function project(trace) {
  const p = points(trace);
  const old = trace.leader.before.node;
  const frames = [];
  let state = {record:null, running:null, pending:null, reply:null, result:null, gone:[], stop:null,
    commits:[], restored:[], snapshot:null, check:null, failures:0, ack:null, current:null};
  trace.moments.forEach((m, i) => {
    state = {...state, current:m, index:i};
    switch (m.kind) {
      case 'ask':
        state.pending = m;
        if (m.what === 'add') state.ack = {ask:m, save:null, check:null, answer:null};
        break;
      case 'leads':
        state.record = {node:m.node, epoch:m.epoch};
        state.running = m.node;
        break;
      case 'claims':
        state.record = {node:m.node, epoch:m.epoch};
        state.running = null;
        break;
      case 'released':
        state.record = {node:null, epoch:m.epoch};
        state.running = null;
        break;
      case 'signal': state.stop = m; break;
      case 'exit':
        state.gone = [...state.gone, m.node];
        if (state.running === m.node) state.running = null;
        break;
      case 'answer':
        state.result = m;
        state.reply = {moment:m, owner:state.running};
        state.pending = null;
        if (m.what === 'add' && state.ack?.ask.events[0] === m.events[0])
          state.ack = {...state.ack, answer:m};
        break;
      case 'noAnswer':
        state.result = m;
        state.pending = null;
        state.failures++;
        break;
      case 'savesCommit':
        state.commits = [...state.commits, m];
        if (state.ack && !state.ack.answer && m.node === state.running) state.ack = {...state.ack, save:m};
        break;
      case 'checksLeader':
        state.check = m;
        if (state.ack?.save && !state.ack.answer && m.node === state.ack.save.node)
          state.ack = {...state.ack, check:m};
        break;
      case 'restores': state.restored = [...state.restored, m]; break;
      case 'savesSnapshot': state.snapshot = m; break;
      default: throw Error('Unknown moment: ' + m.kind);
    }
    const activeCount = state.running && state.reply?.owner === state.running ? state.reply.moment.count : null;
    const silence = i >= p.signal && i < p.read;
    const recovering = i >= p.claim && i < p.read;
    const waiting = silence && !recovering;
    const phases = i < p.signal ? 'before' : i < p.read ? 'gap' : 'after';
    frames.push({...state, activeCount, silence, recovering, waiting, phase:phases, old});
  });
  return frames;
}

// Display clock. Between anchors the event records are never resampled or dropped.
// In the dense prelude/recovery every raw moment has a distinct scrub stop,
// including records with the same tMs. The crash probe run tracks its real spacing.
export function schedule(trace) {
  const p = points(trace), crash = trace.experiment === 'crash', m = trace.moments;
  const anchors = [[0,0],[p.one,1300],[p.two,2900],[p.three,4500],[p.signal,6800]];
  if (crash) {
    anchors.push([p.fail,7200],[p.claim-2,19600,'real'],[p.claim,19950],[p.read,22300],[p.four,25000],[p.five,27200]);
  } else {
    anchors.push([p.fail,7040],[p.claim,7400],[p.read,7760],[p.four,10300],[p.five,13000],[p.exit,17200]);
  }
  const at = [];
  for (let a = 1; a < anchors.length; a++) {
    const [lo, s] = anchors[a-1], [hi, e, kind] = anchors[a];
    for (let i = lo; i <= hi; i++) {
      const byIndex = (i-lo)/(hi-lo);
      const byTime = (m[i].tMs-m[lo].tMs)/(m[hi].tMs-m[lo].tMs);
      at[i] = Math.round(s + (e-s) * (kind === 'real' ? byTime*.90 + byIndex*.10 : byIndex));
    }
  }
  return {at, end:crash ? 28400 : 20000};
}

export function indexAt(at, clock) {
  let lo=0, hi=at.length;
  while (lo+1<hi) {
    const mid=(lo+hi)>>1;
    if(at[mid]<=clock) lo=mid; else hi=mid;
  }
  return lo;
}

export function originalTime(trace, timing, clock, i) {
  const a = trace.moments[i], b = trace.moments[i+1];
  if (!b) return a.tMs;
  return a.tMs+(b.tMs-a.tMs)*Math.max(0,Math.min(1,(clock-timing.at[i])/(timing.at[i+1]-timing.at[i])));
}

export function summary(trace) {
  const p=points(trace), m=trace.moments;
  const old=m[p.signal].node.toUpperCase(), next=m[p.claim].node.toUpperCase();
  return 'Process '+old+' answered '+m[p.three].count+'. After '+m[p.signal].signal+
    ', no recorded probe got a count for '+sec(trace.signalToFirstAnswerMs)+' (signal to first successful read). '+
    'Process '+next+' restored '+m.slice(p.claim,p.read).filter(x=>x.kind==='restores').map(x=>x.bytes).join(', ')+
    ' byte commits from the test bucket and answered '+m[p.read].count+'. The next adds returned '+m[p.four].count+
    ' and '+m[p.five].count+'.';
}

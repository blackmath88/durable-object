// Pure deterministic state and timeline derivation from workerd *.replay.json traces.
// Every state returned by deriveState(recording, index) depends solely on recording.moments[0..index].

export const NODES = ['a', 'b', 'c'];

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

export function formatClock(ms) {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 10000) return `${(ms / 1000).toFixed(2)} s`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatExactSec(ms) {
  return `${(ms / 1000).toFixed(3)} s`;
}

export function keyPoints(recording) {
  const ms = recording.moments;
  const findAns = (n, what = 'add') =>
    ms.findIndex((m) => m.kind === 'answer' && m.what === what && m.count === n);
  const signal = ms.findIndex((m) => m.kind === 'signal');
  const exit = ms.findIndex((m) => m.kind === 'exit');
  const fail = ms.findIndex((m) => m.kind === 'noAnswer');
  const released = ms.findIndex((m) => m.kind === 'released');
  const claim = ms.findIndex((m) => m.kind === 'claims');
  const read = findAns(3, 'read');
  const halfTarget = recording.leaseExpiresMs / 2;
  const half = ms.findIndex((m) => m.tMs >= halfTarget && m.kind === 'noAnswer');
  return {
    one: findAns(1),
    two: findAns(2),
    three: findAns(3),
    signal,
    exit,
    fail,
    released,
    half: half >= 0 ? half : fail,
    claim,
    read,
    four: findAns(4),
    five: findAns(5),
  };
}

export function storyboardIndices(recording) {
  const p = keyPoints(recording);
  if (recording.experiment === 'crash') {
    return [p.three, p.half, p.read, p.four];
  }
  return [p.three, p.released >= 0 ? p.released : p.fail, p.read, p.four];
}

export function deriveState(recording, rawIndex) {
  const moments = recording.moments;
  const index = Math.max(0, Math.min(moments.length - 1, Math.floor(rawIndex)));
  const current = moments[index];
  const tMs = current.tMs;
  const pts = keyPoints(recording);

  const nodes = {
    a: { status: 'idle', hasAlice: false, exited: false, killed: false },
    b: { status: 'idle', hasAlice: false, exited: false, killed: false },
    c: { status: 'idle', hasAlice: false, exited: false, killed: false },
  };

  let leaderNode = null;
  let claimingNode = null;
  let epoch = 0;
  let recordNode = null;
  let recordEpoch = 0;
  let recordReleased = false;
  let count = null;
  let activeCount = null;

  const commits = [];
  let restoredCount = 0;
  let snapshot = null;

  let signalMs = null;
  let signalKind = null;
  let signalNode = null;
  let noAnswerCount = 0;
  let firstAnswerAfterSignalMs = null;
  let lastLeaderCheck = null;

  // Track write acknowledgement chain (save -> check -> answer) on each add request.
  let pendingAdd = null;
  let ack = null; // { ask, save, check, answer }
  let activeAckStep = null; // 'save' | 'check' | 'answer' | null

  for (let i = 0; i <= index; i++) {
    const m = moments[i];
    if (activeAckStep === 'answer' && i > 0) {
      activeAckStep = null;
    }
    switch (m.kind) {
      case 'ask':
        if (m.what === 'add') {
          pendingAdd = m;
          ack = { ask: m, save: null, check: null, answer: null };
          activeAckStep = null;
        } else {
          pendingAdd = null;
          activeAckStep = null;
        }
        break;
      case 'leads':
        leaderNode = m.node;
        claimingNode = null;
        epoch = m.epoch;
        recordNode = m.node;
        recordEpoch = m.epoch;
        recordReleased = false;
        break;
      case 'claims':
        claimingNode = m.node;
        leaderNode = null;
        epoch = m.epoch;
        recordNode = m.node;
        recordEpoch = m.epoch;
        recordReleased = false;
        break;
      case 'released':
        recordNode = null;
        recordReleased = true;
        if (leaderNode === m.node) leaderNode = null;
        break;
      case 'savesCommit':
        commits.push({
          bytes: m.bytes,
          node: m.node,
          tMs: m.tMs,
          epoch: epoch || 1,
          restored: false,
          compacted: false,
          eventId: m.events.at(-1),
        });
        if (pendingAdd && ack && !ack.answer && m.node === leaderNode) {
          ack = { ...ack, save: m };
          activeAckStep = 'save';
        }
        break;
      case 'checksLeader':
        lastLeaderCheck = m;
        if (pendingAdd && ack && ack.save && !ack.answer && m.node === ack.save.node) {
          ack = { ...ack, check: m };
          activeAckStep = 'check';
        }
        break;
      case 'restores':
        if (restoredCount < commits.length && commits[restoredCount].bytes === m.bytes) {
          commits[restoredCount].restored = true;
        }
        restoredCount++;
        break;
      case 'savesSnapshot':
        snapshot = { bytes: m.bytes, node: m.node, tMs: m.tMs, eventId: m.events.at(-1) };
        for (const c of commits) {
          if (c.restored) c.compacted = true;
        }
        break;
      case 'answer':
        count = m.count;
        if (pendingAdd && m.what === 'add' && ack && ack.ask.events[0] === m.events[0]) {
          ack = { ...ack, answer: m };
          activeAckStep = 'answer';
          pendingAdd = null;
        }
        if (signalMs !== null && firstAnswerAfterSignalMs === null) {
          firstAnswerAfterSignalMs = m.tMs;
        }
        break;
      case 'signal':
        pendingAdd = null;
        activeAckStep = null;
        signalMs = m.tMs;
        signalKind = m.signal;
        signalNode = m.node;
        if (m.signal === 'SIGKILL') {
          nodes[m.node].killed = true;
          if (leaderNode === m.node) leaderNode = null;
        }
        break;
      case 'exit':
        nodes[m.node].exited = true;
        if (m.signal === 'SIGKILL') nodes[m.node].killed = true;
        if (leaderNode === m.node) leaderNode = null;
        break;
      case 'noAnswer':
        noAnswerCount++;
        break;
      default:
        throw new Error(`Unknown moment kind: ${m.kind}`);
    }
  }

  for (const id of NODES) {
    if (nodes[id].killed) {
      nodes[id].status = 'killed';
    } else if (nodes[id].exited) {
      nodes[id].status = 'exited';
    } else if (leaderNode === id) {
      nodes[id].status = 'leading';
      nodes[id].hasAlice = true;
    } else if (claimingNode === id) {
      nodes[id].status = 'claiming';
    } else if (signalNode === id && signalKind === 'SIGTERM' && recordReleased && !nodes[id].exited) {
      nodes[id].status = 'stopping';
    } else {
      nodes[id].status = 'idle';
    }
  }

  // Only show count inside alice once the current leader has answered (or before crash after first answer).
  if (leaderNode) {
    if (leaderNode === recording.leader.before.node) {
      activeCount = count;
    } else if (index >= pts.read) {
      activeCount = count;
    }
  }

  const leaseExpiresMs = recording.leaseExpiresMs;
  const leaseExpired = recordEpoch === 1 && !recordReleased && tMs >= leaseExpiresMs;
  let leaseRemainingMs = 0;
  let leaseFraction = 0;
  if (recordEpoch === 1 && !recordReleased && recordNode !== null) {
    leaseRemainingMs = Math.max(0, leaseExpiresMs - tMs);
    leaseFraction = Math.max(0, Math.min(1, leaseRemainingMs / leaseExpiresMs));
  } else if (recordEpoch >= 2) {
    leaseRemainingMs = 20000;
    leaseFraction = 1;
  }

  let phase = 'before';
  if (signalMs !== null) {
    if (firstAnswerAfterSignalMs !== null) phase = 'after';
    else if (claimingNode !== null || (leaderNode !== null && epoch >= 2)) phase = 'recovering';
    else phase = 'silence';
  }

  const elapsedSinceSignalMs = signalMs === null ? 0 : Math.max(0, tMs - signalMs);
  const recoveryMs =
    firstAnswerAfterSignalMs !== null && signalMs !== null
      ? firstAnswerAfterSignalMs - signalMs
      : null;

  const state = {
    experiment: recording.experiment,
    index,
    totalMoments: moments.length,
    tMs,
    current,
    phase,
    nodes,
    alice: {
      node: leaderNode,
      claimingNode,
      epoch,
      count,
      activeCount,
    },
    lock: {
      node: recordNode,
      epoch: recordEpoch,
      released: recordReleased,
      expired: leaseExpired,
      expiresMs: leaseExpiresMs,
      remainingMs: leaseRemainingMs,
      fraction: leaseFraction,
      lastCheck: lastLeaderCheck,
    },
    store: {
      commits,
      restoredCount,
      snapshot,
    },
    silence: {
      signalMs,
      signalKind,
      signalNode,
      noAnswerCount,
      elapsedMs: elapsedSinceSignalMs,
      recoveryMs,
      recordedTotalMs: recording.signalToFirstAnswerMs,
    },
    ack: {
      chain: ack,
      step: activeAckStep,
    },
  };

  state.sentence = describePlain(state);
  state.detailSentence = describeDetail(state);
  return state;
}

function up(n) {
  return n ? n.toUpperCase() : '';
}

export function describePlain(s) {
  const m = s.current;
  const node = up(m.node);
  const leader = up(s.alice.node);
  switch (m.kind) {
    case 'ask':
      if (m.what === 'add') return 'Someone asks alice to add one.';
      if (s.phase === 'silence') {
        return s.experiment === 'crash'
          ? 'Someone asks for the count while the lock is still running out.'
          : 'Someone asks for the count as the lock is handed back.';
      }
      return 'Someone asks alice for the count.';
    case 'leads':
      return m.epoch === 1
        ? `Process ${node} runs alice and holds its lock.`
        : `Process ${node} now runs alice with a fresh lock.`;
    case 'claims':
      return s.experiment === 'crash'
        ? `The old lock ran out; process ${node} claims alice.`
        : `The lock was handed back; process ${node} claims alice.`;
    case 'released':
      return `Asked to stop, process ${node} hands the lock back.`;
    case 'savesCommit':
      return `Process ${node} saves a piece to the shelf outside the process.`;
    case 'checksLeader':
      if (s.phase === 'silence') {
        return s.experiment === 'crash'
          ? `Process ${node} sees the lock still belongs to ${up(s.lock.node)} and waits.`
          : `Process ${node} checks whether the lock is free.`;
      }
      if (s.ack.step === 'check') {
        return `Process ${node} checks that it still holds the lock before answering.`;
      }
      return `Process ${node} checks who holds alice’s lock.`;
    case 'restores':
      return `Process ${node} reads saved piece ${s.store.restoredCount} of 3 from the shelf.`;
    case 'savesSnapshot':
      return `Process ${node} writes a combined copy of the three pieces to the shelf.`;
    case 'answer':
      if (m.what === 'read' && s.silence.recoveryMs !== null) {
        const secs = s.experiment === 'crash'
          ? `${(s.silence.recoveryMs / 1000).toFixed(2)} s`
          : `${s.silence.recoveryMs} ms`;
        return `After ${secs}, process ${leader || node} answers 3.`;
      }
      return `Alice answers ${m.count}.`;
    case 'signal':
      return m.signal === 'SIGKILL'
        ? `Process ${node} is killed; its saved pieces stay on the shelf, and its lock remains.`
        : `Process ${node} is asked to stop.`;
    case 'exit':
      return m.signal === 'SIGKILL'
        ? `Process ${node} is gone, while its lock still holds.`
        : `Process ${node} finishes shutting down cleanly.`;
    case 'noAnswer':
      if (s.experiment === 'crash') {
        const rem = (s.lock.remainingMs / 1000).toFixed(1);
        return `No answer yet; the lock on ${up(s.lock.node)} still has ${rem} s left.`;
      }
      return 'No answer during the brief handover.';
    default:
      return '';
  }
}

export function describeDetail(s) {
  const m = s.current;
  const node = up(m.node);
  const ev = m.events.map((e) => `#${e}`).join(', ');
  switch (m.kind) {
    case 'ask':
      return `t=${m.tMs} ms · ask ${m.what} via ${node} (${ev}).`;
    case 'leads':
      return `t=${m.tMs} ms · ${node} writes leader record, epoch ${m.epoch} (${ev}).`;
    case 'claims':
      return `t=${m.tMs} ms · ${node} claims leader record, epoch ${m.epoch} (${ev}).`;
    case 'released':
      return `t=${m.tMs} ms · ${node} clears leader record, epoch ${m.epoch} (${ev}).`;
    case 'savesCommit':
      return `t=${m.tMs} ms · save: ${node} writes ${m.bytes} B commit to store (${ev}).`;
    case 'checksLeader':
      return `t=${m.tMs} ms · check: ${node} reads leader record (${ev}).`;
    case 'restores':
      return `t=${m.tMs} ms · restore: ${node} reads ${m.bytes} B commit (${s.store.restoredCount}/3, ${ev}).`;
    case 'savesSnapshot':
      return `t=${m.tMs} ms · snapshot: ${node} writes ${m.bytes} B snapshot (${ev}).`;
    case 'answer':
      return `t=${m.tMs} ms · answer: ${m.what} returns count=${m.count} via ${node} (${ev}).`;
    case 'signal':
      return `t=${m.tMs} ms · ${node} receives ${m.signal} (${ev}).`;
    case 'exit':
      return `t=${m.tMs} ms · ${node} exits (${m.signal || `code ${m.code}`}, ${ev}).`;
    case 'noAnswer':
      return `t=${m.tMs} ms · noAnswer via ${node}: ${m.error} (${ev}).`;
    default:
      return '';
  }
}

// Monotonic display-time schedule.
// Killed (crash): 23.6 s total (~9.3 s silence).
// Asked to stop (handover): 13.8 s total (~1.4 s silence).
export function buildTimeline(recording) {
  const pts = keyPoints(recording);
  const ms = recording.moments;
  const isCrash = recording.experiment === 'crash';

  const anchors = isCrash
    ? [
        [0, 0],
        [pts.one, 1400],
        [pts.two, 3100],
        [pts.three, 4800],
        [pts.signal, 5800],
        [pts.exit, 6600],
        [pts.claim - 1, 13100, 'real'],
        [pts.claim, 13500],
        [pts.read, 15100],
        [pts.four, 18800],
        [pts.five, 21400],
      ]
    : [
        [0, 0],
        [pts.one, 1300],
        [pts.two, 2800],
        [pts.three, 4400],
        [pts.signal, 5200],
        [pts.released, 5700],
        [pts.claim, 6200],
        [pts.read, 7000],
        [pts.four, 9600],
        [pts.five, 11600],
        [pts.exit, 12800],
      ];

  const playTimes = new Array(ms.length);
  playTimes[0] = 0;

  for (let a = 1; a < anchors.length; a++) {
    const [lo, startMs] = anchors[a - 1];
    const [hi, endMs, mode] = anchors[a];
    const spanIdx = Math.max(1, hi - lo);
    const spanT = Math.max(1, ms[hi].tMs - ms[lo].tMs);
    for (let i = lo; i <= hi; i++) {
      const byIdx = (i - lo) / spanIdx;
      const byT = (ms[i].tMs - ms[lo].tMs) / spanT;
      const u = mode === 'real' ? byT * 0.92 + byIdx * 0.08 : byIdx;
      playTimes[i] = Math.round(startMs + (endMs - startMs) * u);
    }
  }

  // Guarantee strict monotonicity so every moment has a unique scrub position.
  for (let i = 1; i < playTimes.length; i++) {
    if (playTimes[i] <= playTimes[i - 1]) {
      playTimes[i] = playTimes[i - 1] + 1;
    }
  }

  const endPad = isCrash ? 600 : 400;
  const totalPlayMs = playTimes[playTimes.length - 1] + endPad;
  const signalPlayMs = playTimes[pts.signal];
  const readPlayMs = playTimes[pts.read];

  return {
    playTimes,
    totalPlayMs,
    signalPlayMs,
    readPlayMs,
    silencePlayMs: readPlayMs - signalPlayMs,
    points: pts,
  };
}

export function momentIndexAtPlayTime(timeline, playMs) {
  const arr = timeline.playTimes;
  if (playMs <= arr[0]) return 0;
  if (playMs >= arr[arr.length - 1]) return arr.length - 1;
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid] <= playMs) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

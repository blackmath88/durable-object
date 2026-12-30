// Pure deterministic state & timeline derivation from workerd *.replay.json recordings.
// Every state returned by deriveState(recording, index) is a pure function of recording.moments[0..index].
// Jumping to any moment index produces the exact same state as playing forward to it.

export const NODES = ['a', 'b', 'c'];

export function deriveState(recording, rawIndex) {
  const moments = recording.moments;
  const idx = Math.max(0, Math.min(moments.length - 1, Math.floor(rawIndex)));
  const current = moments[idx];
  const tMs = current.tMs;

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

  const commits = [];
  let restoredCount = 0;
  let snapshot = null;

  let signalMs = null;
  let signalKind = null;
  let signalNode = null;
  let noAnswerCount = 0;
  let firstAnswerAfterSignalMs = null;

  // Track write acknowledgement sequence strictly on active writes: save -> check -> answer
  let pendingWrite = false;
  let ackStep = null; // null | 'save' | 'check' | 'answer'

  for (let i = 0; i <= idx; i++) {
    const m = moments[i];
    // Clear completed write ack highlight once the next moment begins
    if (ackStep === 'answer' && i > 0) {
      ackStep = null;
    }
    switch (m.kind) {
      case 'ask':
        if (m.what === 'add') {
          pendingWrite = true;
          ackStep = null;
        } else {
          pendingWrite = false;
          ackStep = null;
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
        epoch = m.epoch;
        recordNode = m.node;
        recordEpoch = m.epoch;
        recordReleased = false;
        break;
      case 'released':
        recordNode = null;
        recordReleased = true;
        if (leaderNode === m.node) {
          leaderNode = null;
        }
        break;
      case 'savesCommit':
        commits.push({
          bytes: m.bytes,
          node: m.node,
          tMs: m.tMs,
          epoch: epoch || 1,
          restored: false,
          compacted: false,
        });
        if (pendingWrite) ackStep = 'save';
        break;
      case 'checksLeader':
        if (pendingWrite && ackStep === 'save' && m.node === leaderNode) {
          ackStep = 'check';
        }
        break;
      case 'restores':
        if (restoredCount < commits.length && commits[restoredCount].bytes === m.bytes) {
          commits[restoredCount].restored = true;
        }
        restoredCount++;
        break;
      case 'savesSnapshot':
        snapshot = { bytes: m.bytes, node: m.node, tMs: m.tMs };
        for (const c of commits) {
          if (c.restored) c.compacted = true;
        }
        break;
      case 'answer':
        count = m.count;
        if (pendingWrite && m.what === 'add') {
          ackStep = 'answer';
          pendingWrite = false;
        }
        if (signalMs !== null && firstAnswerAfterSignalMs === null) {
          firstAnswerAfterSignalMs = m.tMs;
        }
        break;
      case 'signal':
        pendingWrite = false;
        ackStep = null;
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
        if (m.signal === 'SIGKILL') {
          nodes[m.node].killed = true;
        }
        if (leaderNode === m.node) leaderNode = null;
        break;
      case 'noAnswer':
        noAnswerCount++;
        break;
    }
  }

  // Finalize per-node status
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

  // Phase classification
  let phase = 'before';
  if (signalMs !== null) {
    if (firstAnswerAfterSignalMs !== null) {
      phase = 'after';
    } else if (claimingNode !== null || (leaderNode !== null && epoch >= 2)) {
      phase = 'recovering';
    } else {
      phase = 'silence';
    }
  }

  const elapsedSinceSignalMs = signalMs === null ? 0 : Math.max(0, tMs - signalMs);
  const recoveryMs = firstAnswerAfterSignalMs !== null && signalMs !== null
    ? firstAnswerAfterSignalMs - signalMs
    : null;

  // Single active movement ("one thing moves at a time")
  const activity = describeActivity(current, leaderNode, claimingNode);
  const caption = describeCaption(current, {
    recording,
    phase,
    leaderNode,
    claimingNode,
    count,
    epoch,
    noAnswerCount,
    elapsedSinceSignalMs,
    recoveryMs,
    leaseRemainingMs,
    recordNode,
    recordReleased,
    signalKind,
    signalNode,
  });

  return {
    idx,
    totalMoments: moments.length,
    moment: current,
    tMs,
    phase,
    nodes,
    alice: {
      count,
      leaderNode,
      claimingNode,
      epoch,
      running: leaderNode !== null,
    },
    store: {
      leaderRecord: {
        node: recordNode,
        epoch: recordEpoch,
        released: recordReleased,
        expired: leaseExpired,
        leaseRemainingMs,
        leaseExpiresMs,
        leaseFraction,
      },
      commits,
      snapshot,
      restoredCount,
    },
    ack: {
      step: ackStep,
      visible: ackStep !== null,
    },
    silence: {
      signalMs,
      signalKind,
      signalNode,
      elapsedSinceSignalMs,
      noAnswerCount,
      recovered: firstAnswerAfterSignalMs !== null,
      recoveryMs,
    },
    activity,
    caption,
  };
}

function describeActivity(m, leaderNode, claimingNode) {
  switch (m.kind) {
    case 'ask':
      return {
        kind: 'ask',
        from: 'caller',
        to: m.node,
        tone: 'blue',
        label: m.what === 'add' ? '+1' : 'read?',
        detailLabel: `${m.what} alice`,
      };
    case 'answer': {
      const relayed = leaderNode && m.node !== leaderNode;
      return {
        kind: 'answer',
        from: m.node,
        to: 'caller',
        tone: 'blue',
        label: relayed ? `${m.count} · via ${m.node}` : String(m.count),
        detailLabel: relayed ? `count ${m.count} (via ${m.node})` : `count ${m.count}`,
      };
    }
    case 'noAnswer':
      return {
        kind: 'noAnswer',
        from: m.node,
        to: 'caller',
        tone: 'red',
        label: '×',
        detailLabel: m.error || 'no answer',
      };
    case 'savesCommit':
      return {
        kind: 'savesCommit',
        from: m.node,
        to: 'store-commits',
        tone: 'blue',
        label: 'save',
        detailLabel: `save ${m.bytes} B`,
      };
    case 'savesSnapshot':
      return {
        kind: 'savesSnapshot',
        from: m.node,
        to: 'store-commits',
        tone: 'blue',
        label: 'compact',
        detailLabel: `snapshot ${m.bytes} B`,
      };
    case 'restores':
      return {
        kind: 'restores',
        from: 'store-commits',
        to: m.node,
        tone: 'blue',
        label: 'restore',
        detailLabel: `restore ${m.bytes} B`,
      };
    case 'checksLeader':
      return {
        kind: 'checksLeader',
        from: m.node,
        to: 'store-leader',
        tone: 'blue',
        label: 'check',
        detailLabel: 'check leader',
      };
    case 'leads':
      return {
        kind: 'leads',
        from: m.node,
        to: 'store-leader',
        tone: 'ink',
        label: `leads`,
        detailLabel: `leads · e${m.epoch}`,
      };
    case 'claims':
      return {
        kind: 'claims',
        from: m.node,
        to: 'store-leader',
        tone: 'blue',
        label: 'claim',
        detailLabel: `claim · e${m.epoch}`,
      };
    case 'released':
      return {
        kind: 'released',
        from: m.node,
        to: 'store-leader',
        tone: 'ink',
        label: 'release',
        detailLabel: `release · e${m.epoch}`,
      };
    case 'signal':
      return {
        kind: 'signal',
        from: null,
        to: m.node,
        tone: m.signal === 'SIGKILL' ? 'red' : 'ink',
        label: m.signal === 'SIGKILL' ? 'killed' : 'stop',
        detailLabel: m.signal,
      };
    case 'exit':
      return {
        kind: 'exit',
        from: null,
        to: m.node,
        tone: m.signal === 'SIGKILL' ? 'red' : 'ink',
        label: m.signal === 'SIGKILL' ? 'gone' : 'stopped',
        detailLabel: m.signal ? `exit (${m.signal})` : `exit (${m.code})`,
      };
    default:
      return { kind: m.kind, from: null, to: null, tone: 'ink', label: '', detailLabel: '' };
  }
}

export function formatRealTime(ms) {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function describeCaption(m, ctx) {
  const {
    phase, leaderNode, count, epoch, noAnswerCount,
    elapsedSinceSignalMs, recoveryMs, signalKind,
  } = ctx;

  let simple = '';
  let detail = '';

  switch (m.kind) {
    case 'ask':
      if (m.what === 'add') {
        simple = `Someone asks process ${m.node} to add 1 to alice.`;
        detail = `t=${m.tMs} ms · ask(add alice) arrives at process ${m.node}.`;
      } else {
        simple = phase === 'silence'
          ? `Someone tries to reach alice through process ${m.node}.`
          : `Someone asks process ${m.node} for alice’s count.`;
        detail = `t=${m.tMs} ms · ask(read alice) arrives at process ${m.node}.`;
      }
      break;
    case 'leads':
      simple = m.epoch === 1
        ? `Process ${m.node} starts running alice.`
        : `Process ${m.node} now runs alice.`;
      detail = `t=${m.tMs} ms · process ${m.node} leads alice at epoch ${m.epoch} (20 s lease).`;
      break;
    case 'claims':
      simple = `Process ${m.node} steps in to take over alice.`;
      detail = `t=${m.tMs} ms · process ${m.node} claims leader record at epoch ${m.epoch}.`;
      break;
    case 'released':
      simple = `Process ${m.node} hands back its turn cleanly.`;
      detail = `t=${m.tMs} ms · process ${m.node} releases leader record (epoch ${m.epoch}) on SIGTERM.`;
      break;
    case 'savesCommit':
      simple = `Process ${m.node} saves the update to the shared store.`;
      detail = `t=${m.tMs} ms · process ${m.node} writes ${m.bytes} B commit to bucket (step 1: save).`;
      break;
    case 'checksLeader':
      if (phase === 'silence') {
        simple = `Process ${m.node} checks the store: the old process is still listed.`;
        detail = `t=${m.tMs} ms · process ${m.node} checks leader.json — lease still held by ${ctx.recordNode ?? 'none'}.`;
      } else if (m.node === leaderNode) {
        simple = `Process ${m.node} checks it still runs alice before answering.`;
        detail = `t=${m.tMs} ms · leader ${m.node} verifies leader.json before acknowledging (step 2: check).`;
      } else {
        simple = `Process ${m.node} checks the store to find who runs alice.`;
        detail = `t=${m.tMs} ms · process ${m.node} reads leader.json to route to leader ${leaderNode ?? '?'}.`;
      }
      break;
    case 'answer':
      if (m.what === 'read' && recoveryMs !== null) {
        simple = `Process ${m.node} answers: ${m.count}. Silence lasted ${formatRealTime(recoveryMs)}.`;
        detail = `t=${m.tMs} ms · first answer after ${signalKind}: count=${m.count} (${recoveryMs} ms silence, epoch ${epoch}).`;
      } else if (leaderNode && m.node !== leaderNode) {
        simple = `Process ${m.node} relays alice’s answer from ${leaderNode}: ${m.count}.`;
        detail = `t=${m.tMs} ms · process ${m.node} relays leader ${leaderNode}’s reply count=${m.count} (step 3: answer).`;
      } else {
        simple = `Process ${m.node} answers: ${m.count}.`;
        detail = `t=${m.tMs} ms · leader ${m.node} replies count=${m.count} (step 3: answer).`;
      }
      break;
    case 'signal':
      if (m.signal === 'SIGKILL') {
        simple = `Process ${m.node} is killed abruptly. alice stops running.`;
        detail = `t=${m.tMs} ms · SIGKILL sent to leader process ${m.node}. Lease has not expired.`;
      } else {
        simple = `Process ${m.node} is asked to stop politely.`;
        detail = `t=${m.tMs} ms · SIGTERM sent to leader process ${m.node}.`;
      }
      break;
    case 'exit':
      if (m.signal === 'SIGKILL') {
        simple = `Process ${m.node} is gone. The saved pieces stay in the store.`;
        detail = `t=${m.tMs} ms · process ${m.node} exited (SIGKILL). Three commits remain in bucket.`;
      } else {
        simple = `Process ${m.node} finishes shutting down cleanly.`;
        detail = `t=${m.tMs} ms · process ${m.node} exited cleanly (code ${m.code}).`;
      }
      break;
    case 'noAnswer':
      simple = `No answer (${noAnswerCount} ${noAnswerCount === 1 ? 'try' : 'tries'}, ${formatRealTime(elapsedSinceSignalMs)} of silence).`;
      detail = `t=${m.tMs} ms · read via ${m.node} failed (${m.error}) — ${noAnswerCount} unanswered, ${elapsedSinceSignalMs} ms since ${signalKind}.`;
      break;
    case 'restores':
      simple = `Process ${m.node} reads a saved piece from the store.`;
      detail = `t=${m.tMs} ms · process ${m.node} restores ${m.bytes} B commit from bucket.`;
      break;
    case 'savesSnapshot':
      simple = `Process ${m.node} packs the restored pieces into one summary.`;
      detail = `t=${m.tMs} ms · process ${m.node} writes ${m.bytes} B compacted snapshot to bucket.`;
      break;
    default:
      simple = '';
      detail = `t=${m.tMs} ms · ${m.kind}`;
  }

  const sr = `${simple} ${detail}`;
  return { simple, detail, sr };
}

// Build a playback timeline mapping every moment index -> playMs (in milliseconds of wall-clock animation).
// Ensures:
// - crash plays in ~23.5 seconds (within 20–30s): Phase 1 expanded (~6.0s), Silence compressed (~8.2s for 20.0s real), Recovery expanded (~8.3s)
// - handover plays in ~14.5 seconds: same Phase 1 (~6.0s), Silence brief (~1.2s for 0.33s real), Recovery (~7.3s)
export function buildTimeline(recording) {
  const moments = recording.moments;
  const sigIdx = moments.findIndex((m) => m.kind === 'signal');
  const claimsIdx = moments.findIndex((m) => m.kind === 'claims');
  const isCrash = recording.experiment === 'crash';

  const playTimes = new Array(moments.length);
  const speedLabels = new Array(moments.length);

  // Target durations per segment (ms)
  const preDur = 6000;
  const silenceDur = isCrash ? 8600 : 1400;
  const postDur = 9200;

  // Segment 1: 0 .. sigIdx - 1
  const preCount = Math.max(1, sigIdx);
  for (let i = 0; i < sigIdx; i++) {
    playTimes[i] = Math.round((i / preCount) * preDur);
    speedLabels[i] = `slowed · real ${moments[sigIdx - 1].tMs} ms`;
  }

  // Segment 2: sigIdx .. claimsIdx - 1 (proportional to real tMs during silence)
  const silStartT = moments[sigIdx].tMs;
  const silEndT = moments[claimsIdx].tMs;
  const silRealSpan = Math.max(1, silEndT - silStartT);
  const killBeat = isCrash ? 1050 : 450;
  playTimes[sigIdx] = preDur;
  speedLabels[sigIdx] = isCrash ? `real time · SIGKILL` : `real time · SIGTERM`;

  for (let i = sigIdx + 1; i < claimsIdx; i++) {
    const frac = (moments[i].tMs - silStartT) / silRealSpan;
    playTimes[i] = Math.round(preDur + killBeat + frac * (silenceDur - killBeat));
    if (isCrash) {
      speedLabels[i] = `2.6× faster · real 20.0 s silence`;
    } else {
      speedLabels[i] = `slowed · real 0.33 s handover`;
    }
  }

  // Segment 3: claimsIdx .. end (weighted so the first recovered answer "3" holds for ~1.4s of relief)
  const postStartPlay = preDur + silenceDur;
  const postRealSpan = moments.at(-1).tMs - moments[claimsIdx].tMs;
  const postWeights = [];
  for (let i = claimsIdx; i < moments.length; i++) {
    const m = moments[i];
    const isRelief = m.kind === 'answer' && m.what === 'read';
    const isWriteAns = m.kind === 'answer' && m.what === 'add';
    postWeights.push(isRelief ? 2.8 : isWriteAns ? 1.5 : 1.0);
  }
  const totalWeight = postWeights.reduce((a, b) => a + b, 0);
  let accW = 0;
  for (let i = claimsIdx; i < moments.length; i++) {
    playTimes[i] = Math.round(postStartPlay + (accW / totalWeight) * postDur);
    accW += postWeights[i - claimsIdx];
    speedLabels[i] = isCrash
      ? `slowed · real ${postRealSpan} ms recovery`
      : (moments[i].kind === 'exit'
          ? `compressed · b exits at 5.03 s`
          : `slowed · real 18 ms recovery`);
  }

  const totalPlayMs = playTimes.at(-1) + 1200;
  return { playTimes, speedLabels, totalPlayMs, sigIdx, claimsIdx };
}

export function momentIndexAtPlayTime(timeline, playMs) {
  const { playTimes } = timeline;
  let lo = 0;
  let hi = playTimes.length - 1;
  if (playMs <= playTimes[0]) return 0;
  if (playMs >= playTimes[hi]) return hi;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (playTimes[mid] <= playMs) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

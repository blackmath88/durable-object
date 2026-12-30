// SVG stage renderer for "The disappearing machine".
// Visual sibling of preview/shallows/src/opening.js: same palette tokens, circle/nameplate
// language, blue saved tiles, red crash marks, and calm spacing.
// Two dedicated drawings: wide (viewBox 680x340) for >=590px and narrow (viewBox 300x410)
// for phones (<590px) so every label is drawn at >=12 CSS px, never shrunk.

import { NODES, esc, formatClock } from './state.js';

function padlockIcon(x, y, color, open = false) {
  // 14x16 padlock icon anchored at (x, y)
  const shackle = open
    ? `M ${x + 3.5} ${y + 6.5} V ${y + 3.8} a 3.5 3.5 0 0 1 6.7 -1.2`
    : `M ${x + 3.5} ${y + 6.5} V ${y + 4} a 3.5 3.5 0 0 1 7 0 V ${y + 6.5}`;
  return `<g aria-hidden="true">
    <path d="${shackle}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="${x + 1.5}" y="${y + 6.5}" width="11" height="8.5" rx="2.2" fill="none" stroke="${color}" stroke-width="1.6"/>
  </g>`;
}

function checkIcon(cx, cy, color = 'var(--on-blue)') {
  return `<path d="M ${cx - 4.5} ${cy + 0.5} L ${cx - 1.2} ${cy + 3.8} L ${cx + 4.8} ${cy - 3.2}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function renderWide(state, { details = false } = {}) {
  const m = state.current;
  const slots = [
    { id: 'a', label: 'A', x: 86, y: 66, w: 146, h: 132 },
    { id: 'b', label: 'B', x: 267, y: 66, w: 146, h: 132 },
    { id: 'c', label: 'C', x: 448, y: 66, w: 146, h: 132 },
  ];
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  const personX = 340;
  const personY = 26;

  let out = '';

  // Details-only top-left write acknowledgement sequence: save -> check -> answer
  if (details) {
    const steps = [
      { key: 'save', label: '1 save', x: 24 },
      { key: 'check', label: '2 check', x: 96 },
      { key: 'answer', label: '3 answer', x: 176 },
    ];
    const chain = state.ack.chain;
    for (const st of steps) {
      const isCurrent = state.ack.step === st.key;
      const isDone =
        chain &&
        ((st.key === 'save' && chain.save) ||
          (st.key === 'check' && chain.check) ||
          (st.key === 'answer' && chain.answer));
      const fill = isCurrent ? 'var(--blue)' : isDone ? 'var(--soft)' : 'var(--bg)';
      const stroke = isCurrent ? 'var(--blue)' : isDone ? 'var(--ring)' : 'var(--line)';
      const ink = isCurrent ? 'var(--on-blue)' : isDone ? 'var(--ink)' : 'var(--dim)';
      const w = st.key === 'answer' ? 84 : st.key === 'check' ? 74 : 66;
      out += `<rect x="${st.x}" y="13" width="${w}" height="24" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`;
      out += `<text x="${st.x + w / 2}" y="29.5" text-anchor="middle" class="dm-mono" font-size="14" font-weight="500" fill="${ink}">${st.label}</text>`;
    }

    // Subtle ingress curve from person to entry node in Details mode only
    if (m.kind === 'ask' || m.kind === 'answer' || m.kind === 'noAnswer') {
      const target = slotById[m.node];
      if (target) {
        const tx = target.x + target.w / 2;
        const ty = target.y;
        const col = m.kind === 'noAnswer' ? 'var(--red)' : 'var(--blue)';
        out += `<path d="M ${personX} ${personY + 7} Q ${(personX + tx) / 2} ${(personY + ty) / 2 - 4} ${tx} ${ty - 2}" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="${m.kind === 'ask' ? '4 3' : 'none'}" opacity="0.8"/>`;
      }
    }
  }

  // Person dot (sibling of opening.js)
  out += `<circle cx="${personX}" cy="${personY}" r="7.5" fill="var(--ink)"/>`;

  // Quiet status cue beside the person dot (no text clutter in first view)
  if (m.kind === 'ask') {
    out += `<circle cx="${personX + 19}" cy="${personY}" r="4.5" fill="var(--blue)"/>`;
  } else if (m.kind === 'noAnswer') {
    const cx = personX + 21;
    const cy = personY;
    out += `<path d="M ${cx - 5} ${cy - 5} L ${cx + 5} ${cy + 5} M ${cx + 5} ${cy - 5} L ${cx - 5} ${cy + 5}" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
  } else if (m.kind === 'answer') {
    const rx = personX + 36;
    out += `<rect x="${rx - 18}" y="${personY - 13}" width="36" height="26" rx="13" fill="var(--blue)"/>`;
    out += `<text x="${rx}" y="${personY + 5}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="600" fill="var(--on-blue)">${m.count}</text>`;
  }

  // Three process places: A, B, C (empty when idle; never dormant copies of alice)
  for (const s of slots) {
    const n = state.nodes[s.id];
    const isLeading = n.status === 'leading';
    const isClaiming = n.status === 'claiming';
    const isKilled = n.status === 'killed';
    const isExited = n.status === 'exited';
    const isStopping = n.status === 'stopping';

    const stroke = isKilled
      ? 'var(--red)'
      : isLeading || isClaiming
      ? 'var(--ink)'
      : 'var(--ring)';
    const sw = isLeading || isClaiming ? '1.8' : '1.35';
    const dash = isKilled || isExited || isStopping ? ' stroke-dasharray="5 4"' : '';
    const fill = isExited ? 'var(--bg)' : 'var(--sub)';

    out += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`;

    const labelCol = isKilled ? 'var(--red)' : isLeading ? 'var(--ink)' : 'var(--mid)';
    out += `<text x="${s.x + s.w / 2}" y="${s.y + 22}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="600" fill="${labelCol}">${s.label}</text>`;

    const cx = s.x + s.w / 2;
    const cy = s.y + 68;

    if (isKilled) {
      out += `<line x1="${cx - 14}" y1="${cy + 14}" x2="${cx + 14}" y2="${cy - 14}" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
      if (details) {
        out += `<text x="${cx}" y="${s.y + s.h - 14}" text-anchor="middle" class="dm-mono" font-size="14" fill="var(--red)">SIGKILL</text>`;
      }
    } else if (isExited) {
      if (details) {
        out += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" class="dm-mono" font-size="14" fill="var(--dim)">exit 0</text>`;
      }
    } else if (isLeading || isClaiming) {
      const R = 31;
      const working =
        isClaiming ||
        m.kind === 'savesCommit' ||
        m.kind === 'restores' ||
        m.kind === 'savesSnapshot' ||
        (m.kind === 'checksLeader' && m.node === s.id);

      // Filled circle = active leader; outline = claiming / waking (sibling of opening.js)
      if (isLeading) {
        out += `<circle class="alice" cx="${cx}" cy="${cy}" r="${R}" fill="var(--ink)"/>`;
        if (state.alice.activeCount !== null) {
          out += `<text class="alice-count dm-mono" x="${cx}" y="${cy + 9}" text-anchor="middle" font-size="26" font-weight="600" fill="var(--inv)">${state.alice.activeCount}</text>`;
        }
      } else {
        out += `<circle class="alice-claiming" cx="${cx}" cy="${cy}" r="${R}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8"/>`;
      }

      if (working) {
        const arcR = R + 5.5;
        const circ = 2 * Math.PI * arcR;
        const dashLen = isClaiming ? circ * 0.42 : circ * 0.65;
        out += `<circle cx="${cx}" cy="${cy}" r="${arcR}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${dashLen.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      }

      // Monospace nameplate below circle (sibling of opening.js)
      const plateW = details ? 78 : 60;
      const plateLabel = details ? `alice · e${state.alice.epoch}` : 'alice';
      out += `<rect x="${cx - plateW / 2}" y="${s.y + s.h - 29}" width="${plateW}" height="22" rx="5" fill="var(--soft)"/>`;
      out += `<text x="${cx}" y="${s.y + s.h - 13.5}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="500" fill="var(--ink)">${plateLabel}</text>`;
    }
  }

  // Shelf below (outside the processes): Lock (left) + Saved pieces (right)
  const shelfX = 48;
  const shelfY = 222;
  const shelfW = 584;
  const shelfH = 104;
  out += `<rect x="${shelfX}" y="${shelfY}" width="${shelfW}" height="${shelfH}" rx="12" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;
  out += `<line x1="${shelfX + 244}" y1="${shelfY + 14}" x2="${shelfX + 244}" y2="${shelfY + shelfH - 14}" stroke="var(--line)" stroke-width="1.2"/>`;

  // --- Left side of shelf: Lock with alice's name on it ---
  const lockX = shelfX + 18;
  const lockY = shelfY + 18;
  const lockOpen = !state.lock.node || state.lock.released || state.lock.expired;
  const lockDanger =
    !lockOpen &&
    state.lock.epoch === 1 &&
    state.lock.node &&
    state.nodes[state.lock.node]?.killed;
  const lockColor = lockDanger ? 'var(--red)' : lockOpen ? 'var(--dim)' : 'var(--blue)';

  out += padlockIcon(lockX, lockY, lockColor, lockOpen);

  const holderText = lockOpen ? 'open' : state.lock.node.toUpperCase();
  if (details) {
    const epStr = state.lock.epoch === 2 ? 'epoch 1 → 2' : state.lock.epoch === 1 ? 'epoch 1' : 'no epoch';
    out += `<text x="${lockX + 20}" y="${lockY + 13}" class="dm-sans" font-size="14" font-weight="600" fill="var(--ink)">Leader record · ${holderText}</text>`;
    out += `<text x="${lockX}" y="${lockY + 36}" class="dm-mono" font-size="14" fill="var(--mid)">${epStr}</text>`;
  } else {
    out += `<text x="${lockX + 20}" y="${lockY + 13}" class="dm-mono" font-size="14" font-weight="600" fill="var(--ink)">alice</text>`;
    out += `<text x="${lockX + 208}" y="${lockY + 13}" text-anchor="end" class="dm-mono" font-size="14" font-weight="600" fill="${lockColor}">${holderText}</text>`;
  }

  // Draining lock bar
  const barX = lockX;
  const barY = details ? lockY + 46 : lockY + 34;
  const barW = 208;
  const barH = 12;
  out += `<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="6" fill="var(--soft)" stroke="var(--line)" stroke-width="1"/>`;
  if (!lockOpen && state.lock.fraction > 0.005) {
    const fillW = Math.max(8, barW * state.lock.fraction);
    out += `<rect class="lock-bar-fill" x="${barX}" y="${barY}" width="${fillW.toFixed(1)}" height="${barH}" rx="6" fill="${lockColor}"/>`;
  }

  if (details) {
    let leaseText = 'no lease yet';
    if (state.lock.released) leaseText = 'released · epoch 1';
    else if (state.lock.expired) leaseText = `expired at ${formatClock(state.lock.expiresMs)}`;
    else if (state.lock.epoch === 1 && state.lock.node) {
      leaseText = `lease ${(state.lock.remainingMs / 1000).toFixed(1)} s left`;
    } else if (state.lock.epoch >= 2) {
      leaseText = 'lease 20 s nominal';
    }
    out += `<text x="${barX}" y="${barY + 28}" class="dm-mono" font-size="14" fill="${lockDanger ? 'var(--red)' : 'var(--mid)'}">${leaseText}</text>`;
  }

  // --- Right side of shelf: Saved pieces ---
  const saveX = shelfX + 264;
  const saveY = shelfY + 18;
  if (details) {
    out += `<text x="${saveX}" y="${saveY + 13}" class="dm-sans" font-size="14" font-weight="600" fill="var(--ink)">Saved commits</text>`;
  } else {
    out += `<text x="${saveX}" y="${saveY + 13}" class="dm-sans" font-size="14" font-weight="600" fill="var(--mid)">alice saved</text>`;
  }

  const commits = state.store.commits;
  if (details) {
    // Detailed commit tiles with byte sizes (407 B, 125 B, 125 B, ...) + 307 B snapshot outline
    const tileW = 54;
    const tileH = 26;
    const gap = 6;
    commits.forEach((c, idx) => {
      const tx = saveX + idx * (tileW + gap);
      const ty = saveY + 26;
      const fill = c.compacted ? 'var(--bg)' : 'var(--blue)';
      const stroke = 'var(--blue)';
      const ink = c.compacted ? 'var(--blue)' : 'var(--on-blue)';
      out += `<g class="commit-tile">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`;
      out += `<text x="${tx + tileW / 2}" y="${ty + 17.5}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="600" fill="${ink}">${c.bytes}</text>`;
      if (c.restored) {
        out += `<circle class="restored-mark" cx="${tx + tileW - 5}" cy="${ty + 5}" r="4" fill="var(--ink)"/>`;
      }
      out += `</g>`;
    });
    const metaY = saveY + 72;
    const restoredStr =
      state.store.restoredCount > 0
        ? `read ${commits.slice(0, state.store.restoredCount).map((c) => c.bytes).join(', ')} B`
        : commits.length > 0
        ? `${commits.map((c) => c.bytes).join(', ')} B`
        : 'none yet';
    const snapStr = state.store.snapshot ? ` · snap ${state.store.snapshot.bytes} B` : '';
    out += `<text x="${saveX}" y="${metaY}" class="dm-mono" font-size="13.5" fill="var(--mid)">${restoredStr}${snapStr}</text>`;
  } else {
    // Calm first-view blue tiles (sibling of opening.js database tiles)
    const tileW = 34;
    const tileH = 28;
    const gap = 10;
    commits.forEach((c, idx) => {
      const tx = saveX + idx * (tileW + gap);
      const ty = saveY + 30;
      const opacity = c.compacted ? '0.55' : '1';
      out += `<g class="commit-tile" opacity="${opacity}">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5.5" fill="var(--blue)"/>`;
      if (c.restored) {
        out += `<g class="restored-mark">${checkIcon(tx + tileW / 2, ty + tileH / 2)}</g>`;
      }
      out += `</g>`;
    });
  }

  return `<svg class="dm-svg dm-svg-wide" viewBox="0 0 680 340" role="img" aria-label="${esc(details ? state.detailSentence : state.sentence)}">${out}</svg>`;
}

function renderNarrow(state, { details = false } = {}) {
  // Dedicated phone drawing: viewBox 0 0 300 416 so 13-14px SVG font renders >= 12.8 CSS px at 320px!
  const m = state.current;
  const slots = [
    { id: 'a', label: 'A', x: 10, y: 54, w: 88, h: 122 },
    { id: 'b', label: 'B', x: 106, y: 54, w: 88, h: 122 },
    { id: 'c', label: 'C', x: 202, y: 54, w: 88, h: 122 },
  ];
  const personX = 150;
  const personY = 22;

  let out = '';

  // Person dot
  out += `<circle cx="${personX}" cy="${personY}" r="7" fill="var(--ink)"/>`;
  if (m.kind === 'ask') {
    out += `<circle cx="${personX + 18}" cy="${personY}" r="4.5" fill="var(--blue)"/>`;
  } else if (m.kind === 'noAnswer') {
    const cx = personX + 20;
    const cy = personY;
    out += `<path d="M ${cx - 5} ${cy - 5} L ${cx + 5} ${cy + 5} M ${cx + 5} ${cy - 5} L ${cx - 5} ${cy + 5}" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
  } else if (m.kind === 'answer') {
    const rx = personX + 34;
    out += `<rect x="${rx - 16}" y="${personY - 12}" width="32" height="24" rx="12" fill="var(--blue)"/>`;
    out += `<text x="${rx}" y="${personY + 4.5}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="600" fill="var(--on-blue)">${m.count}</text>`;
  }

  // Three process places A, B, C
  for (const s of slots) {
    const n = state.nodes[s.id];
    const isLeading = n.status === 'leading';
    const isClaiming = n.status === 'claiming';
    const isKilled = n.status === 'killed';
    const isExited = n.status === 'exited';
    const isStopping = n.status === 'stopping';

    const stroke = isKilled
      ? 'var(--red)'
      : isLeading || isClaiming
      ? 'var(--ink)'
      : 'var(--ring)';
    const sw = isLeading || isClaiming ? '1.8' : '1.35';
    const dash = isKilled || isExited || isStopping ? ' stroke-dasharray="4 3"' : '';
    const fill = isExited ? 'var(--bg)' : 'var(--sub)';

    out += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`;

    const labelCol = isKilled ? 'var(--red)' : isLeading ? 'var(--ink)' : 'var(--mid)';
    out += `<text x="${s.x + s.w / 2}" y="${s.y + 20}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="600" fill="${labelCol}">${s.label}</text>`;

    const cx = s.x + s.w / 2;
    const cy = s.y + 62;

    if (isKilled) {
      out += `<line x1="${cx - 12}" y1="${cy + 12}" x2="${cx + 12}" y2="${cy - 12}" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
    } else if (isLeading || isClaiming) {
      const R = 25;
      const working =
        isClaiming ||
        m.kind === 'savesCommit' ||
        m.kind === 'restores' ||
        m.kind === 'savesSnapshot' ||
        (m.kind === 'checksLeader' && m.node === s.id);

      if (isLeading) {
        out += `<circle class="alice" cx="${cx}" cy="${cy}" r="${R}" fill="var(--ink)"/>`;
        if (state.alice.activeCount !== null) {
          out += `<text class="alice-count dm-mono" x="${cx}" y="${cy + 7.5}" text-anchor="middle" font-size="22" font-weight="600" fill="var(--inv)">${state.alice.activeCount}</text>`;
        }
      } else {
        out += `<circle class="alice-claiming" cx="${cx}" cy="${cy}" r="${R}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8"/>`;
      }

      if (working) {
        const arcR = R + 4.5;
        const circ = 2 * Math.PI * arcR;
        const dashLen = isClaiming ? circ * 0.42 : circ * 0.65;
        out += `<circle cx="${cx}" cy="${cy}" r="${arcR}" fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="${dashLen.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      }

      const plateW = details ? 70 : 54;
      const plateLabel = details ? `alice·e${state.alice.epoch}` : 'alice';
      out += `<rect x="${cx - plateW / 2}" y="${s.y + s.h - 27}" width="${plateW}" height="21" rx="5" fill="var(--soft)"/>`;
      out += `<text x="${cx}" y="${s.y + s.h - 12}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="500" fill="var(--ink)">${plateLabel}</text>`;
    }
  }

  // Stacked shelf below: Lock box (top), Saved box (bottom) — generous breathing room, >=13px text
  const lockBoxY = 194;
  const lockBoxH = 92;
  out += `<rect x="10" y="${lockBoxY}" width="280" height="${lockBoxH}" rx="10" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;

  const lockOpen = !state.lock.node || state.lock.released || state.lock.expired;
  const lockDanger =
    !lockOpen &&
    state.lock.epoch === 1 &&
    state.lock.node &&
    state.nodes[state.lock.node]?.killed;
  const lockColor = lockDanger ? 'var(--red)' : lockOpen ? 'var(--dim)' : 'var(--blue)';
  const holderText = lockOpen ? 'open' : state.lock.node.toUpperCase();

  out += padlockIcon(24, lockBoxY + 14, lockColor, lockOpen);
  if (details) {
    const epStr = state.lock.epoch === 2 ? 'e1→2' : state.lock.epoch === 1 ? 'e1' : 'e0';
    out += `<text x="44" y="${lockBoxY + 27}" class="dm-sans" font-size="13" font-weight="600" fill="var(--ink)">Leader record · ${holderText}</text>`;
    out += `<text x="276" y="${lockBoxY + 27}" text-anchor="end" class="dm-mono" font-size="13" fill="var(--mid)">${epStr}</text>`;
  } else {
    out += `<text x="44" y="${lockBoxY + 27}" class="dm-mono" font-size="13" font-weight="600" fill="var(--ink)">alice</text>`;
    out += `<text x="276" y="${lockBoxY + 27}" text-anchor="end" class="dm-mono" font-size="13" font-weight="600" fill="${lockColor}">${holderText}</text>`;
  }

  const barX = 24;
  const barY = lockBoxY + 42;
  const barW = 252;
  const barH = 12;
  out += `<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="6" fill="var(--soft)" stroke="var(--line)" stroke-width="1"/>`;
  if (!lockOpen && state.lock.fraction > 0.005) {
    const fillW = Math.max(8, barW * state.lock.fraction);
    out += `<rect class="lock-bar-fill" x="${barX}" y="${barY}" width="${fillW.toFixed(1)}" height="${barH}" rx="6" fill="${lockColor}"/>`;
  }

  if (details) {
    let leaseText = 'no lease yet';
    if (state.lock.released) leaseText = 'released · epoch 1';
    else if (state.lock.expired) leaseText = `expired at ${formatClock(state.lock.expiresMs)}`;
    else if (state.lock.epoch === 1 && state.lock.node) {
      leaseText = `lease ${(state.lock.remainingMs / 1000).toFixed(1)} s left`;
    } else if (state.lock.epoch >= 2) {
      leaseText = 'lease 20 s nominal';
    }
    out += `<text x="${barX}" y="${barY + 30}" class="dm-mono" font-size="13" fill="${lockDanger ? 'var(--red)' : 'var(--mid)'}">${leaseText}</text>`;
  }

  // Saved box below lock
  const saveBoxY = 300;
  const saveBoxH = 104;
  out += `<rect x="10" y="${saveBoxY}" width="280" height="${saveBoxH}" rx="10" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;

  if (details) {
    out += `<text x="24" y="${saveBoxY + 25}" class="dm-sans" font-size="13" font-weight="600" fill="var(--ink)">Saved commits</text>`;
    const ackLabel = state.ack.step ? state.ack.step : 'save·check·answer';
    out += `<text x="276" y="${saveBoxY + 25}" text-anchor="end" class="dm-mono" font-size="13" fill="${state.ack.step ? 'var(--blue)' : 'var(--dim)'}">${ackLabel}</text>`;
  } else {
    out += `<text x="24" y="${saveBoxY + 25}" class="dm-sans" font-size="13" font-weight="600" fill="var(--mid)">alice saved</text>`;
  }

  const commits = state.store.commits;
  if (details) {
    const tileW = 46;
    const tileH = 26;
    const gap = 5;
    commits.forEach((c, idx) => {
      const tx = 24 + idx * (tileW + gap);
      const ty = saveBoxY + 38;
      const fill = c.compacted ? 'var(--bg)' : 'var(--blue)';
      const ink = c.compacted ? 'var(--blue)' : 'var(--on-blue)';
      out += `<g class="commit-tile">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5" fill="${fill}" stroke="var(--blue)" stroke-width="1.3"/>`;
      out += `<text x="${tx + tileW / 2}" y="${ty + 17}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="600" fill="${ink}">${c.bytes}</text>`;
      if (c.restored) {
        out += `<circle class="restored-mark" cx="${tx + tileW - 4}" cy="${ty + 4}" r="3.5" fill="var(--ink)"/>`;
      }
      out += `</g>`;
    });
    const meta = state.store.snapshot
      ? `read 407, 125, 125 · snap ${state.store.snapshot.bytes} B`
      : commits.length
      ? `${commits.map((c) => c.bytes).join(', ')} B`
      : 'none yet';
    out += `<text x="20" y="${saveBoxY + 86}" class="dm-mono" font-size="12.5" fill="var(--mid)">${meta}</text>`;
  } else {
    const tileW = 36;
    const tileH = 28;
    const gap = 10;
    commits.forEach((c, idx) => {
      const tx = 24 + idx * (tileW + gap);
      const ty = saveBoxY + 46;
      const opacity = c.compacted ? '0.55' : '1';
      out += `<g class="commit-tile" opacity="${opacity}">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5" fill="var(--blue)"/>`;
      if (c.restored) {
        out += `<g class="restored-mark">${checkIcon(tx + tileW / 2, ty + tileH / 2)}</g>`;
      }
      out += `</g>`;
    });
  }

  return `<svg class="dm-svg dm-svg-narrow" viewBox="0 0 300 416" role="img" aria-label="${esc(details ? state.detailSentence : state.sentence)}">${out}</svg>`;
}

export function renderStage(state, opts = {}) {
  return renderWide(state, opts) + renderNarrow(state, opts);
}

// Compact mini-stage for the 4-panel still storyboard (no-JS, print, reduced motion).
// viewBox 140x132 so at 320px (2x2 grid, ~136px card), 13px text renders >= 12.6 CSS px!
export function renderStillPanelSvg(state) {
  const slots = [
    { id: 'a', label: 'A', x: 4, y: 6, w: 40, h: 60 },
    { id: 'b', label: 'B', x: 50, y: 6, w: 40, h: 60 },
    { id: 'c', label: 'C', x: 96, y: 6, w: 40, h: 60 },
  ];
  let out = '';

  for (const s of slots) {
    const n = state.nodes[s.id];
    const isLeading = n.status === 'leading';
    const isKilled = n.status === 'killed';
    const stroke = isKilled ? 'var(--red)' : isLeading ? 'var(--ink)' : 'var(--ring)';
    const dash = isKilled ? ' stroke-dasharray="3 3"' : '';
    out += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="7" fill="var(--sub)" stroke="${stroke}" stroke-width="${isLeading ? '1.6' : '1.2'}"${dash}/>`;

    const cx = s.x + s.w / 2;
    const cy = s.y + 34;
    if (isKilled) {
      out += `<line x1="${cx - 7}" y1="${cy + 7}" x2="${cx + 7}" y2="${cy - 7}" stroke="var(--red)" stroke-width="1.8" stroke-linecap="round"/>`;
    } else if (isLeading) {
      out += `<circle cx="${cx}" cy="${cy}" r="15" fill="var(--ink)"/>`;
      if (state.alice.activeCount !== null) {
        out += `<text x="${cx}" y="${cy + 5.5}" text-anchor="middle" class="dm-mono" font-size="15" font-weight="600" fill="var(--inv)">${state.alice.activeCount}</text>`;
      }
    } else {
      out += `<text x="${cx}" y="${s.y + 21}" text-anchor="middle" class="dm-mono" font-size="14" fill="var(--mid)">${s.label}</text>`;
    }
  }

  // Lock bar
  const lockOpen = !state.lock.node || state.lock.released || state.lock.expired;
  const lockDanger =
    !lockOpen && state.lock.epoch === 1 && state.lock.node && state.nodes[state.lock.node]?.killed;
  const lockColor = lockDanger ? 'var(--red)' : lockOpen ? 'var(--dim)' : 'var(--blue)';
  out += `<rect x="4" y="76" width="132" height="10" rx="5" fill="var(--soft)" stroke="var(--line)" stroke-width="1"/>`;
  if (!lockOpen && state.lock.fraction > 0.005) {
    const fw = Math.max(8, 132 * state.lock.fraction);
    out += `<rect x="4" y="76" width="${fw.toFixed(1)}" height="10" rx="5" fill="${lockColor}"/>`;
  }

  // Saved pieces shelf
  out += `<rect x="4" y="96" width="132" height="30" rx="7" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.2"/>`;
  state.store.commits.forEach((c, idx) => {
    const tx = 12 + idx * 24;
    const ty = 103;
    out += `<rect x="${tx}" y="${ty}" width="18" height="16" rx="3.5" fill="var(--blue)" opacity="${c.compacted ? '0.55' : '1'}"/>`;
  });

  return `<svg class="dm-still-svg" viewBox="0 0 140 132" aria-hidden="true">${out}</svg>`;
}

// Player and mount() implementation for "The disappearing machine".
// Pure projection: playing and jumping call the exact same renderMoment(index).

import {
  deriveState,
  buildTimeline,
  momentIndexAtPlayTime,
  storyboardIndices,
  formatClock,
  esc,
} from './state.js';
import { renderStage, renderStillPanelSvg } from './render.js';

const silence = (recording) => `${(recording.signalToFirstAnswerMs / 1000).toFixed(recording.signalToFirstAnswerMs < 1000 ? 2 : 0)} s`;

export function renderStoryboardHtml(recording) {
  const [from, to] = [recording.leader.before.node, recording.leader.after.node].map((n) => n.toUpperCase());
  const indices = storyboardIndices(recording);
  const isCrash = recording.experiment === 'crash';
  const labels = isCrash
    ? [
        ['1. Running', `Process ${from} runs alice at 3. Three saved pieces are on the shelf.`],
        ['2. Killed, lock holds', `${from} is gone, the pieces are still there. First the lock must run out.`],
        ['3. Taken over', `After ${silence(recording)}, process ${to} reads the pieces and answers 3.`],
        ['4. Continues', `Process ${to} answers 4 and saves a fourth piece.`],
      ]
    : [
        ['1. Running', `Process ${from} runs alice at 3. Three saved pieces are on the shelf.`],
        ['2. Lock handed back', `Asked to stop, process ${from} hands the lock back at once.`],
        ['3. Taken over', `After ${silence(recording)}, process ${to} reads the pieces and answers 3.`],
        ['4. Continues', `Process ${to} answers 4 and saves a fourth piece.`],
      ];

  const cards = indices
    .map((idx, i) => {
      const s = deriveState(recording, idx);
      const [title, desc] = labels[i];
      return `<figure class="dm-still-card">
        ${renderStillPanelSvg(s)}
        <figcaption class="dm-still-cap"><strong>${esc(title)}</strong>${esc(desc)}</figcaption>
      </figure>`;
    })
    .join('');

  return `<div class="dm-still-grid">${cards}</div>`;
}

function formatMomentDetail(m) {
  switch (m.kind) {
    case 'ask': return m.what;
    case 'answer': return `count=${m.count}`;
    case 'noAnswer': return m.error;
    case 'savesCommit':
    case 'restores':
    case 'savesSnapshot': return `${m.bytes} B`;
    case 'leads':
    case 'claims':
    case 'released': return `epoch ${m.epoch}`;
    case 'signal': return m.signal;
    case 'exit': return m.signal || `code ${m.code}`;
    default: return '';
  }
}

function renderLedgerHtml(state) {
  const rec = state.lock;
  const epochStr = rec.epoch === 2 ? '1 → 2' : rec.epoch === 1 ? '1' : '0';
  const holder = rec.node && !rec.released && !rec.expired ? rec.node.toUpperCase() : 'none';
  const leaseStr = rec.released
    ? `released (old expiry ${rec.expiresMs} ms)`
    : rec.expired
    ? `expired at ${rec.expiresMs} ms`
    : rec.epoch === 1 && rec.node
    ? `${(rec.remainingMs / 1000).toFixed(2)} s left of ${(rec.expiresMs / 1000).toFixed(3)} s`
    : rec.epoch >= 2
    ? '20 s nominal (epoch 2)'
    : 'none';

  const savedBytes = state.store.commits.map((c) => `${c.bytes} B`).join(', ') || 'none';
  const restoredBytes =
    state.store.restoredCount > 0
      ? state.store.commits
          .slice(0, state.store.restoredCount)
          .map((c) => `${c.bytes} B`)
          .join(', ')
      : 'none yet';
  const snapStr = state.store.snapshot ? `${state.store.snapshot.bytes} B` : 'none';

  const ack = state.ack.chain;
  const ackLine = ack
    ? [
        `save ${ack.save ? `${ack.save.bytes} B @ ${ack.save.tMs} ms` : '—'}`,
        `check ${ack.check ? `${ack.check.node.toUpperCase()} @ ${ack.check.tMs} ms` : '—'}`,
        `answer ${ack.answer ? `count=${ack.answer.count} @ ${ack.answer.tMs} ms` : '—'}`,
      ].join(' → ')
    : 'save → check → answer';

  return `
    <div><strong>Leader record:</strong> ${esc(holder)} · epoch ${esc(epochStr)}</div>
    <div><strong>Lease:</strong> ${esc(leaseStr)}</div>
    <div><strong>Saved / read back:</strong> ${esc(savedBytes)} / ${esc(restoredBytes)} · snap ${esc(snapStr)}</div>
    <div><strong>Write order:</strong> <span class="dm-mono">${esc(ackLine)}</span></div>
  `;
}

let styleRefCount = 0;

function retainStyle(cssText) {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('dm-machine-styles');
  if (!el) {
    el = document.createElement('style');
    el.id = 'dm-machine-styles';
    el.textContent = cssText;
    document.head.appendChild(el);
  }
  styleRefCount++;
}

function releaseStyle() {
  if (typeof document === 'undefined') return;
  styleRefCount = Math.max(0, styleRefCount - 1);
  if (styleRefCount === 0) {
    const el = document.getElementById('dm-machine-styles');
    if (el) el.remove();
  }
}

export function createMount(RECORDINGS, CSS_TEXT) {
  return function mount(host, options = {}) {
    if (!host) throw new Error('mount(host) requires a host element');
    retainStyle(CSS_TEXT);

    const mql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let reducedMotion =
      typeof options.reducedMotion === 'boolean'
        ? options.reducedMotion
        : Boolean(mql && mql.matches);
    const onStatus = typeof options.onStatus === 'function' ? options.onStatus : null;

    const timelines = {
      crash: buildTimeline(RECORDINGS.crash),
      handover: buildTimeline(RECORDINGS.handover),
    };

    let mode = 'crash';
    let details = false;
    let showingStill = reducedMotion;
    let index = 0;
    let playMs = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;
    let destroyed = false;
    let lastRenderedKey = '';
    let lastAnnounced = '';

    host.innerHTML = `
      <div class="dm-root" data-dm-root>
        <div class="dm-still" data-dm-still ${showingStill ? '' : 'hidden'}>
          <div data-dm-still-body>${renderStoryboardHtml(RECORDINGS.crash)}</div>
          <div class="dm-still-bar">
            <button type="button" class="dm-pill-btn" data-dm-open-player>Open interactive replay</button>
          </div>
        </div>
        <div class="dm-interactive" data-dm-interactive ${showingStill ? 'hidden' : ''}>
          <div class="dm-top">
            <div class="dm-switch" role="group" aria-label="Recording">
              <button type="button" class="dm-mode-btn" data-dm-mode="crash" aria-pressed="true">
                Killed <span class="dm-mode-time dm-mono">${silence(RECORDINGS.crash)}</span>
              </button>
              <button type="button" class="dm-mode-btn" data-dm-mode="handover" aria-pressed="false">
                Asked to stop <span class="dm-mode-time dm-mono">${silence(RECORDINGS.handover)}</span>
              </button>
            </div>
            <div class="dm-top-actions">
              <button type="button" class="dm-pill-btn" data-dm-details aria-pressed="false">Details</button>
            </div>
          </div>
          <div class="dm-workspace">
            <div class="dm-main">
              <div class="dm-stage" data-dm-stage></div>
              <p class="dm-sentence" data-dm-sentence aria-live="polite" aria-atomic="true"></p>
              <div class="dm-controls">
                <button type="button" class="dm-play-btn" data-dm-play aria-label="Play">Play</button>
                <button type="button" class="dm-step-btn" data-dm-prev aria-label="Previous moment">‹</button>
                <button type="button" class="dm-step-btn" data-dm-next aria-label="Next moment">›</button>
                <div class="dm-scrub-wrap">
                  <input type="range" class="dm-scrub" data-dm-scrub min="0" max="1000" value="0" aria-label="Timeline position">
                </div>
                <span class="dm-clock dm-mono" data-dm-clock>0 ms</span>
              </div>
              <p class="dm-timing-note" data-dm-timing></p>
            </div>
            <aside class="dm-inspector" data-dm-inspector hidden aria-label="Recorded moments">
              <div class="dm-inspector-head">
                <span>Recorded moments</span>
                <span class="dm-inspector-meta dm-mono" data-dm-moment-count></span>
              </div>
              <div class="dm-ledger" data-dm-ledger></div>
              <div class="dm-moments" data-dm-moments role="list"></div>
            </aside>
          </div>
        </div>
        <p class="dm-foot">Recorded on 30 December 2026 with workerd 1.20261227.1: three processes and a test store on one computer, not three machines. Independent of Cloudflare.</p>
      </div>
    `;

    const q = (sel) => host.querySelector(sel);
    const rootEl = q('[data-dm-root]');
    const stillEl = q('[data-dm-still]');
    const stillBodyEl = q('[data-dm-still-body]');
    const openPlayerBtn = q('[data-dm-open-player]');
    const interactiveEl = q('[data-dm-interactive]');
    const modeBtns = [...host.querySelectorAll('[data-dm-mode]')];
    const detailsBtn = q('[data-dm-details]');
    const stageEl = q('[data-dm-stage]');
    const sentenceEl = q('[data-dm-sentence]');
    const playBtn = q('[data-dm-play]');
    const prevBtn = q('[data-dm-prev]');
    const nextBtn = q('[data-dm-next]');
    const scrubEl = q('[data-dm-scrub]');
    const clockEl = q('[data-dm-clock]');
    const timingEl = q('[data-dm-timing]');
    const inspectorEl = q('[data-dm-inspector]');
    const momentCountEl = q('[data-dm-moment-count]');
    const ledgerEl = q('[data-dm-ledger]');
    const momentsEl = q('[data-dm-moments]');

    let momentButtons = [];

    function currentRecording() {
      return RECORDINGS[mode];
    }

    function currentTimeline() {
      return timelines[mode];
    }

    function buildMomentsList() {
      const rec = currentRecording();
      momentCountEl.textContent = `${rec.moments.length} moments`;
      const frag = document.createDocumentFragment();
      momentButtons = rec.moments.map((m, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'dm-moment-row dm-mono' +
          (m.kind === 'noAnswer' || m.kind === 'signal' || (m.kind === 'exit' && m.signal)
            ? ' is-red'
            : '');
        btn.dataset.index = String(i);
        btn.innerHTML = `<span>${m.tMs}ms</span><span>${esc(m.kind)}</span><span>${esc(m.node.toUpperCase())}</span><span class="dm-moment-detail">${esc(formatMomentDetail(m))}</span>`;
        frag.appendChild(btn);
        return btn;
      });
      momentsEl.innerHTML = '';
      momentsEl.appendChild(frag);
    }

    function updateTimingNote() {
      const tl = currentTimeline();
      if (mode === 'crash') {
        timingEl.textContent = `In reality nobody answered for ${silence(RECORDINGS.crash)}. Shown faster here.`;
      } else {
        timingEl.textContent = `In reality nobody answered for ${silence(RECORDINGS.handover)}. Shown slower here.`;
      }
    }

    function renderMoment(nextIndex, { scrollList = true } = {}) {
      const rec = currentRecording();
      const tl = currentTimeline();
      const clamped = Math.max(0, Math.min(rec.moments.length - 1, nextIndex));
      index = clamped;

      const state = deriveState(rec, index);
      const renderKey = `${mode}:${index}:${details ? 1 : 0}`;
      if (renderKey !== lastRenderedKey) {
        lastRenderedKey = renderKey;
        stageEl.innerHTML = renderStage(state, { details });
        const line = details ? state.detailSentence : state.sentence;
        sentenceEl.textContent = line;
        clockEl.textContent = formatClock(state.tMs);
        scrubEl.max = String(tl.totalPlayMs);
        scrubEl.value = String(tl.playTimes[index]);
        scrubEl.setAttribute('aria-valuetext', `${formatClock(state.tMs)}, ${line}`);

        if (details) {
          ledgerEl.innerHTML = renderLedgerHtml(state);
          for (let i = 0; i < momentButtons.length; i++) {
            momentButtons[i].classList.toggle('is-active', i === index);
          }
          if (scrollList && momentButtons[index]) {
            const row = momentButtons[index];
            const top = row.offsetTop - momentsEl.clientHeight / 2 + row.offsetHeight / 2;
            momentsEl.scrollTop = Math.max(0, top);
          }
        }

        if (line !== lastAnnounced) {
          lastAnnounced = line;
          if (onStatus) onStatus(line, state);
        }
      }
      return state;
    }

    function syncPlayButton() {
      playBtn.textContent = playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function pause() {
      playing = false;
      stopRaf();
      syncPlayButton();
    }

    function tick(now) {
      if (destroyed || !playing) return;
      rafId = 0;
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;
      const tl = currentTimeline();
      playMs = Math.min(tl.totalPlayMs, playMs + dt);
      const nextIdx = momentIndexAtPlayTime(tl, playMs);
      renderMoment(nextIdx);
      if (playMs >= tl.totalPlayMs) {
        playing = false;
        syncPlayButton();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function play() {
      if (destroyed) return;
      if (showingStill) {
        showingStill = false;
        stillEl.hidden = true;
        interactiveEl.hidden = false;
      }
      const tl = currentTimeline();
      if (playMs >= tl.totalPlayMs || index >= currentRecording().moments.length - 1) {
        playMs = 0;
        renderMoment(0);
      } else {
        playMs = tl.playTimes[index];
      }
      playing = true;
      syncPlayButton();
      lastTs = performance.now();
      stopRaf();
      rafId = requestAnimationFrame(tick);
    }

    function showFinal() {
      if (destroyed) return;
      pause();
      if (showingStill) {
        showingStill = false;
        stillEl.hidden = true;
        interactiveEl.hidden = false;
      }
      const rec = currentRecording();
      const tl = currentTimeline();
      playMs = tl.totalPlayMs;
      renderMoment(rec.moments.length - 1);
    }

    function jumpTo(nextIdx) {
      pause();
      const rec = currentRecording();
      const tl = currentTimeline();
      const clamped = Math.max(0, Math.min(rec.moments.length - 1, nextIdx));
      playMs = tl.playTimes[clamped];
      renderMoment(clamped);
    }

    function setMode(nextMode) {
      if (nextMode !== 'crash' && nextMode !== 'handover') return;
      if (nextMode === mode) return;
      pause();
      mode = nextMode;
      playMs = 0;
      index = 0;
      lastRenderedKey = '';
      for (const b of modeBtns) {
        b.setAttribute('aria-pressed', String(b.dataset.dmMode === mode));
      }
      stillBodyEl.innerHTML = renderStoryboardHtml(currentRecording());
      updateTimingNote();
      buildMomentsList();
      renderMoment(0);
      if (!reducedMotion) play(); // Otherwise the quick answer of a polite stop is easily missed.
    }

    function setDetails(nextDetails) {
      details = Boolean(nextDetails);
      detailsBtn.setAttribute('aria-pressed', String(details));
      inspectorEl.hidden = !details;
      lastRenderedKey = '';
      renderMoment(index);
    }

    // Event handlers
    const onPlayClick = () => (playing ? pause() : play());
    const onPrevClick = () => jumpTo(index - 1);
    const onNextClick = () => jumpTo(index + 1);
    const onDetailsClick = () => setDetails(!details);
    const onOpenPlayer = () => {
      showingStill = false;
      stillEl.hidden = true;
      interactiveEl.hidden = false;
      renderMoment(index);
    };
    const onModeClick = (e) => setMode(e.currentTarget.dataset.dmMode);
    const onScrubInput = () => {
      pause();
      const tl = currentTimeline();
      playMs = Number(scrubEl.value);
      const nextIdx = momentIndexAtPlayTime(tl, playMs);
      renderMoment(nextIdx);
    };
    const onScrubKeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        jumpTo(index - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        jumpTo(index + 1);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        jumpTo(index + 10);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        jumpTo(index - 10);
      } else if (e.key === 'Home') {
        e.preventDefault();
        jumpTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        jumpTo(currentRecording().moments.length - 1);
      }
    };
    const onMomentsClick = (e) => {
      const btn = e.target.closest('.dm-moment-row');
      if (!btn) return;
      jumpTo(Number(btn.dataset.index));
    };
    const onRootKeydown = (e) => {
      if (e.key === ' ' && e.target === scrubEl) {
        e.preventDefault();
        playing ? pause() : play();
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden && playing) pause();
    };

    playBtn.addEventListener('click', onPlayClick);
    prevBtn.addEventListener('click', onPrevClick);
    nextBtn.addEventListener('click', onNextClick);
    detailsBtn.addEventListener('click', onDetailsClick);
    openPlayerBtn.addEventListener('click', onOpenPlayer);
    for (const b of modeBtns) b.addEventListener('click', onModeClick);
    scrubEl.addEventListener('input', onScrubInput);
    scrubEl.addEventListener('keydown', onScrubKeydown);
    momentsEl.addEventListener('click', onMomentsClick);
    rootEl.addEventListener('keydown', onRootKeydown);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Initial render
    updateTimingNote();
    buildMomentsList();
    renderMoment(0);

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      stopRaf();
      playBtn.removeEventListener('click', onPlayClick);
      prevBtn.removeEventListener('click', onPrevClick);
      nextBtn.removeEventListener('click', onNextClick);
      detailsBtn.removeEventListener('click', onDetailsClick);
      openPlayerBtn.removeEventListener('click', onOpenPlayer);
      for (const b of modeBtns) b.removeEventListener('click', onModeClick);
      scrubEl.removeEventListener('input', onScrubInput);
      scrubEl.removeEventListener('keydown', onScrubKeydown);
      momentsEl.removeEventListener('click', onMomentsClick);
      rootEl.removeEventListener('keydown', onRootKeydown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      host.innerHTML = '';
      releaseStyle();
    }

    function getState() {
      const s = deriveState(currentRecording(), index);
      return {
        mode,
        index,
        totalMoments: s.totalMoments,
        tMs: s.tMs,
        playing,
        details,
        showingStill,
        count: s.alice.count,
        epoch: s.alice.epoch,
        phase: s.phase,
        sentence: details ? s.detailSentence : s.sentence,
      };
    }

    return {
      play,
      pause,
      showFinal,
      destroy,
      getState,
    };
  };
}

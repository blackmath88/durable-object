// Pure state helpers for the right-column gallery:
// row disclosure ("2 more" / "Show fewer"), selection, and return snapshot.
// No DOM required; directly testable in Node.

export const INITIAL_VISIBLE_ROWS = 2;

export function createGalleryState() {
  const expanded = new Map(); // exampleId -> boolean (whether >2 rows are shown)
  const uiState = new Map();  // `${exampleId}/${slug}` -> local presentation state (e.g. rule, muted)
  let openApp = null;         // { exampleId, slug } | null
  let returnSnapshot = null;  // { exampleId, slug, step, playing, scrollTop } | null

  function isExpanded(exampleId) {
    return Boolean(expanded.get(exampleId));
  }

  function setExpanded(exampleId, value) {
    expanded.set(exampleId, Boolean(value));
  }

  function toggleExpanded(exampleId) {
    const next = !isExpanded(exampleId);
    expanded.set(exampleId, next);
    return next;
  }

  function visibleApps(exampleId, allApps) {
    if (allApps.length <= INITIAL_VISIBLE_ROWS || isExpanded(exampleId)) {
      return allApps.slice();
    }
    return allApps.slice(0, INITIAL_VISIBLE_ROWS);
  }

  function hiddenCount(exampleId, allApps) {
    if (isExpanded(exampleId)) return 0;
    return Math.max(0, allApps.length - INITIAL_VISIBLE_ROWS);
  }

  function open(exampleId, slug, snapshot = null) {
    if (!openApp && snapshot) {
      returnSnapshot = {
        exampleId,
        slug,
        step: snapshot.step ?? 0,
        playing: Boolean(snapshot.playing),
        scrollTop: snapshot.scrollTop ?? 0,
      };
    } else if (returnSnapshot && returnSnapshot.exampleId === exampleId) {
      // Switching between rows updates which row gets focus on return,
      // while preserving the original explanation step, play state, and scrollTop.
      returnSnapshot = { ...returnSnapshot, slug };
    }
    openApp = { exampleId, slug };
    return openApp;
  }

  function close() {
    const snap = returnSnapshot;
    openApp = null;
    returnSnapshot = null;
    return snap;
  }

  function getOpen() {
    return openApp ? { ...openApp } : null;
  }

  function getSnapshot() {
    return returnSnapshot ? { ...returnSnapshot } : null;
  }

  function getUi(exampleId, slug, defaults = {}) {
    const key = `${exampleId}/${slug}`;
    if (!uiState.has(key)) {
      uiState.set(key, { ...defaults });
    }
    return { ...defaults, ...uiState.get(key) };
  }

  function setUi(exampleId, slug, patch) {
    const key = `${exampleId}/${slug}`;
    const prev = uiState.get(key) ?? {};
    const next = { ...prev, ...patch };
    uiState.set(key, next);
    return next;
  }

  function clearForExampleChange(newExampleId) {
    if (openApp && openApp.exampleId !== newExampleId) {
      openApp = null;
      returnSnapshot = null;
    }
  }

  return {
    isExpanded,
    setExpanded,
    toggleExpanded,
    visibleApps,
    hiddenCount,
    open,
    close,
    getOpen,
    getSnapshot,
    getUi,
    setUi,
    clearForExampleChange,
  };
}

export function parseHashRoute(hash) {
  const clean = String(hash || "").replace(/^#/, "");
  const [id = "", sub = ""] = clean.split("/");
  return { id, sub: sub || null };
}

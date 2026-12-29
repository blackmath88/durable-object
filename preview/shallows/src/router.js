// Single hash router for the entire page.
// Owns location.hash, deep links (#counter .. #tenants), Back button, Escape,
// ArrowRight inside modal, and scroll + focus restoration.

export function initRouter({ catalogue }) {
  // Where the reader was when the example opened. A deep link has no such place.
  let origin = null;

  // The rest of the page leaves the tab order and the accessibility tree while an example is open.
  const setBackground = (inert) => {
    for (const el of document.querySelectorAll("body > :not(#cat-view, script)")) el.inert = inert;
  };

  function lockScroll(id, deepLink) {
    origin = deepLink ? null : { id, y: window.scrollY };
    setBackground(true);
    document.body.style.top = `-${window.scrollY}px`;
    document.documentElement.classList.add("cat-modal-open");
  }

  function unlockScroll(shownCard) {
    setBackground(false);
    document.documentElement.classList.remove("cat-modal-open");
    document.body.style.top = "";
    const card = origin ? document.querySelector(`#cat-grid [data-id="${origin.id}"]`) : shownCard;
    if (origin) window.scrollTo({ top: origin.y, behavior: "instant" });
    else card.scrollIntoView({ block: "center", behavior: "instant" });
    card.focus({ preventScroll: true });
    origin = null;
  }

  function syncFromHash(deepLink = false) {
    const id = location.hash.slice(1);
    const shown = catalogue.getOpen();
    if (catalogue.hasExample(id)) {
      if (!shown) lockScroll(id, deepLink);
      if (shown !== id) catalogue.openExample(id);
    } else if (shown) {
      unlockScroll(catalogue.closeExample());
    }
  }

  function open(id) {
    if (!catalogue.hasExample(id)) return;
    // Moving between examples keeps one history entry, so Back always leads to the gallery.
    if (catalogue.getOpen()) history.replaceState(history.state, "", "#" + id);
    else history.pushState({ fromGallery: true }, "", "#" + id);
    syncFromHash();
  }

  function close() {
    if (!catalogue.getOpen()) return;
    if (history.state?.fromGallery) {
      history.back();
    } else {
      history.replaceState(null, "", "#catalogue");
      syncFromHash();
    }
  }

  window.addEventListener("popstate", () => syncFromHash());
  window.addEventListener("hashchange", () => syncFromHash());

  window.addEventListener("keydown", (e) => {
    const currentOpen = catalogue.getOpen();
    if (!currentOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowRight") {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      const nx = catalogue.nextExample();
      if (nx) open(nx);
    }
  });

  // Expose router hooks for catalogue cards and modal controls
  const api = { open, close, navigate: open, syncFromHash };
  window.__shallowsRouter = api;

  syncFromHash(true);

  return api;
}

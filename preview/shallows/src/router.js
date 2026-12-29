// Single hash router for the entire page.
// Owns location.hash, deep links (#counter .. #tenants), Back button, Escape,
// ArrowRight inside modal, and scroll + focus restoration.

export function initRouter({ catalogue }) {
  let savedScrollY = null;
  let initialOpenedId = null;
  let pushedHistory = false;

  // The rest of the page leaves the tab order and the accessibility tree while an example is open.
  const setBackground = (inert) => {
    for (const el of document.querySelectorAll("body > :not(#cat-view, script)")) el.inert = inert;
  };

  function lockScroll() {
    setBackground(true);
    savedScrollY = window.scrollY;
    document.documentElement.classList.add("cat-modal-open");
    document.body.style.top = `-${savedScrollY}px`;
  }

  function unlockScroll(targetCard, sameAsInitial) {
    setBackground(false);
    document.documentElement.classList.remove("cat-modal-open");
    document.body.style.top = "";
    if (savedScrollY !== null && sameAsInitial) {
      window.scrollTo({ top: savedScrollY, behavior: "instant" });
    } else if (targetCard) {
      targetCard.scrollIntoView({ block: "center", behavior: "instant" });
    }
    if (targetCard) {
      targetCard.focus({ preventScroll: true });
    }
    savedScrollY = null;
    initialOpenedId = null;
  }

  function syncFromHash() {
    const id = location.hash.replace(/^#/, "");
    const currentOpen = catalogue.getOpen();

    if (catalogue.hasExample(id)) {
      if (!currentOpen) {
        lockScroll();
        // A deep link has no earlier reading position, so it returns to its card instead.
        initialOpenedId = pushedHistory ? id : null;
      }
      if (currentOpen !== id) {
        catalogue.openExample(id);
      }
      return;
    }

    // Hash is not a catalogue example — close modal if open
    if (currentOpen) {
      const same = currentOpen === initialOpenedId;
      const card = catalogue.closeExample();
      unlockScroll(card, same);
      pushedHistory = false;
    }
  }

  function open(id) {
    if (!catalogue.hasExample(id)) return;
    if (catalogue.getOpen()) {
      // Navigating between examples inside modal
      history.replaceState({ shallowsExample: id }, "", "#" + id);
      catalogue.openExample(id);
      return;
    }
    pushedHistory = true;
    history.pushState({ shallowsExample: id }, "", "#" + id);
    syncFromHash();
  }

  function close() {
    if (!catalogue.getOpen()) return;
    if (pushedHistory) {
      pushedHistory = false;
      history.back();
    } else {
      // Opened via direct deep link (no prior gallery history entry)
      history.replaceState(null, "", "#catalogue");
      syncFromHash();
    }
  }

  window.addEventListener("popstate", syncFromHash);
  window.addEventListener("hashchange", syncFromHash);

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

  // Handle direct deep link on initial load
  syncFromHash();

  return api;
}

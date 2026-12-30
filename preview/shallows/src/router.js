// Single hash router for the entire page.
// Owns location.hash, deep links (#counter .. #tenants, #counter/machine), Back button, Escape,
// ArrowRight inside modal, and scroll + focus restoration.

export function initRouter({ catalogue, doors }) {
  const view = document.getElementById("cat-view");
  // The rest of the page leaves the tab order and the accessibility tree while an example is open.
  const setBackground = (inert) => {
    for (const el of document.querySelectorAll("body > :not(#cat-view, script)")) el.inert = inert;
  };

  function lockScroll() {
    setBackground(true);
    document.body.style.top = `-${window.scrollY}px`;
    document.documentElement.classList.add("cat-modal-open");
  }

  function unlockScroll(shownCard, origin) {
    setBackground(false);
    document.documentElement.classList.remove("cat-modal-open");
    document.body.style.top = "";
    const card = origin ? document.querySelector(`#cat-grid [data-id="${origin.id}"]`) : shownCard;
    if (origin) window.scrollTo({ top: origin.y, behavior: "instant" });
    else card.scrollIntoView({ block: "center", behavior: "instant" });
    card.focus({ preventScroll: true });
  }

  // Where the reader was when the example opened. It lives in the history entry, so it
  // survives a reload. A deep link has no such place.
  let origin = null;

  function syncFromHash() {
    const [id, door] = location.hash.slice(1).split("/");
    const shown = catalogue.getOpen();
    const inDoor = catalogue.hasExample(id) && door !== undefined && door === doors.slugOf(id);
    const left = inDoor ? null : doors.hide();
    if (catalogue.hasExample(id)) {
      if (!shown) lockScroll();
      origin = history.state?.origin ?? null;
      if (shown !== id || left) {
        catalogue.openExample(id);
        doors.offer(id);
      }
      if (inDoor) doors.show(id);
      else if (left === id) document.querySelector("[data-door]").focus({ preventScroll: true });
    } else if (shown) {
      unlockScroll(catalogue.closeExample(), origin);
    }
  }

  function open(id) {
    if (!catalogue.hasExample(id)) return;
    // Moving between examples keeps one history entry, so Back always leads to the gallery.
    if (catalogue.getOpen()) history.replaceState(history.state, "", "#" + id);
    else history.pushState({ origin: { id, y: window.scrollY } }, "", "#" + id);
    syncFromHash();
  }

  function openDoor(id) {
    history.pushState({ ...history.state, door: true }, "", `#${id}/${doors.slugOf(id)}`);
    syncFromHash();
  }

  function close() {
    if (!catalogue.getOpen()) return;
    if (doors.getShown()) {
      if (history.state?.door) history.back();
      else {
        history.replaceState(history.state, "", "#" + doors.getShown());
        syncFromHash();
      }
      return;
    }
    if (history.state?.origin) {
      history.back();
    } else {
      history.replaceState(null, "", "#catalogue");
      syncFromHash();
    }
  }

  window.addEventListener("popstate", syncFromHash);
  window.addEventListener("hashchange", syncFromHash);

  window.addEventListener("keydown", (e) => {
    const currentOpen = catalogue.getOpen();
    if (!currentOpen) return;
    if (e.key === "Tab") {
      const active = document.activeElement;
      const stops = [...view.querySelectorAll("button, a[href], input, summary, [tabindex]")].filter(
        (el) => el.tabIndex >= 0 && !el.matches(":disabled") && el.checkVisibility({ visibilityProperty: true }) &&
          (!el.closest("details:not([open])") || el.matches("summary")),
      );
      if (e.shiftKey) stops.reverse();
      if (active === stops.at(-1) || !stops.includes(active)) {
        e.preventDefault();
        const direction = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
        const next = stops.find((el) => active.compareDocumentPosition(el) & direction);
        (next ?? stops[0])?.focus();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowRight" && !doors.getShown()) {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      const nx = catalogue.nextExample();
      if (nx) open(nx);
    }
  });

  document.getElementById("cat-side").addEventListener("click", (e) => {
    const door = e.target.closest("[data-door]");
    if (door) openDoor(door.dataset.door);
  });

  // Expose router hooks for catalogue cards and modal controls
  const api = { open, close, navigate: open, syncFromHash };
  window.__shallowsRouter = api;

  syncFromHash();

  return api;
}

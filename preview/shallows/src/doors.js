// Some examples raise a question their drawing can't answer. One quiet button there leads to a
// drawing made from a recording of real workerd processes. #counter/machine opens it directly.

const DOORS = {
  counter: { slug: "machine", ask: "What if the machine disappears?" },
  memory: { slug: "database", ask: "What if it is saved?" },
  seat: { slug: "waiting", ask: "What if it waits in between?" },
};

export function initDoors({ catalogue, isReducedMotion }) {
  const view = document.getElementById("cat-view");
  const back = document.getElementById("cat-back");
  const room = document.createElement("section");
  room.id = "cat-door";
  room.hidden = true;
  view.append(room);

  let shown = null;
  let figure = null;
  let turn = 0;

  const slugOf = (id) => DOORS[id]?.slug ?? null;

  // Called whenever an example has been opened.
  function offer(id) {
    if (!DOORS[id]) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.dataset.door = id;
    button.textContent = DOORS[id].ask;
    view.querySelector("#cat-side .row").append(button);
  }

  async function show(id) {
    if (shown === id) return;
    hide();
    shown = id;
    const mine = ++turn;
    catalogue.getBigStage().stop();
    view.classList.add("in-door");
    back.textContent = "Back to the example";
    room.innerHTML = `<h2 id="cat-door-heading" tabindex="-1"></h2><div class="door-figure"></div><p class="sr-only" role="status"></p>`;
    const [heading, host, status] = room.children;
    heading.textContent = DOORS[id].ask;
    view.setAttribute("aria-labelledby", heading.id);
    room.hidden = false;
    room.scrollTop = 0;
    heading.focus({ preventScroll: true });
    let mount;
    try {
      ({ mount } = await import(`./figures/${DOORS[id].slug}.js`));
    } catch {
      if (mine !== turn) return;
      status.classList.remove("sr-only");
      status.textContent = "The figure could not load.";
      return;
    }
    if (mine !== turn) return; // closed or changed while it loaded
    figure = mount(host, {
      reducedMotion: isReducedMotion(),
      // The machine and database figures already provide their own live region.
      onStatus: id === "seat" ? (text) => {
        status.textContent = text;
      } : undefined,
    });
    if (!isReducedMotion()) figure.play(); // otherwise it opens as a still that tells the whole story
  }

  function hide() {
    if (!shown) return;
    const id = shown;
    shown = null;
    turn++;
    figure?.destroy();
    figure = null;
    room.hidden = true;
    room.replaceChildren();
    view.classList.remove("in-door");
    back.textContent = "All examples";
    return id;
  }

  function syncMotion() {
    if (!figure) return;
    const active = document.activeElement;
    const hadFocus = room.contains(active);
    if (figure.setReducedMotion) figure.setReducedMotion(isReducedMotion());
    else if (isReducedMotion()) figure.showFinal();
    if (hadFocus && (!room.contains(active) || !active.getClientRects().length)) {
      room.firstElementChild.focus({ preventScroll: true });
    }
  }

  return { slugOf, offer, show, hide, syncMotion, getShown: () => shown };
}

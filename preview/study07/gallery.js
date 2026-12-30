// Right-column gallery integration for Study 07.
// Owns row rendering, disclosure, application mounting, and return snapshot restoration.
// Router remains the single owner of location.hash, Back, Escape, focus loop, and scroll lock.

import { createEventStore } from "./events.js";
import { createGalleryState } from "./state.js";
import { createSoundEngine } from "./sound.js";
import { getAppsForExample, findApp } from "./apps/registry.js";

const CHEVRON_SVG =
  `<svg class="gallery-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">` +
  `<path d="M4.5 6.25L8 9.75l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>` +
  `</svg>`;

const BACK_SVG =
  `<svg class="exp-return-mark" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">` +
  `<path d="M10 3.5L5.5 8 10 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>` +
  `</svg>`;

function isReducedMotion() {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function installGallery({ catalogue, clock } = {}) {
  const store = createEventStore();
  const state = createGalleryState();
  const sound = createSoundEngine();

  let mountedApp = null;       // { exampleId, slug, instance } | null
  let currentExampleId = null;

  const $view = () => document.getElementById("cat-view");
  const $side = () => document.getElementById("cat-side");
  const $stage = () => document.getElementById("cat-stage");

  function destroyMounted() {
    if (mountedApp) {
      try {
        mountedApp.instance?.destroy();
      } catch {
        // ignore disposal errors
      }
      mountedApp = null;
    }
    const stage = $stage();
    if (stage) {
      stage.querySelectorAll(".app-stage-svg").forEach((el) => el.remove());
    }
  }

  // Re-organize Study 06's #cat-side into the exact Study 07 reading order:
  // 1. Title, 2. Short description, 3. Steps (without per-step code boxes),
  // 4. Active step code, 5. Playback & documentation link,
  // 6. Recorded experiment (where one exists), 7. Technical note disclosure,
  // 8. "Where would I use this?" heading + gallery rows.
  function structureColumn(exampleId) {
    const side = $side();
    if (!side || side.querySelector(".exp-body")) return;

    const heading = side.querySelector("#cat-example-heading");
    const titleHadFocus = heading !== null && document.activeElement === heading;
    const desc = heading?.nextElementSibling;
    const beats = side.querySelector("#cat-beats");
    const row = side.querySelector(".row");
    const note = side.querySelector("#cat-note");

    // Extract each step's code into a dataset attribute and show only the active step's code below #cat-beats.
    const stepCodes = [];
    if (beats) {
      for (const btn of beats.querySelectorAll("button")) {
        const codeEl = btn.querySelector("code");
        const codeText = codeEl ? codeEl.innerHTML.replace(/<br\s*\/?>/gi, "\n").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : "";
        stepCodes.push(codeText);
        if (codeEl) codeEl.remove();
      }
    }

    const activeCode = document.createElement("pre");
    activeCode.id = "cat-step-code";
    activeCode.className = "cat-step-code";
    const codeInner = document.createElement("code");
    codeInner.textContent = stepCodes[0] || "";
    activeCode.append(codeInner);
    activeCode.dataset.codes = JSON.stringify(stepCodes);

    // Move any recorded experiment button ([data-door]) into its own dedicated slot right after playback & docs.
    const doorBtn = row?.querySelector("[data-door]") || null;
    let doorSlot = null;
    if (doorBtn) {
      doorBtn.remove();
      doorSlot = document.createElement("div");
      doorSlot.className = "exp-door-slot";
      doorSlot.append(doorBtn);
    }

    // Wrap technical note in a quiet disclosure.
    let noteDetails = null;
    if (note) {
      note.remove();
      noteDetails = document.createElement("details");
      noteDetails.className = "exp-note";
      const summary = document.createElement("summary");
      summary.textContent = "Technical note";
      noteDetails.append(summary, note);
    }

    // Wrap explanation elements so they fold cleanly into the compact return control.
    const expReturn = document.createElement("button");
    expReturn.type = "button";
    expReturn.className = "exp-return";
    expReturn.hidden = true;
    expReturn.innerHTML = `${BACK_SVG}<span class="exp-return-text"></span>`;
    expReturn.addEventListener("click", () => {
      requestCloseApp();
    });

    const expBody = document.createElement("div");
    expBody.className = "exp-body";
    if (heading) expBody.append(heading);
    if (desc) expBody.append(desc);
    if (beats) expBody.append(beats);
    expBody.append(activeCode);
    if (row) expBody.append(row);
    if (doorSlot) expBody.append(doorSlot);
    if (noteDetails) expBody.append(noteDetails);

    // Gallery section
    const gallerySec = document.createElement("section");
    gallerySec.className = "app-gallery";
    gallerySec.setAttribute("aria-labelledby", "gallery-heading");
    gallerySec.innerHTML = `<h3 id="gallery-heading">Where would I use this?</h3><div class="gallery-list"></div>`;

    side.replaceChildren(expReturn, expBody, gallerySec);
    // Moving the title into its new place took the keyboard off it.
    if (titleHadFocus) heading.focus({ preventScroll: true });
    syncActiveStepCode();
    renderGalleryList(exampleId);
  }

  function syncActiveStepCode(stepIndex) {
    const side = $side();
    if (!side) return;
    const pre = side.querySelector("#cat-step-code");
    if (!pre) return;
    const codes = JSON.parse(pre.dataset.codes || "[]");
    const big = catalogue?.getBigStage?.();
    const idx = typeof stepIndex === "number" ? stepIndex : big?.P?.i ?? 0;
    const codeEl = pre.querySelector("code");
    if (codeEl && codes[idx] !== undefined) {
      codeEl.textContent = codes[idx];
    }
    const returnText = side.querySelector(".exp-return-text");
    const title = side.querySelector("#cat-example-heading")?.textContent || "";
    if (returnText && title) {
      const total = codes.length || 1;
      returnText.textContent = `${title} · Step ${idx + 1} of ${total}`;
    }
  }

  function requestOpenApp(exampleId, slug) {
    if (window.__shallowsRouter?.openApp) {
      window.__shallowsRouter.openApp(exampleId, slug);
    } else {
      syncView({ id: exampleId, appSlug: slug, inDoor: false });
    }
  }

  function requestCloseApp() {
    if (window.__shallowsRouter?.closeApp) {
      window.__shallowsRouter.closeApp();
    } else {
      syncView({ id: currentExampleId, appSlug: null, inDoor: false });
    }
  }

  function renderGalleryList(exampleId) {
    const side = $side();
    const listEl = side?.querySelector(".gallery-list");
    if (!listEl) return;

    const allApps = getAppsForExample(exampleId);
    const open = state.getOpen();
    const openSlug = open && open.exampleId === exampleId ? open.slug : null;

    // If an app in rows 3+ is opened (e.g. via deep link), expand the list automatically.
    if (openSlug) {
      const idx = allApps.findIndex((a) => a.slug === openSlug);
      if (idx >= 2 && !state.isExpanded(exampleId)) {
        state.setExpanded(exampleId, true);
      }
    }

    const visible = state.visibleApps(exampleId, allApps);
    const hidden = state.hiddenCount(exampleId, allApps);

    listEl.replaceChildren();

    for (const app of visible) {
      const isOpen = openSlug === app.slug;
      const item = document.createElement("div");
      item.className = "gallery-item" + (isOpen ? " is-open" : "");
      item.dataset.slug = app.slug;

      const rowBtn = document.createElement("button");
      rowBtn.type = "button";
      rowBtn.className = "gallery-row";
      rowBtn.dataset.appSlug = app.slug;
      rowBtn.setAttribute("aria-expanded", String(isOpen));

      const hasThumb = typeof app.thumb === "function";
      rowBtn.innerHTML =
        (hasThumb ? `<span class="gallery-thumb">${app.thumb()}</span>` : "") +
        `<span class="gallery-copy"><span class="gallery-title"></span><span class="gallery-line"></span></span>` +
        CHEVRON_SVG;

      rowBtn.querySelector(".gallery-title").textContent = app.title;
      rowBtn.querySelector(".gallery-line").textContent = app.line;

      rowBtn.addEventListener("click", () => {
        if (isOpen) {
          requestCloseApp();
        } else {
          requestOpenApp(exampleId, app.slug);
        }
      });

      item.append(rowBtn);

      if (isOpen) {
        const panel = buildOpenPanel(exampleId, app);
        item.append(panel);
      }

      listEl.append(item);
    }

    if (allApps.length > 2) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "gallery-more";
      moreBtn.textContent = hidden > 0 ? `${hidden} more` : "Show fewer";
      moreBtn.setAttribute("aria-expanded", String(hidden === 0));
      moreBtn.addEventListener("click", () => {
        const nowExpanded = state.toggleExpanded(exampleId);
        // If collapsing hides the currently open row, return cleanly to the explanation.
        if (!nowExpanded && openSlug) {
          const idx = allApps.findIndex((a) => a.slug === openSlug);
          if (idx >= 2) {
            requestCloseApp();
            return;
          }
        }
        renderGalleryList(exampleId);
        $side().querySelector(".gallery-more").focus({ preventScroll: true });
      });
      listEl.append(moreBtn);
    }
  }

  function buildOpenPanel(exampleId, app) {
    const panel = document.createElement("div");
    panel.className = "gallery-panel";

    const useLabel = app.use === "bend" ? "Bend it" : "Use it";
    const kindLabel = app.kind === "simulation" ? "Local simulation" : "Concept";

    const meta = document.createElement("p");
    meta.className = "panel-meta";
    meta.textContent = `${useLabel} · ${kindLabel}`;
    panel.append(meta);

    if (app.kind === "concept") {
      const copy = document.createElement("p");
      copy.className = "panel-report";
      copy.textContent = app.report([]);
      panel.append(copy);
      return panel;
    }

    const optBar = document.createElement("div");
    optBar.className = "panel-options";
    const ctrlBar = document.createElement("div");
    ctrlBar.className = "panel-controls";
    // One lasting element, so a screen reader announces each new sentence.
    const report = document.createElement("p");
    report.className = "panel-report";
    report.dataset.studyStatus = "";
    report.setAttribute("role", "status");
    const foot = document.createElement("div");
    foot.className = "panel-foot";
    const rule = document.createElement("code");
    if (typeof app.rule === "function") {
      const details = document.createElement("details");
      details.className = "panel-rule";
      const summary = document.createElement("summary");
      summary.textContent = "Rule";
      const pre = document.createElement("pre");
      pre.append(rule);
      details.append(summary, pre);
      foot.append(details);
    }
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "panel-reset";
    resetBtn.textContent = "Reset";
    resetBtn.addEventListener("click", () => {
      // Back to the first picture. Only the reader's wish for silence is kept.
      const { muted } = state.getUi(exampleId, app.slug, app.defaultUi || {});
      state.setUi(exampleId, app.slug, {
        ...app.defaultUi, ...(typeof muted === "boolean" ? { muted } : {}), lastDuplicateId: null,
      });
      store.reset(app.list, app.seed);
      update(null);
    });
    foot.append(resetBtn);
    // Options that change the experiment stand before the buttons. A lone Mute stands after
    // them, so that the first button always makes something happen.
    const onlySound = (app.options?.(app.defaultUi ?? {}) ?? []).every((opt) => Object.keys(opt.patch).every((key) => key === "muted"));
    panel.append(...(onlySound ? [ctrlBar, optBar] : [optBar, ctrlBar]), report, foot);

    const read = () => ({
      events: store.get(app.list, app.seed),
      ui: state.getUi(exampleId, app.slug, app.defaultUi || {}),
    });

    function choose(opt) {
      const ui = state.setUi(exampleId, app.slug, { ...opt.patch, lastDuplicateId: null });
      if (typeof ui.muted === "boolean") sound.setMuted(ui.muted);
      update(null);
    }

    function act(ctrl) {
      if (ctrl.disabled) return;
      const raw = typeof ctrl.event === "function" ? ctrl.event() : ctrl.event;
      if (!raw) return;
      const { added } = store.append(app.list, raw, app.seed);
      const duplicate = !added.length && !Array.isArray(raw) && raw.id ? raw.id : null;
      state.setUi(exampleId, app.slug, { lastDuplicateId: duplicate });
      update(added.length ? added : null);
    }

    // Buttons keep their place and identity, so the keyboard never loses the one it is on.
    function syncButtons(bar, items, className, press, dress) {
      bar.hidden = items.length === 0;
      while (bar.children.length > items.length) bar.lastChild.remove();
      items.forEach((item, i) => {
        let btn = bar.children[i];
        if (!btn) {
          btn = document.createElement("button");
          btn.type = "button";
          btn.addEventListener("click", () => press(btn.item));
          bar.append(btn);
        }
        btn.item = item;
        btn.className = className(item);
        if (btn.textContent !== item.label) btn.textContent = item.label;
        dress(btn, item);
      });
    }

    function update(newest) {
      const { events, ui } = read();
      if (mountedApp && mountedApp.exampleId === exampleId && mountedApp.slug === app.slug) {
        mountedApp.instance.show(events, newest, ui);
      }
      syncButtons(optBar, app.options?.(ui) ?? [], () => "panel-opt", choose, (btn, opt) => {
        btn.setAttribute("aria-pressed", String(Boolean(opt.active)));
      });
      syncButtons(ctrlBar, app.controls(events, ui), (c) => (c.primary ? "btn p" : "btn"), act, (btn, c) => {
        // Not the disabled attribute: that would throw the keyboard off the button.
        if (c.disabled) btn.setAttribute("aria-disabled", "true");
        else btn.removeAttribute("aria-disabled");
      });
      report.textContent = app.report(events, ui);
      if (typeof app.rule === "function") rule.textContent = app.rule(events, ui);
    }

    update(null);
    return panel;
  }

  function mountAppOnStage(exampleId, app) {
    const stage = $stage();
    if (!stage || app.kind !== "simulation" || typeof app.mount !== "function") return;

    const events = store.get(app.list, app.seed);
    const ui = state.getUi(exampleId, app.slug, app.defaultUi || {});
    if (typeof ui.muted === "boolean") sound.setMuted(ui.muted);

    if (mountedApp && mountedApp.exampleId === exampleId && mountedApp.slug === app.slug) {
      mountedApp.instance.show(events, null, ui);
      return;
    }

    destroyMounted();
    const instance = app.mount(stage, {
      reducedMotion: isReducedMotion(),
      sound,
      clock,
    });
    mountedApp = { exampleId, slug: app.slug, instance };
    instance.show(events, null, ui);
  }

  function captureSnapshot() {
    const big = catalogue?.getBigStage?.();
    const side = $side();
    return {
      step: big?.P?.i ?? 0,
      playing: Boolean(big?.P?.play),
      scrollTop: side?.scrollTop ?? 0,
    };
  }

  function restoreSnapshot(snap) {
    if (!snap) return;
    const side = $side();
    const big = catalogue?.getBigStage?.();

    // The drawing stood still meanwhile. Only a changed motion setting can have moved it.
    if (big && big.P && big.P.id === snap.exampleId) {
      if (big.P.i !== snap.step) catalogue.showStep(snap.exampleId, snap.step, snap.playing);
      else big.P.play = snap.playing && !isReducedMotion();
      syncActiveStepCode(big.P.i);
    }

    if (side) {
      side.scrollTop = snap.scrollTop;
      const rowBtn = side.querySelector(`.gallery-row[data-app-slug="${snap.slug}"]`);
      // "Show fewer" may just have hidden that row.
      (rowBtn ?? side.querySelector(".gallery-more"))?.focus({ preventScroll: true });
    }
  }

  function syncView({ id, appSlug, inDoor }) {
    const view = $view();
    const side = $side();
    if (!view || !side) return;

    if (!id || inDoor) {
      destroyMounted();
      view.classList.remove("playing-app", "app-open");
      state.clearForExampleChange(null);
      currentExampleId = id || null;
      return;
    }

    if (currentExampleId !== id) {
      destroyMounted();
      state.clearForExampleChange(id);
      currentExampleId = id;
    }

    const fresh = !side.querySelector(".exp-body");
    structureColumn(id);

    const app = appSlug ? findApp(id, appSlug) : null;
    const prevOpen = state.getOpen();
    // Back reports twice, as popstate and as hashchange. Drawing the list again would drop the focus.
    if (!fresh && (app?.slug ?? null) === (prevOpen?.slug ?? null)) return;

    if (app) {
      const snap = !prevOpen ? captureSnapshot() : null;
      state.open(id, app.slug, snap);

      const expBody = side.querySelector(".exp-body");
      const expReturn = side.querySelector(".exp-return");
      const backBtn = document.getElementById("cat-back");
      if (expBody) expBody.hidden = true;
      if (expReturn) expReturn.hidden = false;
      if (backBtn) backBtn.textContent = "Back to the example";
      syncActiveStepCode();

      const isSim = app.kind === "simulation";
      view.classList.toggle("playing-app", isSim);
      view.classList.add("app-open");

      if (isSim) {
        mountAppOnStage(id, app);
      } else {
        destroyMounted();
      }

      renderGalleryList(id);
      // Focus the opened row if focus is not already inside it
      const rowBtn = side.querySelector(`.gallery-row[data-app-slug="${app.slug}"]`);
      const item = rowBtn?.closest(".gallery-item");
      if (rowBtn && (!item || !item.contains(document.activeElement))) {
        rowBtn.focus({ preventScroll: true });
      }
    } else {
      const snap = prevOpen ? state.close() : null;
      destroyMounted();
      view.classList.remove("playing-app", "app-open");

      const expBody = side.querySelector(".exp-body");
      const expReturn = side.querySelector(".exp-return");
      const backBtn = document.getElementById("cat-back");
      if (expBody) expBody.hidden = false;
      if (expReturn) expReturn.hidden = true;
      if (backBtn) backBtn.textContent = "All examples";

      renderGalleryList(id);
      if (snap && snap.exampleId === id) {
        restoreSnapshot(snap);
      }
    }
  }

  // Someone may switch motion off while an application is open.
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {
    if (!mountedApp) return;
    const { exampleId, slug } = mountedApp;
    destroyMounted();
    mountAppOnStage(exampleId, findApp(exampleId, slug));
  });

  window.addEventListener("study-view", (e) => {
    const { id, door, inDoor } = e.detail || {};
    const app = id && door && !inDoor ? findApp(id, door) : null;
    syncView({ id, appSlug: app ? app.slug : null, inDoor: Boolean(inDoor) });
  });

  window.addEventListener("study-step", (e) => {
    syncActiveStepCode(e.detail?.step);
  });

  const api = {
    hasApp: (id, slug) => Boolean(findApp(id, slug)),
    getOpenApp: () => state.getOpen(),
    getApps: getAppsForExample,
    getStore: () => store,
    getState: () => state,
    syncView,
    syncActiveStepCode,
  };

  window.__studyGallery = api;
  return api;
}

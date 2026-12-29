const learning = () =>
  !location.hash || /^#(level-(0[1-9]|10)|advanced)$/.test(location.hash);
const initial = learning();
window.addEventListener("popstate", (e) => {
  if (initial !== learning()) {
    e.stopImmediatePropagation();
    location.reload();
  }
});
if (initial) await import("./learn.js");
else await import("./living.js");

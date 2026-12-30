// The build inlines this drawing into the dependency-free browser module.
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const names = ["alice", "bob"];
const none = { field: null, saved: null, instance: null };
const gone = (o) => ({ ...o, field: null, instance: null });
const stage = (key, alice, bob, label, sentence, ask = null, awake = null) =>
  ({key, alice, bob, label, sentence, ask, awake});

export function story(trace) {
  const [a1, a2, b1, a3, a4] = trace.moments.filter((m) => m.kind === "answer");
  const {seconds} = trace.moments.find((m) => m.kind === "idle");
  const stopped = (o) => o.field === null ? o : gone(o);
  return {
    firstAsk: stage("first-ask", none, none, "", "Someone asks alice to add one.", "alice"),
    first: stage("first", a1, none, "", `alice answers with ${a1.field} in memory and ${a1.saved} in her store.`, null, "alice"),
    secondAsk: stage("second-ask", a1, none, "", "The same person asks alice again.", "alice"),
    second: stage("second", a2, none, "", `Both of alice’s numbers go up to ${a2.saved}.`, null, "alice"),
    bobAsk: stage("bob-ask", a2, none, "", "Now the person asks bob to add one.", "bob"),
    twice: stage("twice", a2, b1, "", `Asked twice, alice has ${a2.saved} in her store; asked once, bob has ${b1.saved} in his own.`, null, "bob"),
    quiet: stage("quiet", a2, b1, "Quiet", "Nobody asks for anything, and the process keeps running."),
    empty: stage("empty", gone(a2), b1, "No crash", `After ${seconds} quiet seconds with no crash, alice’s temporary number is gone and her saved number is still ${a2.saved}.`),
    wakeAsk: stage("wake-ask", gone(a2), b1, "Still no crash", "The person asks alice again without restarting workerd.", "alice"),
    again: stage("again", a3, b1, "", `A new alice starts at ${a3.field} in memory and counts on to ${a3.saved} in the same store.`, null, "alice"),
    killed: stage("killed", stopped(a3), gone(b1), "Process killed", "This time workerd is killed, and the temporary number is gone just as it was after the quiet."),
    restartAsk: stage("restart-ask", gone(a3), gone(b1), "Restarted", "The person asks alice again after workerd restarts.", "alice"),
    final: stage("final", a4, gone(b1), "After the kill", `After the kill and restart, alice is back at ${a4.field} in memory and up to ${a4.saved} in the same store.`, null, "alice"),
  };
}

const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';
export const css = `
.db-figure{
  color-scheme:light dark;
  --paper:light-dark(#fff,#0d0d0d);--sub:light-dark(#f9f9f9,#161616);
  --ink:light-dark(#0d0d0d,#fff);--mid:light-dark(#5d5d5d,#afafaf);
  --ring:light-dark(#909090,#777);--soft:light-dark(#ededed,#282828);
  --blue:light-dark(#006fcc,#339cff);--onblue:light-dark(#fff,#0a1420);
  --red:light-dark(#b52420,#ff6764);
  color:var(--ink);background:var(--paper);font:16px/1.45 ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif;
  max-inline-size:490px;margin:0 auto;text-align:start;
}
.db-figure *,.db-figure *::before,.db-figure *::after{box-sizing:border-box}
:where(html[data-theme=light]) .db-figure{color-scheme:light}
:where(html[data-theme=dark]) .db-figure{color-scheme:dark}
.db-figure [hidden]{display:none!important}
.db-figure :focus-visible{outline:2px solid var(--blue);outline-offset:4px}
.db-figure p{margin:0}
.db-figure .db-stage{position:relative;padding:14px 0 0}
.db-figure .db-lanes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin-inline-start:25%}
.db-figure .db-lane{display:grid;justify-items:center;grid-template-rows:auto auto 10px auto;min-width:0}
.db-figure .db-circle{inline-size:88px;block-size:88px;border:1.75px solid var(--ink);border-radius:50%;
  display:grid;place-items:center;background:var(--paper);z-index:1;font:600 25px/1 ${mono}}
.db-figure .db-circle[data-awake=true]{background:var(--ink);color:var(--paper)}
.db-figure .db-circle[data-empty=true]{border-color:var(--ring)}
.db-figure .db-circle[data-empty=true] span{inline-size:14px;border-block-start:1px solid var(--ring)}
.db-figure .db-name{margin-top:7px;font:500 13px/1.25 ${mono}}
.db-figure .db-foot{inline-size:1px;background:var(--ring);margin-top:3px}
.db-figure .db-store{position:relative;display:grid;place-items:center;
  inline-size:82px;block-size:46px;color:var(--ink);background:var(--sub);
  border:1px solid var(--ring);border-radius:6px;padding:0;margin:0}
.db-figure button.db-store{cursor:pointer}
.db-figure .db-store::before{content:"";position:absolute;inset:6px 0 auto;border-top:1px solid var(--ring)}
.db-figure .db-store:hover:is(button){border-color:var(--blue)}
.db-figure .db-store:is(button)::after{content:"";position:absolute;left:calc(50% - 6px);top:3px;width:12px;border-top:1px solid var(--ink)}
.db-figure .db-store[aria-expanded=true]::before{inset:2px 0 auto;transform:rotate(-9deg);transform-origin:left center;border-color:var(--blue);border-width:2px}
.db-figure .db-store[aria-expanded=true]::after{top:-3px;transform:rotate(-9deg);border-color:var(--blue)}
.db-figure .db-saved{display:grid;place-items:center;inline-size:32px;block-size:23px;margin-top:6px;
  border-radius:4px;background:var(--blue);color:var(--onblue);font:600 15px/1 ${mono}}
.db-figure .db-saved:empty{border:1px dashed var(--ring);background:transparent}
.db-figure .db-person{position:absolute;top:51px;left:8%;inline-size:14px;block-size:14px;border-radius:50%;background:var(--ink)}
.db-figure .db-wire{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;color:var(--blue)}
.db-figure .db-wire path{fill:none;stroke:currentColor;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round}
.db-figure .db-wire path:first-child{stroke:var(--ring)}
.db-figure .db-label{min-block-size:25px;padding-top:6px;text-align:center;color:var(--mid);font:500 13px/1.35 ${mono}}
.db-figure .db-stage[data-scene=killed] .db-label{color:var(--red)}
.db-figure .db-stage[data-scene=killed] .db-circle{border-color:var(--red)}
.db-figure .db-caption{margin-top:13px;font-size:16px;line-height:1.4;text-wrap:pretty}
.db-figure .db-still{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));position:relative;gap:12px}
.db-figure .db-still::after{position:absolute;content:"→";font:16px/1 ${mono};color:var(--mid);left:50%;top:57px;transform:translateX(-50%)}
.db-figure .db-still .db-lanes{margin-inline:0;gap:4px}
.db-figure .db-still .db-stage{display:flex;flex-direction:column;padding:0}
.db-figure .db-still .db-circle{inline-size:clamp(43px,13vw,68px);block-size:clamp(43px,13vw,68px);font-size:20px}
.db-figure .db-still .db-store{inline-size:min(100%,61px);block-size:38px}
.db-figure .db-still .db-saved{inline-size:26px;block-size:20px}
.db-figure .db-still .db-label{order:-1;padding:0 0 6px}
.db-figure .db-control{display:flex;align-items:center;gap:13px;margin-top:12px}
.db-figure .db-play{min-width:88px;min-height:44px;border:0;border-radius:99px;background:var(--soft);color:var(--ink);
  font-family:inherit;font-weight:500;font-size:15px;line-height:1;cursor:pointer;padding:0 12px}
.db-figure .db-play:hover{box-shadow:inset 0 0 0 1px var(--ring)}
.db-figure .db-time{appearance:none;accent-color:var(--blue);background:transparent;width:100%;height:44px;min-width:0;margin:0;cursor:pointer}
.db-figure .db-time::-webkit-slider-runnable-track{height:2px;background:linear-gradient(to right,var(--blue) var(--progress,0%),var(--ring) var(--progress,0%))}
.db-figure .db-time::-webkit-slider-thumb{appearance:none;width:12px;height:12px;border-radius:50%;background:var(--blue);margin-top:-5px}
.db-figure .db-time::-moz-range-track{height:2px;background:var(--ring)}
.db-figure .db-time::-moz-range-progress{height:2px;background:var(--blue)}
.db-figure .db-time::-moz-range-thumb{width:12px;height:12px;border:0;border-radius:50%;background:var(--blue)}
.db-figure .db-source,.db-figure .db-details,.db-figure .db-lid p{font-size:13px;line-height:1.45;color:var(--mid)}
.db-figure .db-source{margin-top:8px}
.db-figure .db-details{margin-top:12px}
.db-figure .db-details summary{cursor:pointer;width:max-content;padding:6px 0;color:var(--ink)}
.db-figure .db-details p,.db-figure .db-details pre{margin:8px 0}
.db-figure code,.db-figure pre{font:13px/1.5 ${mono};overflow-wrap:anywhere;white-space:pre-wrap}
.db-figure .db-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.db-figure .db-lid{position:relative;margin:0 0 4px;padding-top:10px}
.db-figure .db-lid::before{content:"";position:absolute;inset:-26px auto 100% var(--join,50%);border-left:1px solid var(--blue);pointer-events:none}
.db-figure[data-lid-open] .db-view:not(:has(.db-still)) .db-label{text-align:start}
.db-figure .db-view:has(.db-still) + .db-lid{margin-top:8px}
.db-figure .db-view:has(.db-still) + .db-lid::before{top:-8px}
.db-figure .db-lid table{border-collapse:collapse;width:100%;table-layout:fixed;font:13px/1.5 ${mono}}
.db-figure .db-lid caption{text-align:start;color:var(--ink);font-weight:600}
.db-figure .db-lid th,.db-figure .db-lid td{padding:5px 3px;text-align:start;border-bottom:1px solid var(--ring);overflow-wrap:anywhere}
.db-figure .db-lid th:first-child{width:24%}
.db-figure .db-lid th:last-child{width:20%}
.db-figure .db-lid th{font-weight:500;color:var(--mid)}
.db-figure .db-lid td:nth-child(2){color:var(--blue)}
.db-figure .db-lid p{margin-top:7px}
@media(max-width:350px){
  .db-figure .db-circle{inline-size:76px;block-size:76px}
  .db-figure .db-person{top:45px}
}
`;

const blank = (v) => v ?? "";
function lane(name, o, awake, interactive = false) {
  const tag = interactive ? "button" : "div";
  return `<div class="db-lane" data-object="${name}">
    <div class="db-circle" aria-hidden="true" data-empty="${o.field === null}" data-awake="${awake}"><span>${blank(o.field)}</span></div>
    <span class="db-name" aria-hidden="true">${name}</span><span class="db-foot" aria-hidden="true"></span>
    <${tag} class="db-store"${interactive ? ` type="button" aria-expanded="false" aria-label="Open ${name}’s recorded store"` : ' aria-hidden="true"'}><span class="db-saved" aria-hidden="true">${blank(o.saved)}</span></${tag}>
  </div>`;
}

function frame(s, { interactive = false, still = false } = {}) {
  return `<div class="db-stage" data-scene="${s.key}"${interactive ? "" : ' aria-hidden="true"'}>
    ${still ? "" : '<span aria-hidden="true" class="db-person"></span><svg class="db-wire" aria-hidden="true"></svg>'}
    <div class="db-lanes">${names.map((n) => lane(n, s[n], s.awake === n, interactive)).join("")}</div>
    <div class="db-label" aria-hidden="true">${esc(s.label)}</div>
  </div>`;
}

export function comparison(s, interactive = false) {
  return `<div class="db-still"${interactive ? "" : ' aria-hidden="true"'}>${frame({...s.twice, label:"Before", awake:"alice"}, {still:true})}${frame({...s.again, label:"After quiet", awake:"alice"}, {still:true, interactive})}</div>`;
}

export function stillCard(s) {
  const counts = names.map((n) => `${n}: ${s[n].field ?? "no number shown"} in memory, ${s[n].saved} saved.`).join(" ");
  return `${frame(s)}<p class="db-caption">${esc(s.sentence)}</p><p class="db-sr">${esc(counts)}</p>`;
}

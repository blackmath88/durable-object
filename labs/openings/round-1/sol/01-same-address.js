// Bundled inline: this module can travel on its own.
const NS = "http://www.w3.org/2000/svg";
const W = 328, H = 330;
const ink = "var(--ink, light-dark(#171717,#f3f3f3))";
const inverse = "var(--inv, light-dark(#ffffff,#111111))";
const mid = "var(--mid, light-dark(#575757,#b3b3b3))";
const ring = "var(--ring, light-dark(#858585,#777777))";
const soft = "var(--soft, light-dark(#e9e9e9,#2a2a2a))";
const blue = "var(--blue, light-dark(#115ea9,#83baff))";
const onBlue = "var(--on-blue, light-dark(#fff,#10151e))";
const clamp = (x) => Math.min(1, Math.max(0, x));
const lerp = (a,b,p) => a+(b-a)*p;
const ease = (p) => p*p*(3-2*p);
const circle = (x,y,r,fill,extra="") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x,y,w,h,r,fill,extra="") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const line = (d, color=ring, width=1, extra="") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const text = (x,y,value,color=ink,size=13,sans=false) =>
  `<text x="${x}" y="${y}" dy=".35em" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="550" font-family="${sans?"system-ui, sans-serif":"ui-monospace, SFMono-Regular, Menlo, monospace"}">${value}</text>`;
const group = (s, extra="") => `<g ${extra}>${s}</g>`;
const fade = (s, o) => o > 0 ? group(s,`opacity="${o}"`) : "";
const person = (x,y) => circle(x,y,4.5,ink,'data-person=""');
const plate = (x,y,name,w=68) =>
  rect(x-w/2,y-11,w,22,3,soft)+text(x,y,name,ink,13);
const store = (x,y,value,w=32) =>
  rect(x-w/2,y-11,w,22,3,blue)+text(x,y,value,onBlue,14);
const reply = (x,y,value) =>
  rect(x-10,y-9,20,18,3,inverse,`stroke="${blue}"`)+text(x,y,value,blue,12);
const emptySlot = (x,y,w=32) =>
  rect(x-w/2,y-11,w,22,3,"none",`stroke="${inverse}" opacity=".55"`);
const shell = (x,y,r,awake=1) =>
  circle(x,y,r,inverse,`stroke="${ring}" stroke-width="1.25"`)+fade(circle(x,y,r,ink),awake);
const down = (x,y,color) => line(`M${x} ${y}v9m-3 -3 3 3 3 -3`,color,1.2);
const arrow = (x,y,angle,color=ring) =>
  group(line("M-4 -3L0 0l-4 3",color,1.2),`transform="translate(${x} ${y}) rotate(${angle})"`);
const packet = (x1,y1,x2,y2,p,value) => {
  const x = lerp(x1,x2,ease(p)), y = lerp(y1,y2,ease(p));
  return value == null ? circle(x,y,4,blue) : reply(x,y,value);
};
function along(points,p,value) {
  const lengths = points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d = lengths.reduce((sum,n)=>sum+n,0)*ease(p);
  for (let i=0;i<lengths.length;i++) {
    if (d<=lengths[i] || i===lengths.length-1) {
      const [x,y]=points[i], [u,v]=points[i+1], q=clamp(d/lengths[i]);
      return value==null?circle(lerp(x,u,q),lerp(y,v,q),4,blue)
        :reply(lerp(x,u,q),lerp(y,v,q),value);
    }
    d-=lengths[i];
  }
}

// Each beat supplies both its status and the fields consumed by the drawing.
// The wall clock only advances while playing; there are no delayed callbacks.
export function mount(host, {
  reducedMotion = host.ownerDocument.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches,
  onStatus = () => {},
} = {}) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const svg = doc.createElementNS(NS,"svg");
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  svg.setAttribute("role","img");
  svg.style.cssText = "display:block;width:100%;height:100%;overflow:hidden";
  const picture = doc.createElementNS(NS,"g");
  svg.append(picture);
  host.append(svg);

  const duration = beats.at(-1).at;
  let mode = "ready", elapsed = 0, index = -1, frame = null, last = 0, lastPicture = "";
  const stop = () => {
    if (frame !== null) win.cancelAnimationFrame(frame);
    frame = null;
  };
  function draw() {
    let i = beats.length-1;
    while (beats[i].at > elapsed) --i;
    const beat = beats[i], next = beats[i+1];
    const p = next ? clamp((elapsed-beat.at)/(next.at-beat.at)) : 1;
    const marks = scene(beat,p);
    if (marks !== lastPicture) {
      picture.innerHTML = marks;
      lastPicture = marks;
    }
    if (i !== index) {
      index = i;
      svg.setAttribute("aria-label",beat.say);
      onStatus(beat.say);
    }
  }
  function schedule() {
    if (mode === "playing" && frame === null) frame = win.requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = null;
    if (mode !== "playing") return;
    elapsed = Math.min(duration,elapsed+Math.max(0,now-last));
    last = now;
    if (elapsed === duration) mode = "finished";
    draw();
    schedule();
  }
  function showFinal() {
    if (mode === "destroyed") return;
    stop();
    elapsed = duration;
    mode = "finished";
    draw();
  }
  function play() {
    if (mode === "destroyed") return;
    if (reducedMotion) return showFinal();
    stop();
    mode = "playing";
    elapsed = 0;
    last = win.performance.now();
    index = -1;
    draw();
    schedule();
  }
  function pause() {
    if (mode !== "playing") return;
    stop();
    mode = "paused";
  }
  function resume() {
    if (mode !== "paused") return;
    last = win.performance.now();
    mode = "playing";
    schedule();
  }
  function destroy() {
    stop();
    mode = "destroyed";
    svg.remove();
  }
  function getState() {
    return { mode, elapsed, duration, beat: index, status: beats[index]?.say, reducedMotion };
  }
  // Viewport CSS pixels, matching getBoundingClientRect() and the fleck bridge.
  function firstPoint() {
    const m = svg.getScreenCTM();
    if (!m || mode === "destroyed") return null;
    const [x,y] = first;
    return { x: m.a*x+m.c*y+m.e, y: m.b*x+m.d*y+m.f, r: 4.5*Math.hypot(m.a,m.b) };
  }
  if (reducedMotion) showFinal();
  else draw();
  return { play, pause, resume, showFinal, destroy, getState, firstPoint };
}
const first = [39,114];
const second = [39,207], name = "counter/7";
const a = [174,127], b = [174,193], cx = 224, cy = 160;
const pathA = [[53,114],[124,114],a], pathB = [[53,207],[124,207],b];
const beats = [
  { at:0, say:"One person is here." },
  { at:550, object:1, say:"The first person asks counter/7 to add one.", move:"inA", n:0 },
  { at:1450, object:1, say:"Counter/7 adds one and saves 1 inside itself.", n:1, move:"save" },
  { at:2150, object:1, say:"Counter/7 replies with 1.", n:1, move:"outA" },
  { at:2860, object:1, say:"A second person arrives.", n:1, replied:1, other:1 },
  { at:3400, object:1, say:"The second person asks for the very same counter/7.", n:1, replied:1, other:1, move:"inB" },
  { at:4230, object:1, say:"The same counter adds one to its stored 1 and saves 2.", n:2, replied:1, other:1, move:"save" },
  { at:4970, object:1, say:"Counter/7 replies to the second person with 2.", n:2, replied:1, other:1, move:"outB" },
  { at:5700, object:1, say:"Two people received 1 and then 2 from one named object whose private storage now holds 2.", n:2, replied:2, other:1 },
];

function scene(e,p) {
  let s = person(...first);
  if (!e.object) return s;
  s += line("M53 114 H124 L174 127");
  if (e.other) s += person(...second)+line("M53 207 H124 L174 193");
  s += shell(cx,cy,59)+plate(cx,235,name,94);
  s += text(cx,cy-19,"+1",inverse,23)+down(cx,cy-4,inverse);
  const writing = e.move==="save" && p<.44;
  const stored = e.n-(writing?1:0);
  s += stored ? store(cx,cy+21,stored) : emptySlot(cx,cy+21);
  if (writing) s += circle(cx,lerp(cy+6,cy+17,ease(p/.44)),2.5,inverse);
  if (e.replied) s += arrow(91,114,180,blue)+reply(71,114,1);
  if (e.replied===2) s += arrow(91,207,180,blue)+reply(71,207,2);
  if (e.move==="inA") s += along(pathA,p);
  if (e.move==="inB") s += along(pathB,p);
  if (e.move==="outA") s += along([a,[124,114],[71,114]],p,1);
  if (e.move==="outB") s += along([b,[124,207],[71,207]],p,2);
  return s;
}

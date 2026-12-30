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
const first = [164,57], x = 164, y = 196;
const beats = [
  { at:0, say:"One person is here." },
  { at:550, object:1, awake:1, move:"in", n:0, say:"The person asks tally/9 to add one." },
  { at:1330, object:1, awake:1, move:"save", n:1, say:"Tally/9 adds one and stores 1 inside its boundary." },
  { at:2040, object:1, awake:1, n:1, move:"sleep", say:"Tally/9 goes to sleep but the saved 1 stays put." },
  { at:2670, object:1, awake:0, n:1, say:"The named object is asleep and still holds 1." },
  { at:3300, object:1, awake:0, n:1, move:"in", say:"The person sends another request to the same tally/9." },
  { at:4050, object:1, awake:1, n:1, move:"wake", say:"Tally/9 wakes and uses its stored 1." },
  { at:4740, object:1, awake:1, n:2, move:"save", say:"Tally/9 adds one and saves 2 in the same private slot." },
  { at:5310, object:1, awake:1, n:2, move:"out", say:"Tally/9 replies with the new count, 2." },
  { at:5910, object:1, awake:1, n:2, received:1, move:"sleep", say:"The reply has arrived and tally/9 goes back to sleep." },
  { at:6510, object:1, awake:0, n:2, received:1, say:"The reply shows that tally/9 added one to its stored 1, and its private 2 remains while it sleeps." },
];
const receipt = (at) =>
  rect(x-42,at-11,84,22,3,inverse,`stroke="${blue}"`)+text(x,at,"1 + 1 = 2",blue,12);

function scene(e,p) {
  let s = person(...first);
  if (!e.object) return s;
  const awake = e.move==="sleep" ? 1-ease(p) : e.move==="wake" ? ease(p) : e.awake;
  s += line("M164 70 V132")+shell(x,y,62,awake)+plate(x,275,"tally/9",82);
  const op = e.n===2 || e.move==="wake" ? "1 + 1" : "+1";
  const working = text(x,y-19,op,inverse,23)+down(x,y-3,inverse);
  s += fade(working,awake);
  const stored = e.n-(e.move==="save" && p<.36?1:0);
  s += stored ? store(x,y+21,stored,38) : emptySlot(x,y+21,38);
  if (e.move==="in") s += packet(x,73,x,132,p);
  if (e.move==="out") s += receipt(lerp(122,89,ease(p)));
  if (e.received) s += receipt(89)+arrow(x,107,-90,blue);
  return s;
}

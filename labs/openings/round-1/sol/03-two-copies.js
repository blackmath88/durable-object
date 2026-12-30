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
const first = [39,157], x=221, y=157, name="desk/4";
const beats = [
  { at:0, say:"One person is here." },
  { at:550, desk:1, move:"in", say:"The person sends a blank ticket to the named desk/4." },
  { at:1570, desk:1, move:"stamp", say:"Desk/4 gives the ticket a number: 07." },
  { at:2600, desk:1, move:"file", say:"Desk/4 files a copy of ticket 07 inside itself." },
  { at:3650, desk:1, filed:1, say:"The private copy stays inside desk/4." },
  { at:4090, desk:1, filed:1, move:"out", say:"Desk/4 sends the numbered ticket back to the person." },
  { at:5360, desk:1, filed:1, received:1, say:"Desk/4 numbered the ticket, sent back 07 and kept its own private copy." },
];

function ticket(tx,ty,value,mode="wire") {
  const fill = mode==="saved" ? blue : mode==="inner" ? ink : inverse;
  const border = mode==="inner" ? inverse : blue;
  const fg = mode==="saved" ? onBlue : border;
  const path = "M-14 -10H14Q16 -10 16 -8V-3Q10 0 16 3V8Q16 10 14 10H-14Q-16 10 -16 8V3Q-10 0 -16 -3V-8Q-16 -10 -14 -10Z";
  return group(`<path d="${path}" fill="${fill}" stroke="${border}" stroke-width="1.25"/>` + (
    value ? text(0,0,value,fg,13) : line("M-5 0H5",border,1)
  ),`transform="translate(${tx} ${ty})"`);
}

function scene(e,p) {
  const start = person(...first);
  if (!e.desk) return start;
  let s = start+line("M51 153L68 129H168");
  if (e.filed) s += line("M51 162L68 185H165");
  s += shell(x,y,63)+plate(x,237,name,74);
  const pressing = e.move==="stamp" ? Math.sin(Math.PI*clamp(p*1.35))*11 : 0;
  // The head moves once, stops, and leaves its number on the ticket.
  s += group(`<path d="M-9 5V1H-4V-3A4 4 0 0 1 4-3V1H9V5Z" fill="${inverse}"/>`,
    `transform="translate(${x} ${114+pressing})"`);
  if (e.move==="in") {
    const q=ease(p);
    s += q<.76 ? ticket(lerp(69,168,q/.76),129,null)
      : ticket(lerp(168,x,(q-.76)/.24),lerp(129,140,(q-.76)/.24),null,"inner");
  }
  if (e.move==="stamp") s += ticket(x,140,p>.44?"07":null,"inner");
  if (e.move==="file") {
    s += ticket(x,140,"07","inner")+down(x,155,inverse);
    s += ticket(x,lerp(141,185,ease(p)),"07","saved");
  }
  if (e.filed) {
    s += ticket(x,185,"07","saved");
    if (!e.received && e.move!=="out") s += ticket(x,140,"07","inner");
  }
  if (e.move==="out") {
    const q=ease(p);
    if (q<.36) s += ticket(lerp(x,165,q/.36),lerp(140,185,q/.36),"07","inner");
    else s += ticket(lerp(165,85,(q-.36)/.64),185,"07");
  }
  if (e.received) {
    s += arrow(128,129,0,blue)+ticket(85,129,null);
    s += arrow(128,185,180,blue)+ticket(85,185,"07");
    s += line("M209 140H233",inverse,1.3);
    s += down(x,153,inverse);
  }
  return s;
}

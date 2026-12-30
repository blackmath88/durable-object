function mount(root, recordings) {
  const q = key => root.querySelector('[data-ui="'+key+'"]');
  const byMode=Object.fromEntries(MODES.map(mode=>{
    const trace=recordings[mode];
    return [mode,{trace,frames:project(trace),timing:schedule(trace),points:points(trace)}];
  }));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let mode='crash', clock=0, at=-1, playing=false, previous=0, raf=0, inspect=false, live=false, lastSpeech='';
  const data=()=>byMode[mode];
  const ui={}; 
  for (const key of ['modes','interactive','picture','status','when','clock','seek','gap','timing','play','prev','next','details','inspector','stage','reading','still-controls','listen','live-step','back','transcript','transcript-list']) ui[key]=q(key);
  const stillModes=[...ui.reading.querySelectorAll('[data-mode]')];
  const modeButtons=[...ui.modes.querySelectorAll('button')];

  function announce(s) {
    if (s!==lastSpeech) { ui.listen.textContent=s; lastSpeech=s; }
  }
  function show(next) {
    live=next;
    ui.interactive.hidden=!live;
    ui.reading.hidden=live;
    ui['live-step'].hidden=live;
    ui.back.hidden=!live;
    ui['live-step'].textContent=reduce.matches?'Explore one moment at a time':'Open replay';
  }
  function changePlay(next) {
    playing=next;
    cancelAnimationFrame(raf);
    ui.play.textContent=playing?'Pause':at===data().frames.length-1?'Replay':'Play';
    if (playing) {
      previous=performance.now();
      raf=requestAnimationFrame(tick);
    }
  }
  function position(t, talk=false) {
    const {trace,frames,timing,points:p}=data(), {moments}=trace;
    clock=Math.max(0,Math.min(timing.end,t));
    const i=indexAt(timing.at,clock), f=frames[i];
    ui.seek.value=clock;
    const real=f.current.tMs;
    const clockText='+'+sec(real);
    if (ui.clock.textContent!==clockText) ui.clock.textContent=clockText;
    if (at!==i) {
      at=i;
      ui.picture.dataset.moment=i;
      ui.picture.innerHTML=picture(f,trace,false,inspect);
      ui.status.textContent=caption(f,trace);
      const elapsed=real-moments[p.signal].tMs;
      const wait=trace.experiment==='crash' ? (Math.floor(elapsed/100)/10).toFixed(1)+' s' : sec(elapsed);
      ui.when.textContent=f.silence ? wait+' elapsed · '+sec(trace.signalToFirstAnswerMs)+' recorded' :
        i>=p.read ? 'First read arrived after '+sec(trace.signalToFirstAnswerMs) : 'Recorded counter · alice';
      ui.seek.setAttribute('aria-valuetext','Moment '+(i+1)+' of '+moments.length+', '+moments[i].tMs+' milliseconds. '+describe(moments[i]));
      ui.prev.disabled=i===0;
      ui.next.disabled=i===moments.length-1;
      if(!playing) ui.play.textContent=i===moments.length-1?'Replay':'Play';
      if (inspect) ui.inspector.innerHTML=ledger(f,trace);
      if (playing && [p.one,p.two,p.three,p.signal,p.fail,p.read,p.four,p.five,p.exit].includes(i))
        announce(ui.status.textContent+' '+(f.silence ? sec(trace.signalToFirstAnswerMs)+' from signal to the first successful read.' : ui.when.textContent));
    }
    if (talk) announce('Moment '+(i+1)+'. '+describe(moments[i])+' '+ui.status.textContent);
  }
  function tick(now) {
    if(!playing) return;
    position(clock+Math.max(0,now-previous));
    previous=now;
    if(clock>=data().timing.end) changePlay(false);
    else raf=requestAnimationFrame(tick);
  }
  function step(delta) {
    changePlay(false);
    const a=data().timing.at, next=Math.max(0,Math.min(a.length-1,at+delta));
    position(a[next],true);
  }
  function buildTranscript() {
    const {trace}=data();
    ui['transcript-list'].innerHTML=trace.moments.map(m=>'<li>'+m.tMs+' ms. '+esc(describe(m))+' Events '+m.events.join(', ')+'.</li>').join('');
  }
  function select(which) {
    mode=which;
    changePlay(false);
    const {trace,timing,points:p}=data();
    clock=0;
    ui.play.textContent='Play';
    at=-1;
    ui.seek.max=timing.end;
    ui.gap.style.left=100*timing.at[p.signal]/timing.end+'%';
    ui.gap.style.width=100*(timing.at[p.read]-timing.at[p.signal])/timing.end+'%';
    const shown=((timing.at[p.read]-timing.at[p.signal])/1000).toFixed(2);
    ui.timing.textContent='Red span: signal to first count. '+sec(trace.signalToFirstAnswerMs)+' recorded · '+shown+' s on screen. Playback retimed.';
    modeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.value===which)));
    stillModes.forEach(s=>s.hidden=s.dataset.mode!==which);
    ui.transcript.querySelector('summary').textContent='Read the recording · '+NAME[which];
    if (ui.transcript.open) buildTranscript();
    position(0);
  }
  modeButtons.forEach(b=>b.addEventListener('click',()=>{select(b.value);announce(NAME[b.value]+'. '+summary(data().trace));}));
  ui.play.addEventListener('click',()=>{
    if(reduce.matches) return;
    if(playing) { changePlay(false); announce('Paused. '+ui.status.textContent); return; }
    if (at===data().frames.length-1) position(0);
    changePlay(true);
  });
  ui.prev.addEventListener('click',()=>step(-1));
  ui.next.addEventListener('click',()=>step(1));
  ui.seek.addEventListener('input',()=>{
    changePlay(false);
    position(Number(ui.seek.value),true);
  });
  ui.seek.addEventListener('keydown',e=>{
    const bounds={Home:0,End:data().timing.at.at(-1)};
    const dirs={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-10,PageUp:10};
    if(Object.hasOwn(bounds,e.key)){e.preventDefault();changePlay(false);position(bounds[e.key],true);}
    else if(Object.hasOwn(dirs,e.key)){e.preventDefault();step(dirs[e.key]);}
  });
  ui.details.addEventListener('click',()=>{
    inspect=!inspect;
    ui.details.setAttribute('aria-expanded',String(inspect));
    ui.inspector.hidden=!inspect;
    ui.interactive.classList.toggle('inspect',inspect);
    at=-1;
    position(clock);
  });
  ui['live-step'].addEventListener('click',()=>{
    show(true);
    (reduce.matches?ui.next:ui.play).focus();
  });
  ui.back.addEventListener('click',()=>{
    changePlay(false);show(false);ui['live-step'].focus();
  });
  ui.transcript.addEventListener('toggle',()=>{if(ui.transcript.open) buildTranscript();});
  reduce.addEventListener('change',()=>{
    const hadFocus=ui.interactive.contains(document.activeElement);
    changePlay(false);show(!reduce.matches);
    if (hadFocus && reduce.matches) ui['live-step'].focus();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing) changePlay(false);});
  select(mode);
  ui.modes.hidden=false;
  ui['still-controls'].hidden=false;
  ui.transcript.hidden=false;
  show(!reduce.matches);
}

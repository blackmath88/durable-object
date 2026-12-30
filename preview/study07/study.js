import ideas from './ideas.js';
const $=s=>document.querySelector(s);
const pilots={counter:'The nightclub',hib:'Sleeping City',ws:'Night Bus',session:'The workshop'};
const modes=['Drawing','Use it','Bend it'];
const labels=['','use','bend'];
const ink='currentColor',blue='var(--blue)',paper='var(--inv)',grey='var(--ring)';
const circle=(x,y,r,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ring=(x,y,r,c=grey,w=1.5)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const line=(x,y,a,b,c=grey,w=1.5)=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="${w}"/>`;
const txt=(x,y,t,size=19,c=ink)=>`<text x="${x}" y="${y}" style="fill:${c};font-size:${size}px">${t}</text>`;
const group=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const phone=(x,y,on=true)=>`<rect x="${x-29}" y="${y-47}" width="58" height="94" rx="11" fill="var(--sub)" stroke="${on?ink:grey}" stroke-width="2.5"/>`+line(x-10,y+38,x+10,y+38,on?ink:grey,3);
const fly=(x,y,a,b)=>`<g class="moving" style="--dx:${x-a}px;--dy:${y-b}px">${circle(a,b,9,blue)}</g>`;
let audio;
function sound(n){
 if(!globalThis.AudioContext)return;
 audio??=new AudioContext();audio.resume();
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.frequency.value=220*2**([0,3,7,10,12,7,3,5][n%8]/12);
 gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.01);
 gain.gain.exponentialRampToValueAtTime(.001,t+.38);
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.4);
}
export const fresh=()=>({n:15,open:true,awake:false,note:0,filter:0,job:0,take:0,laptop:true});
export function play(id,b,s,action){
 let art='',title,desc,code,buttons,report;
 if(id==='counter'){
  const hit=action===0||action===1;
  if(hit && (b || s.n<16))s.n++;
  if(action===2)s.n=Math.max(0,s.n-1);
  
  const k=s.n%16;
  if(b && hit)sound(k);
  title=b?'A turntable with no motor':'One place left';
  desc=b?'Each tap moves the needle one step. Take turns playing the same record.':'Two doors share a room for 16 people. Try admitting someone at each door.';
  buttons=b?['Tap A','Tap B']:['Door A','Door B','Let one out'];
  const step=k;
  if(b){
   art=circle(320,218,173)+group(12,i=>ring(320,218,66+i*8,'var(--mid)',.65))+
    group(16,i=>{let a=i*Math.PI/8;return circle(320+154*Math.sin(a),218-154*Math.cos(a),i===step?10:4,i===step?blue:paper)})+
    circle(320,218,54,paper)+txt(320,230,step,36)+line(532,85,320+140*Math.sin(step*Math.PI/8),218-140*Math.cos(step*Math.PI/8),blue,5)+circle(532,85,12)+txt(320,433,'count '+s.n+'   /   step '+step);
   code='step = count % 16';
   report=hit?'Tap '+(action?'B':'A')+' played step '+step+'.':'Count '+s.n+' puts the needle on step '+step+'.';
  }else{
   art=line(96,223,544,223)+circle(320,223,109)+txt(320,236,s.n,52,paper)+txt(320,268,'inside',18,paper)+
    group(16,i=>circle(140+i*24,66,7,i<s.n?blue:grey))+
    group(2,i=>{let x=91+i*458;return phone(x,223)+txt(x,231,i?'B':'A',23)+txt(x,307,'Door '+(i?'B':'A'))})+
    txt(320,410,s.n>=16?'Full':(16-s.n)+' free');
   if(hit)art+=fly(action?549:91,223,s.before>=16?(action?499:141):(action?429:211),223);
   report=hit?(s.before>=16?'Full. The count stays at '+s.n+'.':'Door '+(action?'B':'A')+' admits one. '+s.n+' inside.'):s.n>16?'The record ran past capacity. Let people out or reset.':s.n+' inside. '+(16-s.n)+(s.n===15?' place free.':' places free.');
   code='if (count < 16) count += 1';
  }
 }else if(id==='hib'){
  if(action===0)s.awake=!s.awake;
  if(action===1){s.open=!s.open;s.awake=true}
  title=b?'The audience is the save file':'Sleeping City';
  desc=b?'One word lives on each connection. Wake the room, then close the middle phone.':'The room can leave memory while its phones stay connected. Ring the bell to wake it.';
  buttons=[s.awake?'Let it sleep':'Ring the bell',s.open?'Close phone 2':'Join phone 2'];
  const words=['Give','me','a body'];
  art=group(3,i=>i===1&&!s.open?'':line(140+i*180,325,320,124))+
   (s.awake?circle(320,124,86):ring(320,124,86,grey,2))+
   txt(320,131,s.awake?(b?(s.open?'Give me a body':'Give … a body'):'Awake'):'Asleep',19,s.awake?paper:ink)+
   group(3,i=>{let x=140+i*180,on=i!==1||s.open;return phone(x,335,on)+
    (on?(b?txt(x,340,words[i],15):circle(x,335,8,blue)):'')+txt(x,416,on?'Connected':'Closed',17,on?ink:grey)});
  if(action===0&&s.awake)art+=fly(140,288,268,191);
  report=(s.open?3:2)+' connected. '+(!s.awake?'The object is out of memory.':b?(s.open?'The sentence is complete.':'The word “me” left with phone 2.'):'The room recovered its saved address.');
  code=b?'socket.deserializeAttachment()?.word':'this.ctx.getWebSockets().length';
 }else if(id==='ws'){
  if(action===0){s.note++;sound(s.note+s.filter*2)}
  if(action===1)s.filter=1-s.filter;
  title=b?'Human patch cable':'Night Bus soundcheck';
  desc=b?'Hand the pitch dial to another player. Play a note and watch who receives it.':'The left phone sends a note. The right phone makes the sound. Try changing the pitch.';
  buttons=['Play note',b?'Pass the dial':'Change pitch'];
  art=line(106,224,534,224)+phone(90,224)+phone(550,224)+circle(320,224,80)+txt(320,231,'Room',22,paper)+
   txt(90,312,'Keys')+txt(550,312,'Synth')+group(7,i=>line(523+i*9,224-8-(s.note+i*3)%7*3,523+i*9,232+(s.note+i*3)%7*3,blue,4))+
   group(4,i=>line(72+i*12,202,72+i*12,244,i===s.note%4?blue:ink,6))+
   (b?txt(s.filter?550:90,126,'Pitch dial',18,blue):'')+(action===0?fly(120,224,508,224):'');
  report='Note '+s.note+' · '+(b?'Dial at the '+(s.filter?'synth':'keys'):(s.filter?'High':'Low')+' setting')+'.';
  code='peer.send(JSON.stringify({ note, pitch }))';
 }else{
  const seq=b?['Frame','Shoot','Develop','Ready']:['Queued','Building','Testing','Done'];
  const key=b?'take':'job';
  if(action===0&&!(b&&s.take===2&&!s.laptop))s[key]=Math.min(3,s[key]+1);
  if(action===1)s.laptop=!s.laptop;
  let n=s[key];
  title=b?'Relay camera':'The workshop';
  desc=b?'A phone frames the shot, a Cardputer fires the shutter, a laptop develops it. The take survives each handoff.':'Close the laptop. Advance the job on bruh. Reopen the laptop and check the receipt.';
  buttons=[n===3?'Replay receipt':b?['Frame shot','Release shutter','Develop print'][n]:'Advance job',s.laptop?'Close laptop':'Open laptop'];
  art=line(90,215,320,215)+(s.laptop?line(320,215,550,215):'')+phone(90,215)+txt(90,221,n+'/3')+txt(90,302,'Phone')+
   circle(320,215,91)+txt(320,222,seq[n],24,paper)+txt(320,354,b?'Take 01':'Job 01')+
   (s.laptop?'<rect x="493" y="177" width="114" height="74" rx="6" fill="var(--sub)" stroke="currentColor" stroke-width="3"/>'+txt(550,222,n+'/3'):'')+
   line(480,255,620,255,ink,6)+txt(550,302,s.laptop?'Laptop':'Closed')+
   group(3,i=>circle(293+i*27,260,6,i<n?blue:grey))+(action===0?fly(320,215,130,215):'');
  report=b&&n===2&&!s.laptop?"Open the laptop to develop the print.":(n===3?'One result recorded. ':'Step '+n+' of 3. ')+(s.laptop?'Both displays agree.':'Phone still connected.');
  code=b?'session.save({ take, step })':'if (!seen.has(receipt.id)) record(receipt)';
 }
 return {title,desc,art,buttons,report,code};
}
export function install(catalogue){
 const side=$('#cat-side'),view=$('#cat-view'),stage=$('#cat-stage');
 const launch=document.createElement('div');
 launch.className='tryline';
 launch.innerHTML='Try a simulation'+Object.entries(pilots).map(([id,name])=>`<button data-pilot="${id}">${name}</button>`).join('');
 $('#cat-grid').before(launch);
 launch.onclick=e=>{const id=e.target.dataset.pilot;if(id){window.__shallowsRouter.open(id);choose(id,1);side.querySelector('[aria-pressed=true]').focus()}};
 const states={};
 function choose(id,n){
  history.replaceState(history.state,'','#'+id+(n?'/'+labels[n]:''));
  window.__shallowsRouter.syncFromHash();
 }
 window.addEventListener('study-view',({detail:{id,door,inDoor}})=>{
  let n=Math.max(0,labels.indexOf(door));
  const pilot=!!pilots[id],b=n===2;
  stage.querySelector('svg')?.remove();
  side.querySelector('.story')?.remove();
  view.classList.toggle('playing-app',!!n&&pilot);
  view.classList.toggle('app-reading',!!n);
  if(inDoor)return;
  let nav=side.querySelector('.modes');
  if(!nav){
   nav=document.createElement('div');nav.className='modes';
   nav.innerHTML=modes.map((m,i)=>`<button data-mode="${i}">${m}</button>`).join('');
   nav.onclick=e=>{if(e.target.dataset.mode!==undefined)choose(id,+e.target.dataset.mode)};
   side.prepend(nav);
  }
  Array.from(nav.children).forEach((el,i)=>el.setAttribute('aria-pressed',i===n));
  side.scrollTop=0;
  if(!n){view.setAttribute('aria-labelledby','cat-example-heading');return}
  const story=document.createElement('div');
  story.className='story';side.append(story);
  const name=$('#cat-example-heading').textContent;
  story.innerHTML='<div class="eyebrow"></div><h2 id="idea-title" tabindex="-1"></h2><p class="desc"></p>';
  story.firstChild.textContent=(pilot?'Simulation':'Sketch')+'  /  '+name;
  view.setAttribute('aria-labelledby','idea-title');
  if(!pilot){
   const [title,copy]=ideas[id][n-1];
   $('#idea-title').textContent=title.replace(/\.$/,'');
   $('.desc').textContent=copy;
   const link=document.createElement('button');link.className='jump';link.textContent='See how it works';
   link.onclick=()=>{choose(id,0);nav.firstChild.focus()};story.append(link);
  }else{
   story.insertAdjacentHTML('beforeend','<div class="switches"></div><p class="report" role="status"></p><code></code><button class="jump">Reset simulation</button>');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 640 456');svg.setAttribute('role','img');stage.append(svg);
   function render(action){
    if(action===-1)states[id]=fresh();
    const s=states[id]??=fresh();s.before=s.n;
    const v=play(id,b,s,action);
    svg.innerHTML=v.art;svg.setAttribute('aria-label',v.title+'. '+v.report);
    $('#idea-title').textContent=v.title;
    $('.desc').textContent=v.desc;
    $('.report').textContent=v.report;
    story.querySelector('code').textContent=v.code;
    v.buttons.forEach((label,i)=>{
     let button=$('.switches').children[i];
     if(!button){button=document.createElement('button');button.className='btn'+(i?'':' p');button.onclick=()=>render(i);$('.switches').append(button)}
     button.textContent=label;
    });
   }
   story.querySelector('.jump').onclick=()=>render(-1);
   render();
  }
  if(!nav.contains(document.activeElement))$('#idea-title').focus({preventScroll:true});
 });
}

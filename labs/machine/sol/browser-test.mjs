import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync,mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {once} from 'node:events';
import {recordings} from './build.mjs';
import {points,schedule,MODES} from './model.js';

const bin=process.env.CHROME || ['/opt/pplx-chromium/chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync);
assert(bin,'Set CHROME to a local Chromium executable');
const chromeProfile=mkdtempSync(join(tmpdir(),'alice-chrome-'));
const doc=new URL('./machine.html',import.meta.url);
const html=readFileSync(doc);
const options=new Set(process.argv.slice(2));
const out=process.env.STILLS || resolve('stills');
if(options.has('--stills')||options.has('--timing')) mkdirSync(out,{recursive:true});
const requested=[];
const server=createServer((req,res)=>{
  requested.push(req.url);
  if(req.url==='/machine.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname!=='/article'){res.writeHead(404);res.end();return;}
  const width=Number(u.searchParams.get('w'));
  const dark=u.searchParams.get('dark')==='1';
  const sandbox=u.searchParams.get('noscript')==='1';
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<meta name="color-scheme" content="'+(dark?'dark':'light')+'"><link rel="icon" href="data:,">'+
    '<style>body{margin:0;font:16px/1.5 Georgia,serif}article{width:'+width+'px;margin:auto}h1{font-size:23px;margin:.45em 0}article p{margin:.5em 0}iframe{display:block;width:100%;height:1900px;border:0}</style>'+
    '<article><h1>Inside a plain documentation page</h1><p id="sentinel">An ordinary article paragraph before the figure.</p>'+
    '<iframe title="A machine disappears, the count doesn’t" src="/machine.html" '+(sandbox?'sandbox="allow-same-origin"':'')+'></iframe>'+
    '<p>Ordinary article prose continues here.</p></article>');
});
server.listen(0,'127.0.0.1'); await once(server,'listening');
const base='http://127.0.0.1:'+server.address().port;
const chrome=spawn(bin,[
  '--headless','--remote-debugging-pipe','--no-sandbox','--disable-gpu','--disable-background-networking',
  '--no-default-browser-check','--no-first-run','--disable-component-update','--disable-sync','--disable-extensions',
  '--disable-breakpad','--disable-domain-reliability','--disable-client-side-phishing-detection',
  '--disable-features=OptimizationHints,MediaRouter,Translate','--no-proxy-server',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
  '--user-data-dir='+chromeProfile,'about:blank'
],{stdio:['ignore','ignore','pipe','pipe','pipe']});
let chromeStderr='';
chrome.stderr.on('data',d=>{chromeStderr=(chromeStderr+d).slice(-6000)});
const pending=new Map(), listeners=new Map();
let serial=0, buf='', sid;
chrome.stdio[4].setEncoding('utf8');
function call(method,params={},session=sid) {
  const id=++serial;
  return new Promise((ok,fail)=>{
    const timer=setTimeout(()=>{pending.delete(id);fail(new Error('CDP timeout: '+method+'\n'+chromeStderr));},20000);
    pending.set(id,[ok,fail,timer]);
    chrome.stdio[3].write(JSON.stringify({id,method,params,...(session?{sessionId:session}:{})})+'\0');
  });
}
chrome.stdio[4].on('data',d=>{
  buf+=d;
  for(let i=buf.indexOf('\0');i!==-1;i=buf.indexOf('\0')){
    const j=JSON.parse(buf.slice(0,i)); buf=buf.slice(i+1);
    if(j.id&&pending.has(j.id)){
      const [ok,fail,timer]=pending.get(j.id);pending.delete(j.id);clearTimeout(timer);
      if(j.error) fail(Error(JSON.stringify(j.error)));else ok(j.result);
    }else if(j.method) for(const fn of listeners.get(j.method)||[]) fn(j.params);
  }
});
function listen(k,fn){if(!listeners.has(k))listeners.set(k,[]);listeners.get(k).push(fn);}
function event(k){
  return new Promise((ok,fail)=>{
    const f=z=>{clearTimeout(timer);listeners.set(k,listeners.get(k).filter(x=>x!==f));ok(z);};
    const timer=setTimeout(()=>fail(Error('No '+k)),12000);
    listen(k,f);
  });
}
async function evaluate(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  assert(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function nav(url){
  const loaded=event('Page.loadEventFired');
  const r=await call('Page.navigate',{url});
  assert(!r.errorText,r.errorText);
  await loaded;
}
async function viewport(width,height=900){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
}
async function media(dark,reduce=false) {
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:dark?'dark':'light'},{name:'prefers-reduced-motion',value:reduce?'reduce':'no-preference'}]});
}
async function shot(name,clip){
  const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,...(clip?{clip}:{})});
  writeFileSync(join(out,name+'.png'),Buffer.from(data,'base64'));
}
async function key(k,code=k){
  const codes={ArrowRight:39,ArrowLeft:37,Home:36,End:35,Tab:9,' ':32};
  for(const type of ['keyDown','keyUp']) await call('Input.dispatchKeyEvent',{type,key:k,code,windowsVirtualKeyCode:codes[k],nativeVirtualKeyCode:codes[k]});
}
const logs=[], network=[], blocked=[];
function policy(url) {return url===doc.href || url.startsWith('data:') || url===base+'/machine.html' || url.startsWith(base+'/article?');}
const fakeClock=`(()=>{let time=0,id=0,queue=new Map();Object.defineProperty(performance,'now',{value:()=>time});window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};window.cancelAnimationFrame=i=>queue.delete(i);window.advance=t=>{time=t;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(time));};})();`;
const qsrc=`const d=document.querySelector('iframe')?.contentDocument||document;
const q=k=>d.querySelector('[data-ui="'+k+'"]');`;
const run=s=>evaluate('(()=>{'+qsrc+s+'})()');
const all=recordings();
let code;
try {
  const target=await call('Target.createTarget',{url:'about:blank'},null);
  sid=(await call('Target.attachToTarget',{targetId:target.targetId,flatten:true},null)).sessionId;
  listen('Runtime.exceptionThrown',p=>logs.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text));
  listen('Runtime.consoleAPICalled',p=>{if(['warning','error','assert'].includes(p.type))logs.push(p.args.map(x=>x.value||x.description).join(' '));});
  listen('Log.entryAdded',p=>{if(p.entry.level==='error'||p.entry.level==='warning')logs.push(p.entry.text);});
  listen('Network.requestWillBeSent',p=>network.push(p.request.url));
  listen('Fetch.requestPaused',p=>{
    const allowed=policy(p.request.url);
    if(!allowed)blocked.push(p.request.url);
    void call(allowed?'Fetch.continueRequest':'Fetch.failRequest',{requestId:p.requestId,...(allowed?{}:{errorReason:'BlockedByClient'})});
  });
  for(const m of ['Page.enable','Runtime.enable','Log.enable','Network.enable','Fetch.enable','Accessibility.enable'])await call(m);
  await call('Page.bringToFront');
  const init=await call('Page.addScriptToEvaluateOnNewDocument',{source:fakeClock});
  await viewport(760); await media(false);
  await nav(doc.href);
  assert.equal(await run('return q("play").textContent'),'Play');
  for(const mode of MODES) {
    const t=all[mode], at=schedule(t).at;
    await nav(doc.href);
    const result=await run(`
      const at=${JSON.stringify(at)};
      q('modes').querySelector('[value=${mode}]').click();
      q('details').click();
      const snap=()=>[q('picture').dataset.moment,q('picture').innerHTML,q('status').textContent,q('when').textContent,q('clock').textContent,q('inspector').innerHTML];
      q('play').click();
      const forward=at.map(ms=>{window.advance(ms);return snap()});
      q('play').click();
      let fails=[];
      for (let i=at.length-1;i>=0;i--) {
        q('seek').value=at[i];
        q('seek').dispatchEvent(new Event('input'));
        const fromJump=snap();
        if (Number(fromJump[0])!==i || JSON.stringify(fromJump)!==JSON.stringify(forward[i])) fails.push([i,fromJump[0],forward[i][0]]);
      }
      return {fails,count:forward.length};
    `);
    assert.deepEqual(result.fails,[],mode+' live RAF vs range input');
    assert.equal(result.count,t.moments.length);
    console.log(mode+': identical SVG, caption, clock and details for all '+result.count+' playback and reverse-scrub stops');
  }
  // Real trusted key and pointer events after the exhaustive synthetic range-input comparison.
  await nav(doc.href);
  await run('q("seek").focus();');
  await key('ArrowRight'); assert.equal(await run('return q("picture").dataset.moment'),'1');
  await key('End'); assert.equal(await run('return q("picture").dataset.moment'),'418');
  await key('Home'); assert.equal(await run('return q("picture").dataset.moment'),'0');
  await key('ArrowLeft'); assert.equal(await run('return q("picture").dataset.moment'),'0');
  const rail=await run('const x=q("seek").getBoundingClientRect();return [x.left,x.top,x.width,x.height]');
  const [x,y,w,h]=rail;
  const pointer=async(type,ratio,buttons)=>call('Input.dispatchMouseEvent',{type,x:x+w*ratio,y:y+h/2,button:'left',buttons,clickCount:1});
  await pointer('mouseMoved',.30,0);
  await pointer('mousePressed',.30,1);
  const pressed=Number(await run('return q("picture").dataset.moment'));
  await pointer('mouseMoved',.62,1);
  await pointer('mouseReleased',.62,0);
  const dragged=Number(await run('return q("picture").dataset.moment'));
  assert(dragged>100 && dragged>pressed,'pointer drag: '+JSON.stringify({rail,pressed,dragged}));
  await run('q("play").focus();'); await key(' ','Space');
  assert.equal(await run('return q("play").textContent'),'Pause');
  await key(' ','Space'); assert.equal(await run('return q("play").textContent'),'Play');
  await run(`return new Promise(resolve=>{
    const list=q('transcript-list');
    const watch=new MutationObserver(()=>{watch.disconnect();resolve();});
    watch.observe(list,{childList:true});
    q('transcript').open=true;
  });`);
  const ax=(await call('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored);
  assert(ax.some(n=>n.role?.value==='slider' && /timeline/i.test(n.name?.value)),JSON.stringify(ax.filter(n=>n.role?.value==='slider')));
  assert(ax.some(n=>n.name?.value==='Next moment'));
  assert(ax.some(n=>n.role?.value==='status'));
  assert.equal(await run('return q("transcript-list").children.length'),419);
  console.log('Keyboard, pause, real pointer drag, Chromium accessibility names and transcript checked');
  for(const dark of [false,true])for(const width of [320,400,760]){
    await viewport(width+32,1070);await media(dark);
    await nav(base+'/article?w='+width+'&dark='+Number(dark));
    const select=async(mode,i,expert)=>run(`
      q('modes').querySelector('[value=${mode}]').click();
      q('seek').value=${schedule(all[mode]).at[i]};
      q('seek').dispatchEvent(new Event('input'));
      if((!q('inspector').hidden)!==${expert})q('details').click();
    `);
    const label=width+'-'+(dark?'dark':'light');
    await select('crash',points(all.crash).fail,false);
    const layout=await run(`
      const r=d.querySelector('.machine').getBoundingClientRect(), main=document.querySelector('article');
      return {width:r.width,content:d.documentElement.scrollWidth,parent:main.offsetWidth,bodyFont:getComputedStyle(document.getElementById('sentinel')).fontFamily,
        fg:getComputedStyle(d.querySelector('.machine')).color,bg:getComputedStyle(d.querySelector('.machine')).backgroundColor,
        box:[document.querySelector('iframe').getBoundingClientRect().x,document.querySelector('iframe').getBoundingClientRect().y,r.width,Math.ceil(r.height)]};
    `);
    assert.equal(layout.width,width);assert.equal(layout.content,width);assert.equal(layout.parent,width);assert.match(layout.bodyFont,/Georgia/);
    assert.equal(layout.bg,dark?'rgb(13, 13, 13)':'rgb(255, 255, 255)');
    const clip=([x,y,width,height])=>({x,y,width,height,scale:1});
    if(options.has('--stills'))await shot(label+'-gap',clip(layout.box));
    await select('crash',points(all.crash).read,true);
    const technical=await run(`
      const frame=document.querySelector('iframe').getBoundingClientRect(), r=d.querySelector('.machine').getBoundingClientRect();
      return [frame.left,frame.top,r.width,Math.ceil(r.height),d.documentElement.scrollWidth,
        q('inspector').getBoundingClientRect().width,q('inspector').scrollWidth];
    `);
    assert.equal(technical[4],width); assert(technical[6]<=Math.ceil(technical[5]));
    if(options.has('--stills'))await shot(label+'-return-details',clip(technical));
    await media(dark,true);
    await run(`return new Promise(resolve=>{
      if(q('interactive').hidden){resolve();return;}
      const watch=new MutationObserver(()=>{if(q('interactive').hidden){watch.disconnect();resolve();}});
      watch.observe(q('interactive'),{attributes:true,attributeFilter:['hidden']});
    });`);
    assert(await run('return q("interactive").hidden && !q("reading").hidden && q("reading").querySelectorAll(".still-mode:not([hidden]) li").length===4;'));
    await run('q("live-step").click();');
    assert(await run('return q("play").ownerDocument.defaultView.getComputedStyle(q("play")).display==="none";'));
    await run('q("next").click();');
    assert.equal(await run('return q("picture").dataset.moment'),'410');
    await nav(base+'/article?w='+width+'&dark='+Number(dark)+'&noscript=1');
    const still=await run(`
      const frame=document.querySelector('iframe').getBoundingClientRect(), r=d.querySelector('.machine').getBoundingClientRect();
      return [frame.left,frame.top,r.width,Math.ceil(r.height),q('reading').querySelectorAll('li').length,
        q('interactive').hidden, d.documentElement.scrollWidth];
    `);
    assert.equal(still[4],8);assert(still[5]);assert.equal(still[6],width);
    if(options.has('--stills'))await shot(label+'-no-js',clip(still));
    if(options.has('--stills') && width===400 && !dark) {
      await media(false);
      await nav(base+'/article?w=400&dark=0');
      for (const [j,key] of ['three','fail','read','four'].entries()){
        await select('crash',points(all.crash)[key],false);
        const box=await run(`
          const v=q('stage'), iframe=document.querySelector('iframe').getBoundingClientRect();
          for(const node of v.querySelectorAll('svg text:not(.value), .micro, .beat, .beat-time'))node.style.visibility='hidden';
          const b=v.querySelector('svg').getBoundingClientRect();
          return [iframe.left+b.left,iframe.top+b.top,b.width,b.height];
        `);
        await shot('masked-live-'+(j+1),clip(box));
      }
      await nav(base+'/article?w=400&dark=0&noscript=1');
      const box=await run(`
        const part=q('reading').querySelector('.still-mode');
        for(const node of q('reading').querySelectorAll('svg text:not(.mini-value), p, h2'))node.style.visibility='hidden';
        const iframe=document.querySelector('iframe').getBoundingClientRect(), b=part.getBoundingClientRect();
        return [iframe.left+b.left,iframe.top+b.top,b.width,b.height];
      `);
      await shot('masked-still-crash',clip(box));
    }
    console.log(label+': article width, theme, expert view, reduced-motion stepping and script-free stills checked');
  }
  if(options.has('--timing')) {
    await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:init.identifier});
    await viewport(530,780);await media(false);
    for (const mode of MODES) {
      await nav(doc.href);
      const timing=schedule(all[mode]), p=points(all[mode]);
      await run(`
        q('modes').querySelector('[value=${mode}]').click();window.observed={};
        const z=window.tStart=performance.now();
        q('play').click();
        requestAnimationFrame(function watch(t) {
          const i=+q('picture').dataset.moment;
          if(!Object.hasOwn(window.observed,i))window.observed[i]=t-z;
          if(q('play').textContent==='Pause')requestAnimationFrame(watch);
          else window.observed.end=performance.now()-z;
        });`);
      // Wait at actual 1× playback. Capture a storyboard of the unaccelerated viewing pass.
      for(const [id,index] of [['01-before',p.three],['02-wait',p.fail],['03-back',p.read],['04-next',p.four],['05-coda',p.five]]){
        const ms=timing.at[index]+Math.min(160,(timing.at[index+1]-timing.at[index]||320)/2);
        await evaluate(`new Promise(resolve=>{const check=()=>performance.now()>=window.tStart+${ms}?resolve():requestAnimationFrame(check);check();})`);
        if(options.has('--stills'))await shot(mode+'-real-time-'+id);
      }
      const observed=await evaluate('new Promise(resolve=>{function check(){if(window.observed.end)resolve(window.observed);else requestAnimationFrame(check)}check()})');
      assert(Math.abs(observed.end-timing.end)<125);
      for(const i of [p.signal,p.read,p.four,p.five])assert(Math.abs(observed[i]-timing.at[i])<120,mode+' missing/drifting normal playback '+i);
      console.log(mode+': real-time '+observed.end.toFixed(1)+' ms player; '+(observed[p.read]-observed[p.signal]).toFixed(1)+' ms on-screen signal-to-read interval');
    }
  }
  assert.deepEqual(blocked,[],'external request attempted');
  assert(network.every(policy),'unexpected network URL');
  assert(requested.every(x=>x==='/machine.html'||x.startsWith('/article?')));
  // A deliberately script-disabled iframe can produce the expected browser sandbox diagnostic.
  const unexpected=logs.filter(z=>!z.includes("frame is sandboxed and the 'allow-scripts' permission is not set"));
  assert.deepEqual(unexpected,[]);
  console.log('PASS: no unexpected console errors and no external page requests.');
  code=0;
} finally {
  try {await call('Browser.close',{},null);} catch {}
  if(chrome.exitCode===null) await once(chrome,'exit');
  server.close();
  rmSync(chromeProfile,{recursive:true,force:true});
}
process.exitCode=code;

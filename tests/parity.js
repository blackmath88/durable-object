#!/usr/bin/env node
// Playing to a step and clicking it must show the same state, for every step of all 19 examples.
// node tests/parity.js [checkout] [--screenshots=directory] [--controls]
// Requires Playwright and its Chromium. No external requests.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const options = process.argv.slice(2);
const root = resolve(options.find(a => !a.startsWith('--')) || '.');
const shots = options.find(a => a.startsWith('--screenshots='))?.split('=')[1];
const ids = 'counter memory meta kv stream alarm ttl ws hib test seat control out in session user load timers tenants'.split(' ');
const screenIds = new Set(['counter','meta','hib','seat','session','tenants']);
if (shots) await mkdir(shots, {recursive:true});
const source = await readFile(join(root, 'preview/shallows/src/catalogue.html'), 'utf8');
function inject(from, to, html) {
  assert.equal(html.split(from).length, 2, 'Probe anchor must occur once: ' + from);
  return html.replace(from, to);
}
let html = inject('return{play,tick,draw,get P()', `return{
  snapshot(){return {
    step:[...document.querySelectorAll('#beats button[aria-current="step"]')].map(e=>[+e.dataset.b,e.querySelector('code').innerText]),
    completed:[...document.querySelectorAll('#beats .done')].map(e=>+e.dataset.b),
    objects:Object.fromEntries(Object.entries(N).filter(([,n])=>!n.gone).sort(([a],[b])=>a.localeCompare(b)).map(([id,n])=>[id,{
      kind:n.k,label:n.tag||n.name,state:n.st,visibility:n.op,memory:n.mem,saved:n.disk,face:n.face,
      queue:n.q.length,working:!!n.job,alarm:n.al?{
        left:n.al-now, span:n.al-n.al0
      }:null
    }])),
    links:L.filter(l=>l.on).map(l=>[l.a,l.b]).sort(),
    tokens:M.map(m=>[m.a,m.b,m.o.via??null,m.o.t??null,m.c,Math.round(m.p*100)]),
    crowd:crowdOn
  }},
  play,tick,draw,get P()`, source);
// On seek, P.i points at the requested step even while hidden beats run.
html = inject('const t=now,[txt,,f]', 'if(P.i===k)window.__stepStart?.(cv,P,now);const t=now,[txt,,f]', html);

const origin = 'http://catalogue.test';
const browser = await chromium.launch();
const context = await browser.newContext({viewport:{width:1440,height:900}, deviceScaleFactor:1, colorScheme:'light', reducedMotion:'no-preference'});
await context.route('**/*', route => route.request().url().startsWith(origin+'/')
  ? route.fulfill({contentType:'text/html; charset=utf-8',body:html}) : route.abort());
await context.addInitScript(() => {
  window.__stop = true;
  Math.random = () => .42;
  let serial = 0;
  window.__stepStart = (cv,p) => {
    if (cv.id === 'cv') window.started = {id:p.id,i:p.i,serial:++serial,state:window.__big.snapshot()};
  };
  window.advance = async () => {
    window.__big.tick(16);
    for (let k=0;k<8;k++) await null;
  };
  window.until = async (test, label) => {
    for (let k=0;k<5000;k++) {
      if (test()) return;
      await window.advance();
    }
    throw Error('Timed out advancing ' + label);
  };
});

const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
let checks = 0, mismatches = 0, navigation = 0;
async function open(id) {
  // Reload, rather than inheriting a previous run's clock or interpolators.
  await page.goto(origin+'/?run='+(++navigation)+'#'+id);
  await page.locator('#beats button').first().waitFor();
}
async function trace(id, i, direct, capture) {
  await open(id);
  if (direct) await page.locator(`#beats [data-b="${i}"]`).click();
  const {states, frames} = await page.evaluate(async ({id,i,capture}) => {
    const b = window.__big;
    await window.until(() => window.started?.id===id && window.started.i===i, id+'/'+i+' entry');
    const entry = window.started.state;
    document.querySelector('#pp').click(); // Pause after the current beat, not before its action.
    const samples = {entry}, frames = {};
    function frame(phase) {
      if (!capture) return;
      b.draw();
      frames[phase] = document.querySelector('#cv').toDataURL().split(',')[1];
    }
    frame('entry');
    let prev = 0;
    for (const ms of [16,256,768,1280]) {
      for (let k=prev;k<ms;k+=16) await window.advance();
      samples[ms] = b.snapshot();
      if (ms===768) frame('motion');
      prev = ms;
    }
    await window.until(() => b.P.end===i, id+'/'+i+' settled');
    samples.settled = b.snapshot();
    return {states:samples,frames};
  }, {id,i,capture:Boolean(capture)});
  if (capture) {
    const prefix = id+'-'+(i+1)+'-'+(direct?'click':'play');
    for (const [phase, png] of Object.entries(frames)) {
      await writeFile(join(shots,prefix+'-'+phase+'.png'),Buffer.from(png,'base64'));
    }
    if (screenIds.has(id)) {
      await page.evaluate(() => window.__adv(1600));
      await page.locator('#cv').screenshot({path:join(shots,id+'.png')});
    }
  }
  return states;
}
function diff(a, b, path='', lines=[]) {
  if (Object.is(a,b)) return lines;
  if (a && b && typeof a==='object' && typeof b==='object') {
    for (const k of new Set([...Object.keys(a),...Object.keys(b)])) diff(a[k],b[k],path+'/'+k,lines);
  } else lines.push(`${path}: played=${JSON.stringify(a)} clicked=${JSON.stringify(b)}`);
  return lines;
}

try {
  await open('counter');
  assert.deepEqual(await page.evaluate(() => window.__ids), ids);
  for (const id of ids) {
    const count = await page.evaluate(id=>window.__SC[id].beats.length,id);
    for (let i=0;i<count;i++) {
      const countdown = (id==='alarm'||id==='in') && i===2;
      const play = await trace(id,i,false,shots && (countdown || screenIds.has(id) && i===count-1));
      const seek = await trace(id,i,true,shots && countdown);
      const changes = diff(play,seek);
      checks++;
      if (changes.length) {
        mismatches++;
        console.log(`FAIL ${id} step ${i+1}\n  ${changes.join('\n  ')}`);
      } else console.log(`ok   ${id} step ${i+1}`);
      if (countdown) {
        const rings = s=>Object.values(s.entry.objects).filter(o=>o.alarm).length;
        const wanted = id==='alarm'?1:2;
        if (rings(play)!==wanted || rings(seek)!==wanted) {
          mismatches++;
          console.log(`FAIL ${id} step 3 countdown contract: expected ${wanted}; played=${rings(play)} clicked=${rings(seek)}`);
        }
      }
    }
  }
  if (options.includes('--controls')) {
    for (const id of ids) {
      await open(id);
      const clean = await trace(id,2,true,false);
      await open(id);
      await page.evaluate(() => window.__adv(1400));
      await page.locator('#beats [data-b="2"]').click();
      const interrupted = await page.evaluate(async () => {
        await window.until(() => window.started?.i===2,'interrupted step entry');
        document.querySelector('#pp').click();
        await window.until(() => window.__big.P.end===2,'interrupted step settle');
        return {entry:window.started.state,settled:window.__big.snapshot()};
      });
      assert.deepEqual(diff(clean.entry,interrupted.entry), [], id+' mid-play jump entry');
      assert.deepEqual(diff(clean.settled,interrupted.settled), [], id+' mid-play jump settled');
      await page.locator('#beats button').last().click();
      await page.evaluate(() => window.until(() => !window.__big.P.play,'final finish'));
      await page.locator('#pp').click();
      await page.evaluate(() => window.until(() => window.started.i===0,'replay'));
      await page.locator('#next').click();
      const next = ids[(ids.indexOf(id)+1)%ids.length];
      await page.waitForFunction(next=>window.__big.P.id===next,next);
      await page.evaluate(() => window.until(() => window.started?.id===location.hash.slice(1),'next entry'));
      const stateAfterNext = await page.evaluate(next => ({
        actual: window.started.state,
        nodes: Object.keys(window.__SC[next].set()[0]).sort()
      }), next);
      assert.deepEqual(Object.keys(stateAfterNext.actual.objects).sort(),stateAfterNext.nodes,id+' next object cleanup');
      assert.deepEqual(stateAfterNext.actual.tokens,[],id+' next token cleanup');
      assert.ok(Object.values(stateAfterNext.actual.objects).every(n=>!n.alarm && !n.queue && !n.working),id+' next ring/queue cleanup');
      await page.locator('#back').click();
      await page.locator('#view').waitFor({state:'hidden'});
      const closed = await page.evaluate(() => window.__big.snapshot());
      assert.deepEqual([closed.objects,closed.links,closed.tokens],[{},[],[]],id+' back canvas cleanup');
      console.log('ok   '+id+' mid-play jump, Replay, Next, Back');
    }
  }
  assert.deepEqual(errors, [], 'Browser errors');
  console.log(`${checks} step pairs; ${mismatches} mismatches or failed countdown contracts.`);
  if (mismatches) process.exitCode = 1;
} finally {
  await browser.close();
}

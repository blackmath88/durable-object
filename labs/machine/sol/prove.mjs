import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build,recordings} from './build.mjs';
import {MODES,indexAt,originalTime,points,project,schedule,mark,describe} from './model.js';
import {picture,ledger,stills} from './picture.js';

const file=p=>readFileSync(new URL(p,import.meta.url));
const digest=b=>createHash('sha256').update(b).digest('hex');
const pinned={
  crash:'31389a3e750ee6c19af0bf1202e21c51f11119fae6801a56c2d54bdf77f080ae',
  handover:'a66f9739f40d30d39b360847c20fe21de988308afaf64bc0cc785c39feabed48',
};
const reference=recordings();
const html=file('machine.html').toString();
function embedded(doc,mode) {
  const found=doc.match(new RegExp('<script type="application/json" id="machine-data-'+mode+'">([\\s\\S]*?)</script>'));
  assert(found,mode+': replay data missing');
  return JSON.parse(found[1]);
}
function compare(doc,mode) {
  assert.deepEqual(embedded(doc,mode),reference[mode],mode+': not the pinned replay');
}
for(const mode of MODES) {
  assert.equal(digest(file('traces/'+mode+'.replay.json')),pinned[mode]);
  compare(html,mode);
  const t=reference[mode], m=t.moments, p=points(t), frames=project(t), timing=schedule(t);
  const savesBefore=m.slice(0,p.signal).filter(z=>z.kind==='savesCommit');
  const reads=m.slice(p.claim,p.read).filter(z=>z.kind==='restores');
  assert.equal(m.length,mode==='crash'?419:43);
  assert.deepEqual(m.filter(x=>x.kind==='answer').map(x=>[x.what,x.count]),[['add',1],['add',2],['add',3],['read',3],['add',4],['add',5]]);
  assert.equal(m[p.read].tMs-m[p.signal].tMs,t.signalToFirstAnswerMs);
  assert.equal(t.signalToFirstAnswerMs,mode==='crash'?20033:325);
  assert(m.slice(p.signal,p.read).some(z=>z.kind==='noAnswer'));
  assert(!m.slice(p.signal,p.read).some(z=>z.kind==='answer'));
  assert.equal(m[p.claim].epoch,2);
  assert.equal(t.leader.before.epoch,1);
  assert.equal(m[p.claim].node,t.leader.after.node);
  assert(m[p.claim].node!==m[p.signal].node);
  assert.deepEqual(savesBefore.map(z=>z.bytes),[407,125,125]);
  assert.deepEqual(reads.map(z=>z.bytes),savesBefore.map(z=>z.bytes));
  assert(m.slice(p.claim,p.read).some(z=>z.kind==='savesSnapshot'&&z.bytes===307));
  assert(reads.every(r=>r.node===m[p.claim].node));
  if(mode==='crash') {
    assert(m[p.exit].tMs<t.leaseExpiresMs && t.leaseExpiresMs<m[p.claim].tMs);
    assert.equal(m[p.exit].signal,'SIGKILL');
    assert(!m.some(z=>z.kind==='released'));
  } else {
    const release=m.findIndex(z=>z.kind==='released');
    assert(p.signal<release && release<p.claim && p.five<p.exit);
    assert(m[p.claim].tMs<t.leaseExpiresMs);
    assert.equal(m[p.exit].code,0);
  }
  // Independent replay invariants: use raw prefix queries, not reducer transitions.
  m.forEach((z,i)=>{
    const f=frames[i], svg=picture(f,t), detail=ledger(f,t);
    const raw=JSON.parse(detail.match(/<pre>([\s\S]*?)<\/pre>/)[1].replace(/&quot;/g,'"').replace(/&amp;/g,'&'));
    assert.deepEqual(raw,z);
    assert(describe(z).endsWith('.'));
    assert.equal(f.current,z);
    const prefix=m.slice(0,i+1);
    const lastRecord=prefix.findLast(v=>['claims','leads','released'].includes(v.kind));
    const exit=prefix.find(v=>v.kind==='exit'&&v.node===lastRecord?.node);
    const expectedActive=lastRecord?.kind==='leads'&&!exit?lastRecord.node:null;
    const answer=prefix.findLast(v=>v.kind==='answer');
    const expectedCount=expectedActive && answer && (expectedActive===t.leader.before.node || prefix.indexOf(answer)>=p.read) ? answer.count : null;
    assert.equal(f.running,expectedActive);
    assert.equal(f.activeCount,expectedCount);
    assert.equal((svg.match(/class="alice"/g)||[]).length,Number(Boolean(expectedActive)));
    if(expectedCount!==null) assert(svg.includes('class="value">'+expectedCount+'<'));
    assert.equal((svg.match(/class="commit(?: current-commit)?"/g)||[]).length,prefix.filter(v=>v.kind==='savesCommit').length);
    assert.equal((svg.match(/class="restored"/g)||[]).length,prefix.filter(v=>v.kind==='restores').length);
    assert.equal(f.silence,i>=p.signal&&i<p.read);
    assert(!f.gone.includes(f.running));
    assert.equal(indexAt(timing.at,timing.at[i]),i);
    assert.equal(originalTime(t,timing,timing.at[i],i),z.tMs);
    if(i>0) {
      assert(timing.at[i]>timing.at[i-1]);
      assert(z.tMs>=m[i-1].tMs);
      if(z.tMs===m[i-1].tMs) assert(mark(z)>mark(m[i-1]));
    }
    if(z.kind==='answer' && z.what==='add') {
      const request=m.findIndex(a=>a.kind==='ask' && a.events[0]===z.events[0]);
      assert(request>=0 && request<i);
      const range=m.slice(request+1,i);
      const save=range.find(v=>v.kind==='savesCommit'&&v.node===expectedActive);
      const check=range.find(v=>v.kind==='checksLeader'&&v.node===expectedActive&&mark(v)>mark(save));
      assert(save&&check&&mark(check)<mark(z));
      assert.deepEqual(f.ack,{ask:m[request],save,check,answer:z});
    }
  });
  assert(html.includes(stills(t,frames)),mode+': fallback did not come from replay');
  // Try both mutations against the embedded-data gate, not against a copy of the input.
  for(const mutation of ['remove a moment','change a count']) {
    const altered=embedded(html,mode);
    if(mutation==='remove a moment') altered.moments.splice(p.fail,1);
    else altered.moments[p.three].count=99;
    const tag=new RegExp('(<script type="application/json" id="machine-data-'+mode+'">)[\\s\\S]*?(</script>)');
    const broken=html.replace(tag,(_,open,close)=>open+JSON.stringify(altered)+close);
    assert.throws(()=>compare(broken,mode),/not the pinned replay/,mutation+' must not pass');
  }
  console.log(mode+': '+m.length+' moments, '+t.signalToFirstAnswerMs+' ms, 407/125/125 B, five save/check/answer chains; deletion and count mutations rejected');
}
assert.equal(html,build(),'standalone HTML diverges from reproducible build');
console.log('PASS: pinned bytes, embedded moments, order, projection and generated fallback.');

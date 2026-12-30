import assert from 'node:assert/strict';
import {fresh,play} from './study.js';
import ideas from './ideas.js';
import {readFile} from 'node:fs/promises';
const catalogue=await readFile(new URL('../shallows/src/catalogue.html',import.meta.url),'utf8');
assert.deepEqual(Object.keys(ideas),[...catalogue.matchAll(/^(\w+):\{g:/gm)].map(x=>x[1]));
for(const pair of Object.values(ideas)){
 assert.equal(pair.length,2);
 for(const [title,copy] of pair)assert.ok(title && copy);
}
function pilot(id){
 const state=fresh();
 return (bend,action)=>{state.before=state.n;return play(id,bend,state,action)};
}
const count=pilot('counter');
assert.match(count(false).report,/15 inside/);
assert.match(count(true,0).report,/step 0/);
assert.match(count(false,1).report,/Full/);
assert.match(count(false,2).report,/15 inside/);
const sleep=pilot('hib');
assert.match(sleep(true,0).art,/Give me a body/);
sleep(true,1);sleep(true,0);
assert.match(sleep(true,0).art,/Give … a body/);
const music=pilot('ws');
assert.match(music(false,0).report,/Note 1/);
assert.match(music(true,1).report,/synth/);
const job=pilot('session');
job(false,1);job(false,0);
assert.match(job(false,1).report,/Step 1.*agree/);
job(false,0);job(false,0);
assert.match(job(false,0).report,/One result/);
console.log('19 pairs and four local simulation paths passed');

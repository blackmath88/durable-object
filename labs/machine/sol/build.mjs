import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {MODES,NAME,esc,project,sec} from './model.js';
import {stills} from './picture.js';

const root=new URL('./',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
export function recordings() {
  return Object.fromEntries(MODES.map(mode=>[mode,JSON.parse(read('traces/'+mode+'.replay.json'))]));
}
export function build(inputs=recordings()) {
  const traces=MODES.map(mode=>inputs[mode]);
  const data=traces.map(t=>'<script type="application/json" id="machine-data-'+t.experiment+'">'+
    JSON.stringify(t).replace(/</g,'\\u003c')+'</script>').join('\n');
  const modeButtons=traces.map(t=>'<button type="button" aria-pressed="false" value="'+t.experiment+'">'+
    NAME[t.experiment]+' <span>'+sec(t.signalToFirstAnswerMs)+'</span></button>').join('');
  const t=traces[0];
  const meta='Recorded from '+esc(t.workerd.version.split('\n')[0])+' (package '+esc(t.workerd.package)+'), '+
    esc(t.recordedAt.slice(0,10))+' UTC. Three processes and a test bucket on one computer. Independent lab recording.';
  const core=['model.js','picture.js','player.js'].map(x=>read(x).replace(/^import .*\n/gm,'').replace(/^export /gm,'')).join('\n');
  const app="'use strict';(()=>{\n"+core+
    "\nconst root=document.querySelector('.machine');mount(root,Object.fromEntries(MODES.map(m=>[m,JSON.parse(document.getElementById('machine-data-'+m).textContent)])));})();";
  const replacements={STYLE:read('style.css'),MODES:modeButtons,STILLS:traces.map(z=>stills(z,project(z))).join('\n'),
    META:meta,DATA:data,APP:app};
  return read('template.html').replace(/<!-- (STYLE|MODES|STILLS|META|DATA|APP) -->/g,(_,k)=>replacements[k]);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  writeFileSync(new URL('machine.html',root),build());

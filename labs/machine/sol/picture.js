import {describe,esc,mark,NAME,points,sec} from './model.js';

function letters(n) { return n ? n.toUpperCase() : '—'; }
function crossing(x,y) {return '<path class="fault" d="M'+(x-5)+' '+(y-5)+'l10 10m0-10-10 10"/>';}
function svgText(x,y,s,c='') {return '<text x="'+x+'" y="'+y+'" class="'+c+'">'+esc(s)+'</text>';}

export function picture(f, trace, small=false, technical=false) {
  const y = small ? 19 : 72, cy = y+(small?27:51), w=small?150:356, b=small?90:220;
  const xs=small?[27,75,123]:[66,178,290];
  const r=small?11:27, box=small?43:91, h=small?49:113;
  const at=n=>xs['abc'.indexOf(n)], dotY=small?7:29, x0=w/2;
  const m=f.current;
  const observedName=trace.moments[0].name;
  const visibleCount=f.activeCount ?? '·';
  const title=f.running ? 'alice in process '+letters(f.running)+(f.activeCount===null?' before a count was observed.':', last observed count '+f.activeCount+'.') : 'No active alice is drawn.';
  const body=['a','b','c'].map(n=>{
    const x=at(n), gone=f.gone.includes(n), holder=f.running===n, claim=!holder && f.recovering && f.record.node===n;
    const st=gone?'gone':holder?'holding':claim?'loading':'';
    const rect='<rect class="slot '+st+'" x="'+(x-box/2)+'" y="'+y+'" width="'+box+'" height="'+h+'" rx="'+(small?5:12)+'"/>';
    let token='';
    if(holder||claim) {
      token='<circle class="'+(holder?'alice':'outline')+'" cx="'+x+'" cy="'+cy+'" r="'+r+'"/>'+
        (holder?svgText(x,cy+(small?4:10),visibleCount,small?'mini-value':'value'):'')+
        (small?'':('<rect class="plate" x="'+(x-26)+'" y="'+(cy+32)+'" width="52" height="22" rx="6"/>'+svgText(x,cy+47,observedName,'name')));
    } else if (gone) {
      token='<path class="fault off" d="M'+(x-12)+' '+(cy+12)+'l24 -24"/>';
    }
    return rect+svgText(x,y+(small?11:18),letters(n),small?'mini-id':'slot-id')+token;
  }).join('');
  const quiet=f.silence && f.failures;
  let link='';
  // Only the expert view shows ingress/egress. Never draw a process-to-process hop.
  if (!small && !f.silence && (f.pending || m.kind==='answer')) {
    const dest=at(f.pending ? f.pending.node : m.node);
    const py=dotY+9;
    link=(technical?'<path class="message" d="M'+x0+' '+py+' Q'+x0+' 53 '+dest+' '+(y-4)+'"/>':'')+
      '<circle class="parcel" cx="'+(technical&&f.pending?(x0+dest)/2:x0+(!technical?14:0))+'" cy="'+(technical?(f.pending?52:py):(f.pending?dotY+9:dotY))+'" r="3.5"/>';
  }
  if (!small && technical && ['savesCommit','restores','savesSnapshot','checksLeader'].includes(m.kind) && (!f.waiting || m.kind!=='checksLeader')) {
    const dest=at(m.node), fromY=y+h+3, toY=b-2;
    link += '<path class="store-path" d="M'+dest+' '+fromY+'v'+(toY-fromY)+'"/>'+
      '<circle class="parcel" cx="'+dest+'" cy="'+(m.kind==='restores'||m.kind==='checksLeader'?fromY:toY)+'" r="3.5"/>';
  }
  if (m.kind==='signal' && !small) link+=crossing(at(m.node)+34,y+19);
  const shelf='<rect class="shelf" x="'+(small?6:20)+'" y="'+b+'" width="'+(small?138:316)+'" height="'+(small?18:44)+'" rx="'+(small?4:8)+'"/>'+
    (small?'':svgText(34,b+27,'Test bucket','bucket-label'))+
    f.commits.map((v,i)=>{
      const restored=f.restored[i]?.bytes===v.bytes && i<3;
      const focus=!small && (m===v || m===f.restored[i]);
      return '<rect class="commit'+(focus?' current-commit':'')+'" x="'+((small?42:145)+i*(small?13:28))+'" y="'+(b+(small?5:11))+'" width="'+(small?8:17)+'" height="'+(small?8:22)+'" rx="2"/>'+
        (restored&&!small?'<path class="restored" d="M'+(149+i*28)+' '+(b+23)+'l3 3 6 -7"/>':'');
    }).join('')+
    (f.snapshot&&!small?'<rect class="snapshot" x="298" y="'+(b+11)+'" width="17" height="22" rx="2"/>':'');
  return '<svg class="'+(small?'mini':'drawing')+'" viewBox="0 0 '+w+' '+(small?113:275)+'" aria-hidden="true" focusable="false">'+
    '<title>'+esc(title)+'</title>'+link+
    '<circle class="client'+(quiet?' quiet':'')+'" cx="'+x0+'" cy="'+dotY+'" r="'+(small?3:5)+'"/>'+
    (quiet?crossing(x0+(small?11:16),dotY):'')+
    (small?'':svgText(x0-13,dotY+4,'Client','client-label'))+
    body+shelf+'</svg>';
}

export function caption(f, trace) {
  const m=f.current;
  if (f.waiting) return f.failures ? 'No count comes back.' : (trace.experiment==='crash'?'The old leader is killed.':'The old leader is asked to stop.');
  if (f.recovering) return 'Another process picks up the saved work.';
  if (f.phase==='after') {
    if (f.reply?.moment.what==='read') return 'The first read gets '+f.activeCount+' back.';
    if (m.kind==='exit') return 'The old process has now exited.';
    return 'The next add returns '+f.activeCount+'.';
  }
  if (m.kind==='answer') return 'The client gets '+m.count+'.';
  if (f.pending) return 'The client asks alice to add one.';
  return 'Counting with alice.';
}

export function ledger(f, trace) {
  const m=f.current, p=points(trace);
  const release=trace.moments.find(x=>x.kind==='released');
  const t0=trace.moments[p.signal].tMs;
  const ack=f.ack;
  const token=z=>z ? z.tMs+' ms · #'+mark(z) : 'not yet';
  const item=(n,value,on)=>'<li'+(on?' class="current"':'')+'><span>'+n+'</span><span>'+value+'</span></li>';
  const stages=ack ? [
    item('Save',ack.save ? ack.save.bytes+' B · '+letters(ack.save.node)+' · '+token(ack.save) : token(null),ack.save===m),
    item('Check',ack.check ? letters(ack.check.node)+' · '+token(ack.check) : token(null),ack.check===m),
    item('Answer',ack.answer ? ack.answer.count+' via '+letters(ack.answer.node)+' · '+token(ack.answer) : token(null),ack.answer===m)
  ].join('') : '';
  const mode=trace.experiment==='crash'?'The old record stays after exit, until the claim.':'Release and process exit are separate.';
  const record=f.record?('Epoch '+f.record.epoch+' · '+(f.record.node?letters(f.record.node):'unassigned')):'Not yet observed';
  const renderLog=list=>list.length?list.map(z=>z.bytes+' B').join(' / '):'None observed yet';
  const releases=release && m.tMs>=release.tMs && f.index>=trace.moments.indexOf(release) ? 'Released at '+release.tMs+' ms.' : '';
  const raw=JSON.stringify(m,null,2).replace(/"events": \[\s*([^\]]+)\]/,(_,ids)=>'"events": ['+ids.trim().replace(/\s+/g,' ')+']');
  return '<div class="detail-body"><p class="micro">Observed leader record</p><p class="record">'+record+'</p>'+
    '<p class="fine">Lease: 20 s nominal. Old expiry: '+trace.leaseExpiresMs+' ms on the recording clock ('+sec(trace.leaseExpiresMs-t0)+' after signal). '+(releases||mode)+'</p>'+
    '<p class="fine"><b>Saved commits:</b> '+renderLog(f.commits)+'<br><b>Read back:</b> '+renderLog(f.restored)+
    (f.snapshot?'<br><b>Separate snapshot:</b> '+f.snapshot.bytes+' B':'')+'<br>Observed operations, not a live key inventory.</p>'+
    (f.check?'<p class="fine"><b>Last leader-record read:</b> '+letters(f.check.node)+' · '+token(f.check)+'</p>':'')+
    (ack?'<p class="micro ack-title">'+(ack.answer?'Last add':'Current add')+' · request #'+ack.ask.events[0]+'</p><ol class="ack" aria-label="Write acknowledgement">'+stages+'</ol>':'')+
    '<p class="fine details-key">Client lines show the entry process, not necessarily the leader. A check is a bucket read of the leader record.</p>'+
    '</div><div class="raw"><p class="micro">Replay moment '+(f.index+1)+' / '+trace.moments.length+'</p>'+
    '<p class="fine">'+esc(describe(m))+'</p><pre>'+esc(raw)+'</pre></div>';
}

export function stills(trace, frames) {
  const p=points(trace), m=trace.moments;
  const framesAt=[p.three,p.fail,p.read,p.four];
  const headings=['Before the signal','Waiting','First read','Next add'];
  const text=[
    'Alice runs in '+letters(frames[p.three].running)+'. The client gets '+m[p.three].count+'.',
    sec(trace.signalToFirstAnswerMs)+' from signal to the first read that returns a count.',
    'Alice runs in '+letters(frames[p.read].running)+'. The client gets '+m[p.read].count+'.',
    'The next add returns '+m[p.four].count+'.'
  ];
  return '<section class="still-mode" data-mode="'+trace.experiment+'"><h2 class="micro">'+NAME[trace.experiment]+'</h2>'+
    '<ol class="still-grid">'+framesAt.map((i,j)=>'<li>'+picture(frames[i],trace,true)+
      '<p><b>'+headings[j]+'</b><br>'+text[j]+'</p></li>').join('')+'</ol>'+
    '<p class="fine still-coda">One more recorded add returned '+m[p.five].count+'.</p></section>';
}

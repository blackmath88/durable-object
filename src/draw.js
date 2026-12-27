import { dials } from './body.js'
const label=(x,y,t,c='')=>`<text x="${x}" y="${y}" class="${c}">${t}</text>`
const dot=(x,y,r,c='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`
const box=(x,y,w,h,r=8)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${r}" class="box"/>`
const line=(x,y,a,b)=>`<path class="wire" d="M${x} ${y} L${a} ${b}"/>`
const group=(x,y,content,c='')=>`<g transform="translate(${x} ${y})"><g class="${c}">${content}</g></g>`
function wave(on){
 return [10,23,33,16,26,13,20].map((h,i)=>`<rect x="${i*6-20}" y="${on?-h/2:-1.5}" width="4" height="${on?h:3}" rx="2" class="${on?'blue pulse':'muted'}" style="animation-delay:-${i*.19}s"/>`).join('')
}
function owner(name,value,awake=true){
 return dot(0,0,64,awake?'':'wire')+label(0,4,value,awake?'value':'muted')+
 `<rect x="-20" y="25" width="40" height="6" rx="3" class="blue"/>`+label(0,91,name,'plate')
}
const speaker=(name,on)=>box(0,0,62,82,12)+dot(0,11,19,'wire')+dot(0,-22,5)+group(0,11,wave(on))+label(0,66,name)+label(0,87,on?'playing':'silent','muted small')
function phone(s){
 const only=s.role==='Only player',on=s.cutaway.loop,strip=!s.awake
 const handset=box(0,0,46,83,10)+line(-8,-32,8,-32)+dot(0,31,2)+
 (only?wave(on):s.role==='Keyboard'?[-12,0,12].map(x=>box(x,0,10,26,2)).join(''): '<path d="M-6 -10L10 0L-6 10Z"/>')+label(0,66,s.role)
 const gear=(s.connected?line(-185,0,0,0):'')+group(-185,0,handset,s.connected?'':'leave')+
 (only?'':line(0,0,185,0)+group(185,0,speaker('Player',on||strip)))+
 (s.role==='Keyboard'&&s.connected?group(-115,-32,[-16,0,16].map(x=>dot(x,0,5,'blue')).join('')):'')
 return group(0,0,gear,strip?'leave':'')+owner('Evening set',strip?'asleep':'96 bpm',!strip)+
 (strip?'':group(0,-104,wave(on))+label(0,-128,on?'Loop running':'Silence','muted'))+
 (!strip&&!s.connected?label(-185,66,'Unplugged','muted'):'')
}
function equipment(s,action){
 const v=dials[s.name][s.settings[s.name]]
 let picture=''
 if(s.screen)picture+=line(0,-96,0,0)+group(0,-110,box(0,0,136,46)+label(0,6,v,'plate'),action==='screen'?'appear':'')
 if(s.knob)picture+=line(-185,0,0,0)+group(-185,0,dot(0,0,32,'box')+
 `<g transform="rotate(${s.settings[s.name]*70-105})">${line(0,-30,0,-13)}${dot(0,-22,3,'blue')}</g>`+label(0,60,'Knob')+label(0,81,{Radio:'station',Clock:'alarm',Synth:'filter',Departures:'train'}[s.name],'muted small'),action==='knob'?'appear':'')
 if(s.unit)picture+=line(0,0,185,0)+group(185,0,speaker('Speaker '+s.unit,s.cutaway[s.unit]!=='silent'),['A','B'].includes(action)?'appear':'')
 else if(s.last)picture+=label(178,5,'No speaker','muted')
 if(action==='turn')picture+=dot(0,0,6,'blue packet')
 if(action==='late')picture+=label(122,-23,'× A','wrong')
 if(s.pending)picture+=dot(0,0,73,'wire spin')+dot(0,73,5,'blue')
 return picture+owner(s.name,v)+ (action==='try'?label(0,-72,'No audio','wrong'):'')
}
function shutter(s){
 return line(-177,0,177,0)+group(-177,0,dot(0,0,38,'wire')+dot(0,0,s.held?24:31,'wrong')+label(0,63,s.held?'Held':'Button'))+
 owner(s.name,'#'+s.generation)+group(177,0,box(0,0,82,70)+(s.frames?'<path d="M-33 26L-14 -6L2 13L15 0L33 26Z"/>'+dot(19,-15,7,'blue'):label(0,5,'—'))+label(0,63,s.frames?'Frame 1':'No frame',s.frames&&!s.checked?'wrong':''))
}
function boundary({keys,seen,key,policy}){
 return line(-191,0,80,0)+dot(-191,0,8)+label(-191,36,'Ada')+
 (key?dot(0,0,6,'blue packet'):'')+box(-107,0,78,40)+label(-107,6,'Worker','small')+
 keys.map((k,i)=>{
 const y=i*76-114,active=key===k
 return line(-55,0,35,y)+group(35,y,dot(0,0,30)+label(0,5,policy==='room'?['K','S','Li','Lo'][i]:'S'+(i+1),'value')+
 (active?dot(0,0,34,'wire')+line(30,0,94,0):'')+label(143,5,active?seen.join(' · '):k.split('/').pop(),active?'plate':'muted'))
 }).join('')
}
export function draw(scene,s,action,caseRow,reveal){
 let marks
 if(scene==='phone')marks=phone(s)
 else if(scene==='button')marks=shutter(s)
 else if(scene==='owners')marks=boundary(s)
 else if(scene==='atlas'){
 const [,name,a,b]=caseRow
 marks=line(-164,0,164,0)+owner(name,'saved')+group(-164,0,dot(0,0,8)+label(0,45,a,'muted'))+
 group(164,0,reveal&&b==='Patch B'?owner(b,'copy'):box(0,0,72,48)+label(0,6,reveal?'✓':'?')+label(0,55,reveal?b:'Predict'),reveal?'appear':'')
 }else marks=equipment(s,action)
 return `<svg viewBox="-250 -158 500 316" aria-hidden="true">${marks}</svg>`
}

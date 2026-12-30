import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const script = readFileSync(new URL('./index.html', import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
const document = {querySelector:()=>({}), addEventListener(){}}
runInNewContext(script + '\n' + `function check(ok){if(!ok)throw Error('Failed '+JSON.stringify(s))}
for(page=0;page<5;page++){let v=view();check(v.art&&v.controls&&v.model&&!JSON.stringify(v).includes("undefined"))}
act('r+');check(s.station[0]===1);act('room');act('r-');act('r-');check(s.station.join()==='1,0')
act('sleep');check(!s.awake);act('sleep');check(s.count===0&&s.station[0]===1)
for(let [n,m,c] of [[1,100,0],[4,36,10],[25,4,25],[100,1,100]]){act('size'+n);check(town().join()===[n,m,c,28].join())}
act('place');check(town()[3]===72)
act('target');act('target');check(s.ack===0);act('connect');check(s.ack===2&&s.seen===2)
act('start');act('retry');check(s.confirmed&&s.runs===1);act('move');act('old');check(!s.done);act('finish');check(s.done&&s.runs===2);act('again');check(!s.epoch&&!s.done)`, {document})
console.log('Five experiment checks passed')

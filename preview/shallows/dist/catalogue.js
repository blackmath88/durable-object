/* Derived from design/catalogue/index.html */
(() => {

const D='https://developers.cloudflare.com/durable-objects/',EX=D+'examples/',AR=D+'best-practices/architecture-examples/#'
const o=(x,y,r,name,e={})=>({k:'o',x,y,r,name,...e}),d=(x,y,name='',side='b')=>({k:'d',x,y,r:7,name,side}),b=(x,y,name)=>({k:'b',x,y,r:26,name}),R=n=>[...Array(n).keys()]
const ring=(names,Q)=>Object.fromEntries(names.map((t,i)=>{const a=-Math.PI/2+i*2*Math.PI/names.length,y=Math.sin(a);return['p'+i,d(Math.cos(a)*Q,y*Q,t,y>.1?'b':'t')]}))
const base=(name,e={},r=64)=>({p0:d(-250,0,'You'),w:b(-125,0,'Worker'),o:o(110,0,r,name,e)}),BL=[['p0','w'],['w','o']]
const ask=(x,t,e={},k='o')=>x.send('p0',k,{t,via:'w',ms:1150,...e}),ans=(x,t,k='o')=>x.send(k,'p0',{t,via:'w',ms:1150})
const GR={ex:['Small examples','Ten pages of code, no diagrams'],tu:['The tutorial','A complete small app'],ar:['Larger designs','Six of these have a still diagram in the docs']}
const SC={
counter:{g:'ex',h:'Build a counter',s:'The hello world. One name, one number.',url:EX+'build-a-counter/',set:()=>[{...base('A',{face:{v:'0'}},50),o:o(105,-80,50,'A',{face:{v:'0'}}),q:o(105,95,40,'B',{st:'sleep',face:{v:'0'}})},BL],beats:[
 ['The Worker reads a name from the address and picks that counter.','env.COUNTERS.getByName("A")',async x=>{await ask(x,'A')}],
 ['Increment reads the number, adds one and writes it back. Nobody can slip in between.','await stub.increment()',async x=>{for(const i of R(3)){await ask(x,'+1',{save:1});x.face('o',{v:String(i+1)})}await ans(x,'3')}],
 ['Another name is another counter. It starts at zero.','env.COUNTERS.getByName("B")',async x=>{x.link('w','q');await ask(x,'+1',{save:1},'q');x.face('q',{v:'1'});await ans(x,'1','q')}]]},
memory:{g:'ex',h:'Durable Object in-memory state',s:'It remembers the last city, until it sleeps.',url:EX+'durable-object-in-memory-state/',set:()=>[{p0:d(-245,-85,'Basel','t'),p1:d(-245,85,'Tokyo'),w:b(-115,0,'Worker'),o:o(115,0,72,'A',{face:{v:'null',s:'last city'}})},[['p0','w'],['p1','w'],['w','o']]],beats:[
 ['The first visitor comes from Basel. The object keeps that in a variable.','this.location = request.cf.city',async x=>{await x.send('p0','o',{t:'Basel',via:'w',ms:1200,keep:1});x.face('o',{v:'Basel',s:'last city'});await x.send('o','p0',{t:'first!',via:'w',ms:1200})}],
 ['The next one is told where the last visitor was.','if (this.location == null) { … }',async x=>{await x.send('p1','o',{t:'Tokyo',via:'w',ms:1200,keep:1});x.face('o',{v:'Tokyo',s:'last city'});await x.send('o','p1',{t:'last: Basel',via:'w',ms:1300})}],
 ['After a quiet while the object leaves memory. The city is gone, because it was never saved.','// this.location is null again',async x=>{x.sleep('o');x.face('o',{v:'null',s:'last city'});await x.wait(1500)}]],note:'Fine for a cache. For anything you need to keep, write it to storage.'},
meta:{g:'ex',h:'Use RpcTarget class to handle Durable Object metadata',s:'Telling an object its own name.',url:EX+'reference-do-name-using-init/',set:()=>[{w:b(-160,0,'Worker'),o:o(90,0,74,'/room',{face:{v:'?',s:'who am I'}})},[['w','o']]],beats:[
 ['The Worker tells the object which name it was called by.','stub.setMetaData(id.name ?? "default")',async x=>{await x.send('w','o',{t:'you are /room'})}],
 ['The object writes that down.','ctx.storage.put("doIdentifier", …)',async x=>{await x.busy('o',500);x.save('o');x.face('o',{v:'/room',s:'saved'});await x.wait(500)}],
 ['From now on, calls don\'t have to repeat it.','computeMessage("world")',async x=>{await x.send('o','w',{t:'handle'});await x.send('w','o',{t:'world'});await x.send('o','w',{t:'hello from /room'})}]],note:'Often no longer needed. If you call the object with <code>getByName()</code> or <code>idFromName()</code>, it can read its name from <code>this.ctx.id.name</code>.'},
kv:{g:'ex',h:'Use KV within Durable Objects',s:'One clerk reads and writes the shared notice board.',url:EX+'use-kv-from-durable-objects/',set:()=>[{p0:d(-250,60,'You'),w:b(-125,60,'Worker'),o:o(100,60,62,'room 42'),kv:b(100,-130,'KV')},[...BL,['o','kv']]],beats:[
 ['The request names a room. The Worker finds the object for it.','env.YOUR_DO_CLASS.getByName(roomIdParam)',async x=>ask(x,'room 42')],
 ['The object writes to KV. All writes for this room pass through one place.','await this.env.YOUR_KV_NAMESPACE.put(…)',async x=>{await x.send('o','kv',{t:'put'})}],
 ['It reads from KV and answers.','await this.env.YOUR_KV_NAMESPACE.get(…)',async x=>{await x.send('o','kv',{t:'get'});await x.send('kv','o',{t:'value',keep:1});await ans(x,'value')}]],note:'Two slips in the TypeScript version: <code>put("some-key")</code> is missing its value, and the Worker uses <code>roomId</code> where the variable is called <code>roomIdParam</code>.'},
stream:{g:'ex',h:'Use ReadableStream with Durable Object and Workers',s:'A slow drip of numbers, and a way to stop it.',url:EX+'readable-stream/',set:()=>[{w:b(-160,0,'Worker'),o:o(110,0,68,'foo',{face:{v:'0',s:'next'}})},[['w','o']]],beats:[
 ['The Worker asks once. The object answers with a stream.','return new Response(stream)',async x=>{await x.send('w','o',{ms:700})}],
 ['A number arrives every second.','await reader.read()',async x=>{for(const i of R(6)){x.send('o','w',{t:String(i),ms:900});x.face('o',{v:String(i+1),s:'next'});await x.wait(430)}await x.wait(600)}],
 ['The Worker has enough and cancels.','reader.cancel()',async x=>{await x.send('w','o',{t:'cancel'})}],
 ['The object hears it and stops counting. No work goes to waste.','abortController.abort()',async x=>{x.face('o',{v:'off',s:'stopped'});await x.wait(700);x.sleep('o');await x.wait(500)}]],note:'The comment says it cancels after 5 messages. The loop actually collects six, from 0 to 5.'},
alarm:{g:'ex',h:'Use the Alarms API',s:'Collect for ten seconds, then send one parcel.',url:EX+'alarms-api/',set:()=>[{...Object.fromEntries(R(4).map(i=>['p'+i,d(-215,-120+i*80)])),o:o(-20,0,66,'foo',{face:{v:'0',s:'queued'}}),u:b(185,0,'Upstream')},[['o','u']]],beats:[
 ['The first request sets an alarm for ten seconds from now.','this.storage.setAlarm(Date.now() + 1000 * 10)',async x=>{await x.send('p0','o',{save:1});x.face('o',{v:'1',s:'queued'});x.S.a=x.alarm('o',5600);await x.wait(500)}],
 ['More requests join the pile. The alarm stays where it is.','await this.storage.put(this.count, await request.text())',async x=>{for(const i of R(5)){await x.send('p'+(i+1)%4,'o',{save:1,ms:420,work:90});x.face('o',{v:String(i+2),s:'queued'})}}],
 ['The alarm rings. Everything leaves in one request.','await fetch("http://example.com/some-upstream-service", …)',async x=>{await x.S.a;await x.send('o','u',{t:'6',big:1,ms:900})}],
 ['Then the pile is cleared.','await this.storage.deleteAll()',async x=>{x.empty('o');x.face('o',{v:'0',s:'queued'});await x.wait(800)}]],note:'If the parcel is sent but the object crashes before clearing, the same parcel can go out twice. The receiver should cope with that.'},
ttl:{g:'ex',h:'Durable Object Time To Live',s:'An object that tidies itself away.',url:EX+'durable-object-ttl/',set:()=>[base('foo',{disk:4},66),BL],beats:[
 ['Every request sets an alarm for one second later.','ctx.storage.setAlarm(Date.now() + this.timeToLiveMs)',async x=>{await ask(x,'');x.alarm('o',3000);await x.wait(1300)}],
 ['A new request pushes the alarm back. In use means alive.','// the new alarm replaces the old one',async x=>{for(const _ of R(2)){await ask(x,'');x.unalarm('o');x.S.a=x.alarm('o',3000);await x.wait(900)}}],
 ['Nobody comes any more. The alarm rings, and the object deletes its data.','await this.ctx.storage.deleteAll()',async x=>{await x.S.a;x.empty('o');await x.wait(800);x.sleep('o');await x.wait(700)}]],note:'Don\'t set the alarm in the constructor. It runs on every wake-up, so the end would keep moving away.'},
ws:{g:'ex',h:'Build a WebSocket server',s:'Everyone hears everyone. The object can never rest.',url:EX+'websocket-server/',set:()=>[{o:o(0,0,64,'foo',{face:{v:'0',s:'connected'}}),...ring(['You','Ben','Cleo','Dan'],170)},[]],beats:[
 ['Each visitor opens a line, and the object keeps a list in memory.','server.accept()',async x=>{for(const i of R(4)){await x.send('p'+i,'o',{ms:380,work:60,keep:1});x.link('p'+i,'o');x.face('o',{v:String(i+1),s:'connected'})}}],
 ['One message comes in. The object walks through its list and passes it on.','this.sessions.forEach((_, session) => …)',async x=>{await x.send('p0','o',{t:'hello'});await x.all(R(4).map(i=>x.send('o','p'+i,{t:'hello'})))}],
 ['Then it goes quiet. But open lines keep it in memory, and you keep paying.','// billed while any socket is open',async x=>{x.face('o',{v:'awake',s:'and billed'});x.flash('o');await x.wait(1100);x.flash('o');await x.wait(1100)}]],note:'Cloudflare recommends the next example for most cases.'},
hib:{g:'ex',h:'Build a WebSocket server with WebSocket Hibernation',s:'The same room, but it can sleep.',url:EX+'websocket-hibernation-server/',set:()=>[{o:o(0,0,64,'foo'),...ring(['You','Ben','Cleo','Dan'],170)},[]],beats:[
 ['Lines are handed to the runtime. A small note stays attached to each one.','ctx.acceptWebSocket(server)\nserver.serializeAttachment({ id })',async x=>{for(const i of R(4)){await x.send('p'+i,'o',{ms:380,work:60,keep:1});x.link('p'+i,'o')}}],
 ['It goes quiet. The object leaves memory, and nobody is cut off.','// hibernating',async x=>{x.sleep('o');await x.wait(1600)}],
 ['A ping gets its pong without waking anyone.','ctx.setWebSocketAutoResponse(…)',async x=>{await x.send('p2','o',{t:'ping',work:0});await x.send('o','p2',{t:'pong'})}],
 ['A real message wakes it. It rebuilds its list from the notes.','ctx.getWebSockets()\nws.deserializeAttachment()',async x=>{await x.send('p0','o',{t:'hello',work:700,keep:4})}],
 ['Then everyone gets the message.','async webSocketMessage(ws, message)',async x=>x.all(R(4).map(i=>x.send('o','p'+i,{t:'hello'})))]]},
test:{g:'ex',h:'Testing Durable Objects',s:'Open it, evict it, ring its alarm on demand.',url:EX+'testing-with-durable-objects/',set:()=>[{w:b(-165,0,'Your test'),o:o(85,0,84,'test-counter')},[['w','o']]],beats:[
 ['A test calls the object like anyone else and checks the answers.','const count1 = await stub.increment();\nexpect(count1).toBe(1);',async x=>{for(const i of R(3)){await x.send('w','o',{t:'+1',save:1,ms:420});await x.send('o','w',{t:String(i+1),ms:420})}}],
 ['It can also look inside, straight at the database.','await runInDurableObject(stub, …)',async x=>{x.glow('o');await x.send('o','w',{t:'3 rows'})}],
 ['Throw it out of memory on purpose. What was saved must survive.','await evictDurableObject(stub)',async x=>{x.sleep('o');await x.wait(1300);await x.send('w','o',{t:'count?'});await x.send('o','w',{t:'still 3'})}],
 ['Ring the alarm now, without waiting for it.','await runDurableObjectAlarm(stub)',async x=>{const a=x.alarm('o',900);await a;await x.send('o','w',{t:'it ran'})}]]},

seat:{g:'tu',h:'Build a seat booking app',s:'One flight, one object, no double booking.',url:D+'tutorials/build-a-seat-booking-app/',set:()=>[{o:o(0,0,92,'flight',{face:{g:[12,0]}}),p0:d(-210,-90,'Ada','t'),p1:d(-210,90,'Ben'),p2:d(210,0,'Cleo')},[['p0','o'],['p1','o'],['p2','o']]],beats:[
 ['Each flight has its own object. On first use it creates its seats.','env.FLIGHT.getByName(flightId)',async x=>{x.save('o');x.glow('o');await x.wait(900)}],
 ['Ada and Ben click the same seat at the same time.','assignSeat(seatId, name)',async x=>x.all([x.send('p0','o',{t:'3C',save:1,work:600}).then(()=>x.face('o',{g:[12,1]})),x.send('p1','o',{t:'3C',work:600})])],
 ['Checking and booking happen in one go. Ada has it, Ben is told no.','return new Response("Seat not available", { status: 400 })',async x=>x.all([x.send('o','p0',{t:'yours'}),x.send('o','p1',{t:'taken',c:'red'})])],
 ['Everyone sees the new seat map at once.','this.broadcastSeats()',async x=>x.all(R(3).map(i=>x.send('o','p'+i,{t:'map'})))]],note:'The tutorial uses 60 seats. Twelve are drawn here.'},

control:{g:'ar',h:'Separate account control from resource traffic',s:'Head office decides, the counters work.',url:AR+'control-and-data-planes',set:()=>[{a:d(-222,-115,'Admin','t'),o:o(-70,-115,48,'account:acme'),kv:b(150,-115,'KV'),p0:d(-222,110,'User'),w:b(-105,110,'Worker'),r:o(110,110,48,'account:acme:doc:7')},[['a','o'],['o','kv'],['p0','w'],['w','r'],['kv','w']]],beats:[
 ['An admin changes a setting. One object per account keeps the official version.','account:{id}',async x=>{await x.send('a','o',{t:'limit 5',save:1})}],
 ['The change is published outward.','// publish small configuration through KV',async x=>{await x.send('o','kv',{t:'limit 5'})}],
 ['Everyday requests read the published copy and go straight to their document.','account:{id}:doc:{docId}',async x=>{for(const _ of R(2)){x.send('p0','w',{ms:500});await x.send('kv','w',{ms:560});await x.send('w','r',{save:1,ms:520})}}],
 ['Head office sleeps through the rush. It can\'t become the bottleneck.','// resource traffic never waits for the account object',async x=>{x.sleep('o');for(const _ of R(5)){x.send('p0','r',{via:'w',ms:900,work:120});await x.wait(230)}await x.wait(900)}]],note:'Published copies can lag behind for a moment, so a change is not instant everywhere.'},
out:{g:'ar',h:'Fan out',s:'Fetch once, tell everyone nearby.',url:AR+'pattern-fan-out-hub',set:()=>{const n={u:b(0,-175,'Origin')};[-120,120].forEach((X,i)=>{n[i?'q':'o']=o(X,-15,50,'topic:goals:'+(i?'us':'eu'),{st:'sleep'});R(4).forEach(k=>n['v'+i+k]=d(X-75+k*50,155))});return[n,[]]},beats:[
 ['The first fan in Europe connects. Only now does the hub call the origin.','await this.ensureUpstream(topic)',async x=>{await x.send('v00','o',{ms:500});x.link('v00','o');await x.send('o','u',{ms:600});x.link('o','u')}],
 ['More fans join. The hub still has just one line to the origin.','ctx.acceptWebSocket(server)',async x=>{for(const v of ['v01','v02','v03']){await x.send(v,'o',{ms:360,work:60});x.link(v,'o')}await x.send('v10','q',{ms:360});x.link('v10','q');await x.send('q','u',{ms:420});x.link('q','u');await x.send('v12','q',{ms:360,work:60});x.link('v12','q')}],
 ['One update from the origin reaches everyone.','for (const socket of ctx.getWebSockets()) socket.send(message)',async x=>{await x.all([x.send('u','o',{t:'goal'}),x.send('u','q',{t:'goal'})]);await x.all([...R(4).map(k=>x.send('o','v0'+k)),x.send('q','v10'),x.send('q','v12')])}],
 ['When the last fan leaves, the hub hangs up.','upstream?.close()',async x=>{x.unlink('v10');await x.wait(400);x.unlink('v12');await x.wait(500);x.unlink('q','u');await x.wait(500);x.sleep('q');await x.wait(500)}]],note:'While its line to the origin is open, a hub stays in memory and can\'t hibernate.'},
in:{g:'ar',h:'Fan in',s:'Absorb the flood, pass on a calm stream.',url:AR+'pattern-ingest-buffer',set:()=>{const n={w:b(0,-105,'Worker'),o:o(-105,15,46,'stream:s1:shard:0',{face:{v:'0',s:'to send'}}),q:o(105,15,46,'stream:s1:shard:1',{face:{v:'0',s:'to send'}}),r:b(0,165,'R2')};R(8).forEach(i=>n['p'+i]=d(-196+i*56,-190));return[n,[['w','o'],['w','q'],['o','r'],['q','r']]]},beats:[
 ['A burst arrives. The Worker spreads it over the shards.','stream:{streamId}:shard:{n}',async x=>{x.S.c={o:0,q:0};x.S.a=[];await x.all(R(14).map(i=>x.wait(i*110).then(()=>0).then(()=>{const k=i%2?'q':'o';return x.send('p'+i%8,k,{via:'w',ms:850,work:60,save:1}).then(()=>{x.face(k,{v:String(++x.S.c[k]),s:'to send'});if(x.S.c[k]===1)x.S.a.push(x.alarm(k,5200))})})))}],
 ['The same event shows up twice. It is ignored.','INSERT … ON CONFLICT DO NOTHING',async x=>{await x.send('p2','o',{t:'#4',via:'w',ms:1200});x.flash('o');await x.wait(300)}],
 ['Each shard ships a batch when its alarm rings. Only then are events marked as done.','await this.env.BATCHES.put(key, JSON.stringify(batch))',async x=>{await x.all(x.S.a);await x.all(['o','q'].map(k=>x.send(k,'r',{t:'7',big:1}).then(()=>x.face(k,{v:'0',s:'to send'}))))}]],note:'If the write to R2 fails, the alarm is retried automatically. The batch keeps the same file name, so nothing is stored twice.'},
session:{g:'ar',h:'Session per Durable Object',s:'Phone, laptop and terminal watch the same job.',url:AR+'pattern-session',set:()=>[{o:o(0,0,64,'session:91',{face:{l:[.8]}}),p0:d(-205,-110,'Web','t'),p1:d(-205,0,'Phone'),p2:d(-205,110,'Terminal'),j:b(190,-90,'Job runner')},[['p0','o'],['p1','o'],['p2','o'],['o','j']]],beats:[
 ['You start a job in the terminal. The session writes it down.','getByName("session:91")',async x=>{await x.send('p2','o',{t:'fix the bug',save:1});x.face('o',{l:[.8,.5],hot:1})}],
 ['The runner does the work and streams back what happens.','// persists events, then fans them out',async x=>{await x.send('o','j',{});for(const k of [2,3]){await x.send('j','o',{t:k===2?'reading':'editing',save:1});x.face('o',{l:[.8,.5,.7,.6].slice(0,k+1),hot:k});await x.all(R(3).map(i=>x.send('o','p'+i,{ms:480})))}}],
 ['A side task gets a session of its own.','session:92',async x=>{x.add({c1:o(175,100,38,'session:92')},[['o','c1']]);await x.wait(600);await x.send('o','c1',{t:'write tests',save:1});await x.busy('c1',900);await x.send('c1','o',{t:'done',save:1})}]]},
user:{g:'ar',h:'Per-user constellation',s:'One person, several small objects.',url:AR+'pattern-per-user',set:()=>[{p0:d(-222,0,'Ada'),w:b(-125,0,'Worker'),o:o(35,-70,46,'conv:c1'),i:o(35,100,36,'user:u1:inbox',{st:'sleep',disk:2}),r:o(185,-70,46,'run:r1',{st:'sleep',face:{p:[3,0]}}),f:o(185,100,36,'user:u1:profile',{st:'sleep',disk:3})},[['p0','w'],['w','o'],['w','i'],['w','f'],['o','r']]],beats:[
 ['Ada writes in a conversation. It has an object of its own.','conv:{id}',async x=>{await x.send('p0','o',{t:'plan my trip',via:'w',ms:1300,save:1})}],
 ['The conversation starts a run for the long work.','run:{id}',async x=>{await x.send('o','r',{t:'start',save:1})}],
 ['The run takes one step per alarm, saves, and reports back.','storage.put("state", state)\nstorage.setAlarm(Date.now())',async x=>{for(const k of [1,2,3]){await x.busy('r',420);x.save('r');x.face('r',{p:[3,k]});await x.send('r','o',{t:'step '+k,ms:480,work:80});if(k<3)await x.alarm('r',700)}}],
 ['Meanwhile Ada can keep chatting. The rest of her objects sleep.','// a long run never blocks the chat',async x=>{x.sleep('r');await x.send('p0','o',{t:'by train?',via:'w',ms:1300,save:1});await x.send('o','p0',{t:'yes',via:'w',ms:1200})}]]},
load:{g:'ar',h:'Shared shards placed by load',s:'Quiet ones share. The busy one gets its own room.',url:AR+'pattern-place-by-load',set:()=>[{w:b(-10,-110,'Worker'),kv:b(180,-110,'KV: map'),o:o(-130,60,52,'shared:0'),q:o(20,60,52,'shared:1'),p0:d(-190,-190),p1:d(-120,-190),p2:d(-50,-190),h:d(70,-190,'e7','t')},[['w','o'],['w','q'],['w','kv']]],beats:[
 ['Thousands of quiet things share a few objects.','shared:{n}',async x=>{for(const i of R(6)){x.send('p'+i%3,i%2?'q':'o',{via:'w',ms:900,work:150});await x.wait(260)}await x.wait(900)}],
 ['Then e7 gets busy, and everyone sharing its object has to wait.','shardFor(entityId, SHARED_SHARDS)',async x=>{for(const i of R(16)){x.send('h','q',{via:'w',ms:800,work:330});if(i>11)x.flash('q');await x.wait(100)}await x.wait(1300)}],
 ['e7 gets an object of its own. The map in KV records it.','entity:{id}',async x=>{x.clearq('q');x.add({e:o(170,60,52,'entity:e7')},[['w','e']]);await x.wait(700);await x.send('q','e',{t:'state',save:1,big:1});await x.send('w','kv',{t:'e7 → own'})}],
 ['The Worker looks at the map first. The load is spread again.','env.PLACEMENT.get(`entity:${entityId}`)',async x=>{for(const i of R(10)){const own=i%2;x.send(own?'h':'p'+i%3,own?'e':i%4?'o':'q',{via:'w',ms:850,work:150});await x.wait(170)}await x.wait(1000)}]],note:'The move itself is the hard part. The old object has to stop or forward writes until the new one has taken over. In the docs a placement coordinator updates the map, not the Worker. That is left out here.'},
timers:{g:'ar',h:'Run background work with one alarm per object',s:'Many reminders, one alarm clock.',url:AR+'alarms-at-scale',set:()=>[{o:o(20,0,86,'shared:3',{face:{p:[4,0]}}),p0:d(-205,-120,'9:00','t'),p1:d(-205,-40,'9:05','t'),p2:d(-205,40,'9:20','t'),p3:d(-205,120,'9:30','t')},[]],beats:[
 ['Four reminders arrive. Each is written to the database first.','// persist work first, execute second',async x=>{for(const i of R(4))await x.send('p'+i,'o',{save:1,ms:420,work:110})}],
 ['An object has only one alarm. It is set for whatever is due next.','await this.ctx.storage.setAlarm(target)',async x=>{x.S.a=x.alarm('o',2600);await x.wait(400);x.sleep('o');await x.S.a}],
 ['It does what is due, then sets the alarm for the next one.','DELETE FROM timers WHERE rowid = ?',async x=>{for(const k of [1,2,3,4]){await x.busy('o',260);x.face('o',{p:[4,k]});if(k<4){const a=x.alarm('o',1000+k*250);await a}}}],
 ['Nothing left to do, so there is no alarm either.','// back off when idle',async x=>{x.sleep('o');await x.wait(1000)}]],note:'If every reminder set the alarm itself, each one would overwrite the last.'},
tenants:{g:'ar',h:'Workers for Platforms',s:'Your customers bring their own code.',url:AR+'workers-for-platforms',set:()=>[{p0:d(-228,-70,'A\'s user','t'),p1:d(-228,70,'B\'s user'),w:b(-110,0,'Dispatch'),kv:b(-110,-155,'KV: hosts'),a:b(50,-85,'A\'s Worker'),c1:b(50,85,'B\'s Worker'),o:o(190,-85,44,'doc:1'),q:o(190,85,44,'cart:9',{st:'sleep'})},[['p0','w'],['p1','w'],['w','kv'],['w','a'],['w','c1'],['a','o'],['c1','q']]],beats:[
 ['A visitor arrives. The dispatch Worker looks up whose site this is.','await env.TENANTS.get(…)',async x=>{await x.send('p0','w',{t:'a.shop',ms:520});await x.send('w','kv',{ms:420});await x.send('kv','w',{t:'A',ms:420})}],
 ['It starts customer A\'s own code, with limits.','env.DISPATCHER.get(tenant.script, {}, { limits })',async x=>{await x.send('w','o',{via:'a',save:1,ms:1100})}],
 ['Customer B has different code and different objects. They never meet.','cart:9',async x=>{await x.send('p1','w',{t:'b.shop',ms:520});await x.send('w','q',{via:'c1',save:1,ms:1100})}]]}}

/* ---------- shared look ---------- */
const $=i=>document.getElementById(i);let calm=matchMedia('(prefers-reduced-motion:reduce)').matches;const MONO='ui-monospace,SFMono-Regular,Menlo,monospace',SANS='ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif',C={}
const probe=document.createElement('i');probe.style.display='none';document.body.append(probe)
const theme=()=>{for(const k of['bg','sub','ink','inv','mid','dim','ring','soft','blue','red']){probe.style.color=`var(--${k})`;C[k]=getComputedStyle(probe).color}}
theme();new MutationObserver(theme).observe(document.documentElement,{attributes:true});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme)

/* ---------- one stage per canvas ---------- */
function Stage(cv,{loop=false,mark=()=>{}}={}){
const c=cv.getContext('2d');let W=0,H=0,S=1,now=0,N={},L=[],M=[],T=[],tok=0,crowdOn=0,crowd=0,cells=[],awake=new Map(),pulse=0
let U=1,cam=null,goal={x:0,y:0,s:1}
const X=x=>W/2+(x-cam.x)*S,Y=y=>H/2+(y-cam.y)*S,rnd=n=>Math.floor(Math.random()*n)
function frame(){let a=1e9,b=-1e9,e=1e9,g=-1e9;for(const k in N){const n=N[k];if(n.gone)continue;const t=n.t,z=(n.name||'').length,w=n.k==='o'?Math.max(t.r+12,z*4):n.k==='b'?z*4+15:Math.max(9,z*3.8),lo=n.k==='o'?t.r+12:n.k==='b'?18:n.side==='t'?20:8,hi=n.k==='o'?t.r+24:n.k==='b'?18:n.side==='b'?20:8;a=Math.min(a,t.x-w);b=Math.max(b,t.x+w);e=Math.min(e,t.y-lo);g=Math.max(g,t.y+hi)}
 const m=loop?20:Math.min(48,W*.05);goal={x:(a+b)/2,y:(e+g)/2,s:Math.min((W-2*m)/(b-a),(H-2*m)/(g-e),loop?1.05:1.75)}}
const see=()=>{S=cam.s;U=loop?.88:Math.max(1,Math.min(1.25,S/1.2))}
function put(ns,links,merge){const f=merge?N.o||{x:0,y:0}:N.o||{x:0,y:0};for(const[id,g]of Object.entries(ns)){let n=N[id];if(!n||n.k!==g.k){n=N[id]={id,k:g.k,x:merge?f.x:f.x*.6+g.x*.4,y:merge?f.y:f.y*.6+g.y*.4,r:1,a:0,flash:0,q:[],mem:0,disk:0,st:'awake'}}Object.assign(n,{t:g,name:g.name,side:g.side,gone:0,op:1,off:0});if(!merge)Object.assign(n,{q:[],job:null,al:0,tag:'',mem:g.mem||0,disk:g.disk||0,st:g.st||'awake',face:g.face,up:0});if(calm)Object.assign(n,{x:g.x,y:g.y,r:g.r,a:1,f:(g.st||'awake')==='awake'?1:0})}
 if(!merge)for(const id in N)if(!ns[id])N[id].gone=1
 const l=(links||[]).map(([a,b])=>({a,b,v:0,on:1}));if(merge)L.push(...l);else L=l;frame();if(!merge||!cam||calm){cam={...goal};see()}}
const wake=n=>{if(n.st!=='awake'){n.st='awake';n.rip=1}}
function eff(id,o){const n=N[id];if(!n)return;if(o.save){n.mem+=o.save;n.disk+=o.save}if(o.keep)n.mem+=o.keep}
function api(my,fast){const ok=()=>my===tok,P=f=>new Promise(r=>f(v=>ok()&&r(v))),G=id=>N[id]||{q:[]}
 const at=(ms,f)=>T.push({at:now+ms,f})
 return{S:{},all:a=>Promise.all(a),wait:ms=>(fast.on||calm)?Promise.resolve():P(r=>at(ms,r)),
 send(a,b,o={}){if(fast.on){if(N[b]?.k==='o')wake(N[b]);eff(b,o);return Promise.resolve()}return P(r=>{if(ok())M.push({a,b,o,p:0,c:o.c||'blue',ms:(o.ms||620)*(o.via?1:1.2)+(o.t?300:0),f(){const n=N[b];if(n)n.hit=1;if(!n||n.gone)return r();if(n.k==='o'&&o.work!==0){if(n.st==='down')return;n.q.push({w:o.work||230,f(){eff(b,o);r()}})}else{eff(b,o);r()}}})})},
 busy(id,ms){if(fast.on)return Promise.resolve();return P(r=>{const n=G(id);wake(n);n.q.push({w:ms,f:r})})},
 save(id){eff(id,{save:1})},empty(id){G(id).mem=G(id).disk=0},face(id,f){if(ok())G(id).face=f},name(id,t){G(id).name=t},tag(id,t){G(id).tag=t},glow(id){G(id).rip=1},flash(id){G(id).flash=1},clearq(id){G(id).q=[];M=[]},
 sleep(id){const n=G(id);if(ok()&&n.st==='awake'){n.st='sleep';n.mem=0}},fade(id,v=.3){G(id).op=v},
 crash(id,ms=1500){const n=G(id);n.mem=0;if(fast.on)return Promise.resolve();M=M.filter(m=>m.a!==id&&m.b!==id);n.st='down';n.q=[];n.job=null;n.flash=1;return P(r=>at(ms,()=>{wake(n);r()}))},
 alarm(id,ms){const n=G(id);if(fast.on){return Promise.resolve()}return P(r=>{n.al0=now;n.al=now+ms;n.ring=()=>{wake(n);n.rip=1;r()}})},unalarm(id){G(id).al=0},
 link(a,b){const e=L.find(l=>l.a===a&&l.b===b||l.a===b&&l.b===a);if(e)e.on=1;else L.push({a,b,v:0,on:1})},unlink(a,b){L.forEach(l=>{if((l.a===a||l.b===a)&&(!b||l.a===b||l.b===b))l.on=0})},
 add(n,l){put(n,l,1)},put(n,l){put(n,l);M=[]},crowd(v){crowdOn=v}}}

let P={id:null,i:0,play:false},fast={on:false},cur=null
function reset(id){tok++;M=[];T=[];crowdOn=0;const[n,l]=SC[id].set();put(n,l);fast={on:false};cur=api(tok,fast)}
async function play(id,i,go=true){reset(id);const my=tok,x=cur;P={id,i,play:go};mark(P);fast.on=true;for(let k=0;k<i;k++){await SC[id].beats[k][2](x);if(my!==tok)return}fast.on=false;L.forEach(l=>l.v=l.on);if(my!==tok)return
 await x.wait(i?250:700)
 for(let k=i;k<SC[id].beats.length;k++){P.i=k;mark(P);const t=now,[txt,,f]=SC[id].beats[k];await f(x);const min=1500+txt.length*42;await x.wait(Math.max(700,min-(now-t)));if(!P.play){P.end=k;break}}
 P.play=false;mark(P);if(loop&&my===tok){await x.wait(1400);play(id,0)}}

function size(){const D=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*D;cv.height=H*D;c.setTransform(D,0,0,D,0,0);if(Object.keys(N).length){frame();cam={...goal};see()}cells=[];const g=Math.max(9,Math.sqrt(W*H/1500)),nx=Math.floor(W/g),ny=Math.floor(H/g);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)cells.push([(x+.5)*W/nx,(y+.5)*H/ny]);awake.clear();}

function tick(dt){now+=dt;const e=calm?1:1-Math.exp(-dt/170);if(cam){const q=calm?1:1-Math.exp(-dt/320);cam.x+=(goal.x-cam.x)*q;cam.y+=(goal.y-cam.y)*q;cam.s+=(goal.s-cam.s)*q;see()}crowd+=(crowdOn-crowd)*(1-Math.exp(-dt/380))
 for(const t of[...T])if(now>=t.at&&T.includes(t)){T.splice(T.indexOf(t),1);t.f()}
 for(const l of L)l.v+=((l.on&&!(N[l.a]?.st==='down'&&N[l.b]?.k==='d'||N[l.b]?.st==='down'&&N[l.a]?.k==='d')?1:0)-l.v)*(1-Math.exp(-dt/220))
 for(const id in N){const n=N[id],g=n.t;n.x+=(g.x-n.x)*e;n.y+=(g.y-n.y)*e;n.r+=((n.gone?1:g.r)-n.r)*e;n.a+=((n.gone?0:n.op)-n.a)*e;n.flash=Math.max(0,n.flash-dt/650);n.hit=n.hit?Math.max(0,n.hit-dt/520):0;n.rip=n.rip?Math.max(0,n.rip-dt/900):0;n.f=(n.f??(n.st==='awake'?1:0));n.f+=((n.st==='awake'?1:0)-n.f)*(1-Math.exp(-dt/140))
  if(n.gone&&n.a<.02){delete N[id];continue}if(n.k!=='o'||n.st==='down')continue
  if(n.al&&now>=n.al){n.al=0;n.ring()}
  if(!n.job&&n.q.length){wake(n);n.job={...n.q.shift(),t:0}}
  if(n.job){n.job.t+=dt;if(n.job.t>=n.job.w){const f=n.job.f;n.job=null;f()}}}
 for(const m of[...M]){m.p+=calm?1:dt/m.ms;if(m.o.stop&&m.p>=m.o.stop){m.p=m.o.stop;if(!m.end){m.end=now+700;if(N[m.a])N[m.a].flash=1}if(now<m.end)continue}else if(m.p<1)continue;const i=M.indexOf(m);if(i>=0){M.splice(i,1);m.o.stop?m.f.call({}):m.f()}}}
const boxW=n=>{c.font='500 '+14*U+'px '+SANS;return c.measureText(n.name).width+26*U}
const rim=(n,u,v)=>n.k==='d'?Math.max(4,n.r*S*.9):n.k==='o'?n.r*S:Math.min(boxW(n)/2/Math.max(.001,Math.abs(u)),19*U/Math.max(.001,Math.abs(v)))
function route(m){const P=[m.a,...(m.o.via?[m.o.via]:[]),m.b].map(k=>N[k]);if(P.some(n=>!n))return;const G=[];let len=0;for(let i=0;i+1<P.length;i++){const a=P[i],z=P[i+1],x=X(a.x),y=Y(a.y),dx=X(z.x)-x,dy=Y(z.y)-y,D=Math.hypot(dx,dy)||1,u=dx/D,v=dy/D,ra=rim(a,u,v),rz=rim(z,u,v),from=i?0:ra-5,to=i+2===P.length?D-rz+7:D;
  G.push({x,y,u,v,ra:ra+(a.k==='o'&&v>.5?26*U:0),rz:D-rz-(z.k==='o'&&v<-.5?26*U:0),from,to,at:len,n:i?a:null});len+=Math.max(1,to-from)}return{G,len}}
function pos(m,p,rt){const q=(1-Math.cos(Math.PI*p))/2,l=q*rt.len;let g=rt.G[0];for(const e of rt.G)if(l>=e.at)g=e;const t=g.from+l-g.at;return{x:g.x+g.u*t,y:g.y+g.v*t,u:g.u,v:g.v,room:Math.min(t-g.ra,g.rz-t),in:g.n&&t<g.ra?g.n:null,g}}
const circ=(x,y,r)=>{c.beginPath();c.arc(x,y,Math.max(.1,r),0,7)}
const text=(t,x,y,col,f,al='center')=>{c.font=f;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y)}
const plate=(t,x,y,f,col)=>{c.font=f;const w=c.measureText(t).width+10;c.fillStyle=C.sub;c.beginPath();c.roundRect(x-w/2,y-9*U,w,18*U,5);c.fill();text(t,x,y+.5,col,f)}
function face(f,x,y,r,tc){if(f.v!==undefined){const z=Math.min(30,Math.max(13,r*(f.v.length>4?.34:.5)));text(f.v,x,y-(f.s?r*.1:0),tc,'600 '+z+'px '+SANS);if(f.s)text(f.s,x,y+r*.1+z*.55,tc,'400 '+Math.max(11,Math.min(14,r*.2))+'px '+SANS);if(f.b!==undefined){const w=r*.9;c.beginPath();c.roundRect(x-w/2,y+r*.56,w,5,3);c.save();c.globalAlpha*=.3;c.fillStyle=tc;c.fill();c.restore();c.beginPath();c.roundRect(x-w/2,y+r*.56,Math.max(5,w*f.b),5,3);c.fillStyle=C.blue;c.fill()}}
 const cellsOf=(n,k,sq)=>{const cols=n>5?3:n,rows=Math.ceil(n/cols),s=Math.min(16,r*.27),g=s*.38;for(let i=0;i<n;i++){const xx=x-(cols*s+(cols-1)*g)/2+(i%cols)*(s+g),yy=y-(rows*s+(rows-1)*g)/2+Math.floor(i/cols)*(s+g);c.beginPath();c.roundRect(xx,yy,s,s,sq);if(i<k){c.fillStyle=C.blue;c.fill()}else{c.strokeStyle=tc;c.lineWidth=1.2;c.save();c.globalAlpha*=.55;c.stroke();c.restore()}}}
 if(f.g)cellsOf(f.g[0],f.g[1],3)
 if(f.e){const[n,k]=f.e,s=Math.min(20,r*.32),h=s*.7,g=s*.35;for(let i=0;i<n;i++){const xx=x-(3*s+2*g)/2+(i%3)*(s+g),yy=y-(2*h+g)/2+Math.floor(i/3)*(h+g);c.beginPath();c.roundRect(xx,yy,s,h,2);c.strokeStyle=tc;c.lineWidth=1.2;c.save();if(i>=k)c.globalAlpha*=.3;c.stroke();if(i<k){c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+s/2,yy+h*.55);c.lineTo(xx+s,yy);c.stroke()}c.restore()}}
 if(f.p){const[n,k]=f.p,w=r*1.2,gap=w/(n-1);c.strokeStyle=tc;c.lineWidth=1.5;c.save();c.globalAlpha*=.4;c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x+w/2,y);c.stroke();c.restore();for(let i=0;i<n;i++){circ(x-w/2+i*gap,y,Math.max(4,r*.085));c.fillStyle=n?C[tc===C.inv?'ink':'sub']:tc;c.fill();if(i<k){c.fillStyle=C.blue;c.fill()}else{c.strokeStyle=tc;c.lineWidth=1.3;c.stroke()}}}
 if(f.l){const g=Math.min(15,r*.24);f.l.forEach((v,i)=>{c.beginPath();c.roundRect(x-r*.55,y+(i-(f.l.length-1)/2)*g-2,r*1.1*v,4,2);c.fillStyle=i===f.hot?C.blue:tc;c.save();if(i!==f.hot)c.globalAlpha*=.75;c.fill();c.restore()})}}
function draw(){c.clearRect(0,0,W,H)
 if(crowd>.02){if(crowdOn&&!calm&&now>pulse){pulse=now+70;awake.set(rnd(cells.length),now)}for(const[i,t]of awake)if(now-t>2600)awake.delete(i);c.lineWidth=1;cells.forEach(([x,y],i)=>{const D=Math.hypot(x-W/2,y-H/2)/Math.hypot(W/2,H/2),k=Math.max(0,Math.min(1,crowd*1.8-D*.8));if(k<.02)return;const w=awake.get(i),v=w===undefined?0:Math.min(1,(now-w)/120)*Math.min(1,(2600-now+w)/900);c.globalAlpha=k;circ(x,y,Math.min(4.6,Math.max(2,W/200)*(.86+v*.75)));if(v>.02){c.globalAlpha=k*v;c.fillStyle=C.ink;c.fill();c.globalAlpha=k*(1-v)}c.strokeStyle=C.ring;c.stroke()})}

 for(const l of L){const p=N[l.a],q=N[l.b];if(!p||!q)continue;let al=l.v*Math.min(p.a,q.a),col=C.ring;c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(X(p.x),Y(p.y));c.lineTo(X(q.x),Y(q.y));c.stroke()}
 const late=[];for(const m of M){const rt=route(m);if(!rt)continue;const p=pos(m,Math.min(1,m.p),rt),col=C[m.c];if(p.in)p.in.hit=1
  const back=pos(m,Math.max(0,m.p-.085),rt),sz=(m.o.big?17:11.5)*U,bh=23*U;let w=sz,h=sz,ta=0
  if(m.o.t){const f='600 '+13*U+'px '+SANS;c.font=f;const full=c.measureText(m.o.t).width+18*U,au=Math.abs(p.u),av=Math.abs(p.v),fit=g=>(g.rz-g.ra)/2>Math.abs(g.u)*full/2+Math.abs(g.v)*bh/2+4,can=rt.G.some(fit)
   if(can&&fit(p.g)){const mx=au<.12?(p.room>bh*.6?full:sz):(p.room-av*bh/2)/au*2;w=Math.max(sz,Math.min(full,mx));const k=(w-sz)/(full-sz);h=sz+(bh-sz)*Math.min(1,k*2.2);ta=Math.max(0,Math.min(1,(k-.45)/.35))}
   else if(!can)late.push([m.o.t,p,f,col,Math.min(1,Math.sin(Math.PI*Math.min(1,m.p))*2.2)]);
   if(ta)late.push([m.o.t,p,f,null,ta])}
  const tl=1-Math.min(1,(w-sz)/20);if(tl>.02&&!calm){const st=back.g===p.g?back:{x:p.g.x+p.g.u*p.g.from,y:p.g.y+p.g.v*p.g.from};if(Math.hypot(st.x-p.x,st.y-p.y)>1){const gr=c.createLinearGradient(st.x,st.y,p.x,p.y);gr.addColorStop(0,col.replace('rgb(','rgba(').replace(')',', 0)'));gr.addColorStop(1,col);c.globalAlpha=.4*tl;c.strokeStyle=gr;c.lineWidth=sz*.62;c.lineCap='round';c.beginPath();c.moveTo(st.x,st.y);c.lineTo(p.x,p.y);c.stroke()}}
  c.globalAlpha=1;c.beginPath();c.roundRect(p.x-w/2,p.y-h/2,w,h,h/2);c.fillStyle=col;c.fill()
  if(ta){c.save();c.clip();c.globalAlpha=ta;text(m.o.t,p.x,p.y+.5,'#fff','600 '+13*U+'px '+SANS);c.restore()}}
 for(const id in N){const n=N[id],x=X(n.x),y=Y(n.y),r=n.r*S*(n.k==='o'&&n.hit?1+.045*Math.sin(n.hit*Math.PI)*n.hit:1);c.globalAlpha=n.a
  if(n.k==='d'){const q=Math.max(4,r*.9);circ(x,y,q);c.fillStyle=C.mid;c.fill();const t=n.tag||n.name;if(t){const O={t:[0,-q-12*U],b:[0,q+12*U],l:[0,q+12*U],r:[0,q+12*U]}[n.side||'b'];plate(t,x+O[0]*1,y+O[1]*1,'500 '+13*U+'px '+SANS,C.mid)}continue}
  if(n.k==='b'){const f='500 '+14*U+'px '+SANS,w=boxW(n),hh=19*U;c.beginPath();c.roundRect(x-w/2,y-hh,w,hh*2,10*U);c.fillStyle=C.bg;c.fill();c.lineWidth=1;c.strokeStyle=C.ring;c.stroke();const k=n.flash||n.hit;if(k){c.globalAlpha=n.a*Math.min(1,k*1.4);c.lineWidth=1.75;c.strokeStyle=n.flash?C.red:C.blue;c.stroke();c.globalAlpha=n.a}text(n.name,x,y+.5,C.ink,f);continue}
  if(n.k==='n'){circ(x,y,r);c.fillStyle=C.inv;c.fill();if(n.flash){c.strokeStyle=C.red;c.lineWidth=3*n.flash+1;c.stroke()}if(n.name&&r>20){text(n.name,x,y-(n.tag?8:0),C.ink,'500 13px '+MONO);if(n.tag)text(n.tag,x,y+10,C.blue,'500 13px '+SANS)}continue}
  if(n.rip){circ(x,y,r+(1-n.rip)*32);c.globalAlpha=n.a*n.rip*.4;c.strokeStyle=C.ink;c.lineWidth=1.5;c.stroke();c.globalAlpha=n.a}
  const cx=x+(n.st==='down'&&!calm?Math.sin(now/18)*3*n.flash:0),dn=n.st==='down';circ(cx,y,r);c.fillStyle=C.sub;c.fill();c.globalAlpha=n.a*n.f;c.fillStyle=C.ink;c.fill();c.globalAlpha=n.a*(1-n.f*.999);c.strokeStyle=dn?C.red:C.ring;c.lineWidth=1.5;c.setLineDash(dn?[5,5]:[]);c.stroke();c.setLineDash([]);c.globalAlpha=n.a
  if(n.flash&&!dn){circ(cx,y,r+3);c.globalAlpha=n.a*n.flash;c.strokeStyle=C.red;c.lineWidth=3;c.stroke();c.globalAlpha=n.a}
  if(n.job&&r>10){c.beginPath();c.arc(cx,y,r+5,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,n.job.t/n.job.w));c.strokeStyle=C.blue;c.lineWidth=3;c.lineCap='round';c.stroke()}
  if(n.al){const p=(now-n.al0)/(n.al-n.al0),a=-Math.PI/2+Math.PI*2*p;circ(cx,y,r+12);c.strokeStyle=C.soft;c.lineWidth=3;c.stroke();c.beginPath();c.arc(cx,y,r+12,-Math.PI/2,a);c.strokeStyle=C.ink;c.lineCap='round';c.stroke();circ(cx+Math.cos(a)*(r+12),y+Math.sin(a)*(r+12),4.5);c.fillStyle=C.ink;c.fill()}
  const qr=r+(n.al?26:19);n.q.forEach((_,i)=>{const Q=qr+Math.floor(i/26)*12,a=-Math.PI/2+i*(13/Q)+(calm?0:now/2600);circ(cx+Math.cos(a)*Q,y+Math.sin(a)*Q,4.2);c.fillStyle=C.blue;c.fill()})
  if(r<13)continue;const tc=n.f>.5?C.inv:C.mid
  if(!dn){if(n.face)face(n.face,cx,y,r,tc);else if(n.st==='sleep'&&r>26&&!n.disk&&!(r>60&&n.t.r>55))text('asleep',cx,y,tc,'400 13px '+SANS)
   const big=r>60&&n.t.r>55&&!n.face&&!N.i&&Object.values(N).filter(q=>q.k==='o'&&!q.gone).length===1,pips=(v,yy,col,t)=>{const m=Math.min(v,6),w=m*8-2;if(big){text(t,cx-10,yy,tc,'400 14px '+SANS,'right');if(!v)text('empty',cx+2,yy,tc,'400 14px '+SANS,'left')}const x0=big?cx+2:cx-w/2;for(let i=0;i<m;i++){c.beginPath();c.roundRect(x0+i*8,yy-4,5.5,8,1.5);c.fillStyle=col;c.fill()}}
   if(big){pips(n.mem,y-13,tc,'Memory');pips(n.disk,y+13,C.blue,'Disk')}else if(r>24){if(!n.face?.b){if(n.mem&&n.f>.5)pips(n.mem,y-r*.68,tc);if(n.disk)pips(n.disk,y+r*.7,C.blue)}}}
  else if(r>28)text('crashed',cx,y,C.red,'400 13px '+SANS)
  if(n.name)plate(n.name,cx,y+r+(n.al?13:n.q.length?17:2)+14*U,'500 '+13*U+'px '+MONO,C.ink)}
 for(const[t,p,f,col,a]of late)if(col){c.font=f;const w=c.measureText(t).width+10,ox=Math.abs(p.v)>.7?w/2+12:0,oy=ox?0:-20*U,cx=Math.max(w/2+4,Math.min(W-w/2-4,p.x+ox));c.globalAlpha=a;c.fillStyle=C.sub;c.beginPath();c.roundRect(cx-w/2,p.y+oy-10*U,w,20*U,6);c.fill();text(t,cx,p.y+oy+.5,col,f)}
 c.globalAlpha=1}

const ro=new ResizeObserver(()=>{size();draw()});ro.observe(cv);size()
return{play,tick,draw,get P(){return P},pause(){P.play=false},stop(){tok++;M=[];T=[]}}}



/* ---------- scoped gallery & single-router integration ---------- */
const ids = Object.keys(SC);
const cards = new Map();
const seen = new Set();
let open = null;
let paused = calm;

$('cat-grid').innerHTML = Object.entries(GR).map(([g, [t, p]]) =>
  `<div class="sec"><h3>${t}</h3><p>${p}</p></div><div class="grid">${
    ids.filter(i => SC[i].g === g).map(i =>
      `<button type="button" class="card" data-id="${i}"><canvas aria-hidden="true"></canvas><b>${SC[i].h}</b><span>${SC[i].s}</span></button>`
    ).join('')
  }</div>`
).join('');

// Still pictures: run the last step to its end at once, without showing movement.
async function settle(s, id, i = SC[id].beats.length - 1) {
  s.play(id, i, false);
  for (let k = 0; k < 400; k++) {
    s.tick(50);
    for (let j = 0; j < 8; j++) await null;
  }
  s.draw();
}

const io = new IntersectionObserver(es => es.forEach(e => {
  const id = e.target.dataset.id;
  if (e.isIntersecting) {
    if (!cards.has(id)) {
      const s = Stage(e.target.firstElementChild, { loop: true });
      cards.set(id, s);
      if (calm) settle(s, id);
      else s.play(id, 0);
    }
    seen.add(id);
    ensureRaf();
  } else {
    seen.delete(id);
  }
}), { rootMargin: '60px' });

document.querySelectorAll('#cat-grid .card').forEach(e => {
  io.observe(e);
  e.onclick = () => {
    if (window.__shallowsRouter) window.__shallowsRouter.open(e.dataset.id);
  };
});

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const big = Stage($('cat-cv'), {
  mark(P) {
    const B = [...document.querySelectorAll('#cat-beats button')];
    if (!B.length) return;
    B.forEach((e, k) => {
      e.className = k < P.i ? 'done' : '';
      k === P.i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current');
    });
    const pp = $('cat-pp');
    if (pp) pp.textContent = P.play ? 'Pause after this' : P.i >= B.length - 1 ? 'Play again' : 'Continue';
    const q = B[P.i].getBoundingClientRect();
    const r = $('cat-side').getBoundingClientRect();
    if (q.bottom > r.bottom - 6 || q.top < r.top) {
      $('cat-side').scrollBy({
        top: q.bottom > r.bottom ? q.bottom - r.bottom + 16 : q.top - r.top - 16,
        behavior: calm ? 'auto' : 'smooth'
      });
    }
  }
});

function openExample(id) {
  if (!SC[id]) return false;
  open = id;
  const s = SC[id];
  const nx = ids[(ids.indexOf(id) + 1) % ids.length];
  $('cat-view').className = 'on';
  $('cat-side').innerHTML =
    `<h2 tabindex="-1">${s.h}</h2>` +
    `<p style="color:var(--mid);margin-top:8px">${s.s}</p>` +
    `<div id="cat-beats">${s.beats.map((b, i) =>
      `<button type="button" data-b="${i}">${b[0]}<code>${esc(b[1]).replace(/\n/g, '<br>')}</code></button>`
    ).join('')}</div>` +
    `<div class="row"><button type="button" class="btn p" id="cat-pp">Play again</button><a class="btn" href="${s.url}" target="_blank" rel="noopener">Read the original</a></div>` +
    (s.note ? `<div id="cat-note">${s.note}</div>` : '');
  $('cat-side').scrollTop = 0;
  $('cat-next').textContent = 'Next example';
  $('cat-next').onclick = () => {
    if (window.__shallowsRouter) window.__shallowsRouter.navigate(nx);
  };
  $('cat-cv').setAttribute('aria-label', s.h + '. ' + s.beats.map(b => b[0]).join(' '));
  $('cat-side').firstElementChild.focus({ preventScroll: true });
  if (calm) settle(big, id);
  else big.play(id, 0);
  ensureRaf();
  return true;
}

function closeExample() {
  if (!open) return null;
  const prevId = open;
  open = null;
  $('cat-view').className = '';
  big.stop();
  ensureRaf();
  return document.querySelector(`#cat-grid [data-id="${prevId}"]`);
}

function nextExample() {
  if (!open) return null;
  return ids[(ids.indexOf(open) + 1) % ids.length];
}

$('cat-side').onclick = e => {
  const t = e.target.closest('button');
  if (!t || !open) return;
  if (t.dataset.b !== undefined) {
    if (calm) settle(big, open, +t.dataset.b);
    else big.play(open, +t.dataset.b);
    ensureRaf();
  } else if (big.P.play) {
    big.pause();
    t.textContent = 'Continue';
  } else {
    const i = big.P.i >= SC[open].beats.length - 1 ? 0 : big.P.i + 1;
    if (calm) settle(big, open, i);
    else big.play(open, i);
    ensureRaf();
  }
};

$('cat-back').onclick = () => {
  if (window.__shallowsRouter) window.__shallowsRouter.close();
};

const live = () => open ? [big] : [...seen].map(i => cards.get(i)).filter(Boolean);

// Pause belongs to the page. Someone who opens an example has asked to see it.
const still = () => document.hidden || calm || (paused && !open);
let rafId = 0;
let last = performance.now();

function frameLoop(t) {
  rafId = 0;
  if (still()) return;
  const stages = live();
  if (!stages.length) return;
  const dt = Math.min(50, Math.max(0, t - last));
  last = t;
  for (const s of stages) {
    s.tick(dt);
    s.draw();
  }
  rafId = requestAnimationFrame(frameLoop);
}

function ensureRaf() {
  if (still()) {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    return;
  }
  if (!rafId && live().length) {
    last = performance.now();
    rafId = requestAnimationFrame(frameLoop);
  }
}

document.addEventListener('visibilitychange', ensureRaf);

function setPaused(p) {
  paused = Boolean(p);
  ensureRaf();
}

function setReducedMotion(reduce) {
  calm = Boolean(reduce);
  if (calm) {
    for (const [id, s] of cards) settle(s, id);
    if (open) settle(big, open);
  } else {
    for (const [id, s] of cards) s.play(id, 0);
    if (open) big.play(open, 0);
  }
  paused = calm;
  ensureRaf();
}

window.__shallowsCatalogue = {
  hasExample: id => Boolean(SC[id]),
  getIds: () => [...ids],
  getOpen: () => open,
  openExample,
  closeExample,
  nextExample,
  setPaused,
  setReducedMotion,
  getBigStage: () => big,
};

})();

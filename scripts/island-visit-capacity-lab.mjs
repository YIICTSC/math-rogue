import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {monitorEventLoopDelay,performance as wall} from 'node:perf_hooks';
import {build} from 'esbuild';
import WebSocket from 'ws';

/* Test-only in-memory compiler overlay. No Vite flag, build setting,
 * shipped config, optional production capacity, or file mutation is added. */
const seats=Number(process.env.ISLAND_TEST_SEATS);
assert([4,12].includes(seats),'Choose separate normal-control or isolated compile-only capacity job');
const wire=resolve('src/mini-games/gakuro-island/islandVisitWire.ts');
const exact=await readFile(wire,'utf8'),literal='export const VISIT_MAX_PLAYERS=4 as const;';
assert.equal(exact.split(literal).length,2);
let substitutions=0;
const plugin={name:'test-only-capacity-literal',setup(b){
 b.onLoad({filter:/islandVisitWire\.ts$/},({path})=>{
  if(path!==wire)return;
  substitutions++;
  return {loader:'ts',resolveDir:resolve(wire,'..'),contents:exact.replace(literal,'export const VISIT_MAX_PLAYERS=12 as const;')};
 });
}};
const {outputFiles:[bundle]}=await build({
 stdin:{contents:"export * from './server/islandVisitLoopback'; export * from './src/mini-games/gakuro-island/islandVisitWire';",resolveDir:process.cwd()},
 bundle:true,write:false,format:'cjs',platform:'node',external:['ws'],plugins:seats===12?[plugin]:[],
});
assert.equal(substitutions,seats===12?1:0);
const box={exports:{}};
new Function('require','module','exports',bundle.text)(createRequire(import.meta.url),box,box.exports);
const {startIslandVisitLoopback,decodeIslandVisitServer,VISIT_MAX_PLAYERS,VISIT_REJOIN_MS,VISIT_PACKET_LIMIT}=box.exports;
assert.equal(VISIT_MAX_PLAYERS,seats);
assert.equal(VISIT_REJOIN_MS,45000);
const origin='http://127.0.0.1:42981';
const map={version:1,access:'view-only',width:7,height:5,terrain:Array.from({length:35},(_,i)=>['grass','path','sand','plaza','bridge'][i%5])};
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const sample=(label,fn)=>async()=>{const start=wall.now();const out=await fn();metrics[label]=Math.round((wall.now()-start)*10)/10;return out;};
const metrics={}, packetKinds=new Set();
let packets=0,totalBytes=0,maxBytes=0,activeGuests=[];
const lag=monitorEventLoopDelay({resolution:10});lag.enable();
const all=[];
const service=await startIslandVisitLoopback({enabled:true,origin});
assert.equal(new URL(service.url).hostname,'127.0.0.1');
const nth=async(read,description,timeout=8000)=>{
 const limit=wall.now()+timeout;
 while(wall.now()<limit){const x=read();if(x)return x;await sleep(3);}
 throw Error('Timed out: '+description);
};
async function peer(){
 const ws=new WebSocket(service.url,{origin}),history=[];
 let closed=false,issue;
 ws.on('message',(raw,binary)=>{
  try{
   assert(!binary);
   const json=JSON.parse(raw.toString()),p=decodeIslandVisitServer(json);
   assert(p,'server sent an invalid frame');
   assert.deepEqual(p,json);
   assert(new Set(['session','roster','waiting','denied','view','paused','closed']).has(p.type),'unexpected activity packet');
   if(p.type==='view')assert.deepEqual(p,{type:'view',map});
   if(p.type==='roster')assert(p.guests.every(x=>Object.keys(x).sort().join(',')==='approved,connected,seat'));
   packets++;totalBytes+=raw.length;maxBytes=Math.max(maxBytes,raw.length);
   packetKinds.add(p.type);
   history.push(p);
  }catch(e){issue=e;}
 });
 ws.on('close',()=>{closed=true;});
 ws.on('error',e=>{issue=e;});
 const c={ws,history,send:(type,extra={})=>ws.send(JSON.stringify({type,...extra})),
  take:(type,where=()=>true,from=0,timeout)=>nth(()=>{
   if(issue)throw issue;
   return history.find((p,i)=>i>=from&&p.type===type&&where(p));
  },type,timeout),
  closed:(timeout)=>nth(()=>{if(issue)throw issue;return closed;},'socket closed',timeout),
  check:()=>{if(issue)throw issue;},
 };
 all.push(c);
 await nth(()=>{if(issue)throw issue;return ws.readyState===WebSocket.OPEN;},'connect');
 return c;
}
const session=async(p,role,code)=>{
 const s=await p.take('session');
 assert.equal(s.role,role);assert.equal(s.maxPlayers,seats);if(code)assert.equal(s.code,code);
 return s;
};
const close=async(p)=>{p.ws.close(1000);await p.closed();};
const confirmed=(p,code)=>{p.send('request',{code});return session(p,'guest',code);};
const allViews=async(group,positions)=>Promise.all(group.map((p,i)=>p.take('view',undefined,positions[i])));
try {
 let host=await peer();host.send('open',{confirmed:true,map});
 let hSession=await session(host,'host');
 const code=hSession.code;
 await host.take('roster',p=>p.guests.length===0);
 await sample('joinAll',async()=>{
  activeGuests=await Promise.all(Array.from({length:seats-1},peer));
  await Promise.all(activeGuests.map(async p=>{p.session=await confirmed(p,code);await p.take('waiting');assert(!p.history.some(x=>x.type==='view'));}));
 })();
 const full=await host.take('roster',p=>p.guests.length===seats-1);
 assert(full.guests.every(p=>!p.approved&&p.connected));
 assert.deepEqual(full.guests.map(g=>g.seat),Array.from({length:seats-1},(_,i)=>i+1));
 const excess=await peer();
 excess.send('request',{code});await excess.take('denied');await excess.closed();
 assert(excess.history.every(p=>p.type==='denied'));
 await sample('approveAll',async()=>{
  const cursors=activeGuests.map(p=>p.history.length),before=host.history.length;
  for(const g of full.guests)host.send('approve',{seat:g.seat});
  await allViews(activeGuests,cursors);
  await host.take('roster',p=>p.guests.length===seats-1&&p.guests.every(g=>g.approved&&g.connected),before);
 })();
 const reconnectCount=Math.ceil(activeGuests.length/2);
 let known=host.history.length;
 await Promise.all(activeGuests.slice(0,reconnectCount).map(close));
 await host.take('roster',p=>p.guests.length===seats-1&&p.guests.filter(g=>!g.connected).length===reconnectCount,known);
 // Reserved seats are not claimable while unrelated guests reconnect.
 const held=await peer();held.send('request',{code});await held.take('denied');await held.closed();
 assert(held.history.every(p=>p.type==='denied'));
 await sample('resumeGuestGroup',async()=>{
  known=host.history.length;
  const again=await Promise.all(activeGuests.slice(0,reconnectCount).map(async old=>{
   const p=await peer();p.send('resume',{code,token:old.session.token});
   p.session=await session(p,'guest',code);assert.notEqual(p.session.token,old.session.token);
   await p.take('view');return p;
  }));
  activeGuests=[...again,...activeGuests.slice(reconnectCount)];
  await host.take('roster',p=>p.guests.length===seats-1&&p.guests.every(g=>g.approved&&g.connected),known);
 })();
 await sample('vacateAndFill',async()=>{
  known=host.history.length;
  const leaving=activeGuests.pop(),before=leaving.history.length;
  leaving.send('leave');await leaving.take('closed',undefined,before);await leaving.closed();
  const vacant=await host.take('roster',p=>p.guests.length===seats-2,known);
  assert(vacant.guests.every(g=>g.approved&&g.connected));
  const replacement=await peer();
  replacement.session=await confirmed(replacement,code);await replacement.take('waiting');
  assert(!replacement.history.some(p=>p.type==='view'));
  const pending=await host.take('roster',p=>p.guests.length===seats-1&&p.guests.filter(g=>!g.approved).length===1,known);
  const next=pending.guests.find(g=>!g.approved);
  assert.equal(next.seat,seats);
  host.send('approve',{seat:next.seat});await replacement.take('view');
  activeGuests.push(replacement);
 })();
 await sample('hostPauseResumeFanout',async()=>{
  const before=activeGuests.map(p=>p.history.length);
  await close(host);
  await Promise.all(activeGuests.map((p,i)=>p.take('paused',undefined,before[i])));
  const cursors=activeGuests.map(p=>p.history.length);
  host=await peer();host.send('resume',{code,token:hSession.token});
  const s=await session(host,'host',code);assert.notEqual(s.token,hSession.token);hSession=s;
  await allViews(activeGuests,cursors);
  await host.take('roster',p=>p.guests.length===seats-1&&p.guests.every(g=>g.connected&&g.approved));
 })();
 await sample('realHostGraceThenCloses',async()=>{
  const start=wall.now(),before=activeGuests.map(p=>p.history.length);
  await close(host);
  await Promise.all(activeGuests.map((p,i)=>p.take('paused',undefined,before[i])));
  await Promise.all(activeGuests.map((p,i)=>p.take('closed',undefined,before[i],VISIT_REJOIN_MS+6000)));
  await Promise.all(activeGuests.map(p=>p.closed()));
  assert(wall.now()-start>=VISIT_REJOIN_MS-20,'real grace period was shortened');
  const expired=await peer();expired.send('request',{code});await expired.take('denied');assert(expired.history.every(p=>p.type==='denied'));
 })();
 assert(maxBytes<VISIT_PACKET_LIMIT);
 for(const p of all)p.check();
 assert.equal(await readFile(wire,'utf8'),exact);
 console.log('ISLAND_CAPACITY_PROOF '+JSON.stringify({seats,guests:seats-1,positiveOnly:true,maxConcurrentMemberCount:seats,loopbackOnly:true,unchangedProductLiteral:true,
  realGraceMs:VISIT_REJOIN_MS,metrics,packetKinds:[...packetKinds].sort(),packets,totalBytes,maxBytes,
  eventLoopDelayP95Ms:Math.round(lag.percentile(95)/100000)/10,eventLoopDelayMaxMs:Math.round(lag.max/100000)/10,
  tested:'one synthetic terrain-only room / one localhost Node ws server / parallel legitimate member transitions'}));
}finally{lag.disable();await service.close();}

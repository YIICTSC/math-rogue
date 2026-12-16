import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import WebSocket from 'ws';

const {outputFiles:[bundle]}=await build({stdin:{contents:
 "export * from './server/islandVisitLoopback'; export * from './src/mini-games/gakuro-island/islandVisitWire';",
 resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const box={exports:{}};
new Function('require','module','exports',bundle.text)(createRequire(import.meta.url),box,box.exports);
const {startIslandVisitLoopback,decodeIslandVisitClient,decodeIslandVisitServer}=box.exports;
const origin='http://127.0.0.1:42981',at=9000;
const map={version:1,access:'view-only',width:7,height:5,terrain:Array.from({length:35},(_,i)=>['grass','path','sand','plaza','bridge'][i%5])};
const patch=(type,extra={})=>({type,...extra});
assert.equal(decodeIslandVisitClient(patch('coop-observe',{checkpoint:2,x:4,z:2})),null);
assert.equal(decodeIslandVisitClient(patch('coop-join',{name:'another player'})),null);
assert.equal(decodeIslandVisitClient(patch('coop-start',{privateData:{}})),null);
assert.equal(decodeIslandVisitServer({type:'coop-progress',complete:true,checkpoints:[]}),null);

const waitFor=async (read,reason)=>{
 const until=Date.now()+7000;
 while(Date.now()<until){const result=read();if(result)return result;await new Promise(ok=>setTimeout(ok,5));}
 throw new Error('Did not receive '+reason);
};
for(const flag of [false,true]){
 let now=at;
 const service=await startIslandVisitLoopback({enabled:true,origin,now:()=>now,...(flag?{cooperativeEnabled:true}:{})});
 const clients=[];
 async function peer(label){
  const ws=new WebSocket('ws://127.0.0.1:'+service.port+'/island-visit-loopback',{origin});
  const packets=[];
  ws.on('message',raw=>{const decoded=decodeIslandVisitServer(JSON.parse(raw.toString()));assert(decoded,'uncanonical wire: '+raw.toString());packets.push(decoded);});
  clients.push(ws);
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  return {ws,packets,label,send:item=>ws.send(JSON.stringify(item)),
   take:(type,where=()=>true)=>waitFor(()=>{
    const at=packets.findIndex(p=>p.type===type&&where(p));
    return at<0?null:packets.splice(at,1)[0];
   },label+' '+type),coop:()=>packets.filter(p=>p.type.startsWith('coop-'))};
 }
 try{
  const host=await peer('host');
  host.send(patch('open',{confirmed:true,map}));
  const hostSession=await host.take('session'); await host.take('roster');
  const add=async label=>{
   const g=await peer(label);g.send(patch('request',{code:hostSession.code}));
   g.session=await g.take('session');await g.take('waiting');
   return g;
  };
  const first=await add('first'),second=await add('second'),pending=await add('pending');
  host.send(patch('approve',{seat:1}));await first.take('view');
  host.send(patch('approve',{seat:2}));await second.take('view');
  assert.equal(host.coop().length+first.coop().length+second.coop().length+pending.coop().length,0,'normal visit has no exercise data or packets');
  first.send(patch('coop-start'));
  first.send(patch('coop-join'));
  host.send(patch('coop-start'));
  if(!flag){
   // Legacy flow/approval remains operational even if an exercise command reached the default-off service.
   host.send(patch('approve',{seat:3}));await pending.take('view');
   assert.equal(host.coop().length+first.coop().length+second.coop().length+pending.coop().length,0);
   continue;
  }
  const zero=await host.take('coop-progress');
  assert.equal(zero.complete,false);
  assert(zero.checkpoints.every(p=>p.observedCount===0));
  assert.deepEqual(await first.take('coop-status'),{type:'coop-status',status:'offered'});
  assert.deepEqual(await second.take('coop-status'),{type:'coop-status',status:'offered'});
  assert.equal(pending.coop().length,0);
  first.send(patch('coop-join'));
  await first.take('coop-progress');await second.take('coop-status');
  assert.equal(pending.coop().length,0);
  second.send(patch('coop-observe',{checkpoint:1}));
  pending.send(patch('coop-join'));pending.send(patch('coop-observe',{checkpoint:1}));
  first.send(patch('coop-observe',{checkpoint:1}));
  const single=await first.take('coop-progress',p=>p.checkpoints[0].observedCount===1);
  assert.equal(single.checkpoints[0].done,false);
  first.send(patch('coop-observe',{checkpoint:1}));
  await second.take('coop-status');
  assert.equal(second.packets.filter(p=>p.type==='coop-progress').length,0,'did not join: only offer, no landmarks or progress');
  assert.equal(pending.coop().length,0,'did not gain approval: no offer, landmarks, or progress');
  second.send(patch('coop-join'));await second.take('coop-progress',p=>p.checkpoints[0].observedCount===1);
  second.send(patch('coop-observe',{checkpoint:1}));await first.take('coop-progress',p=>p.checkpoints[0].done);
  for(const {id} of zero.checkpoints.slice(1)){
   first.send(patch('coop-observe',{checkpoint:id}));second.send(patch('coop-observe',{checkpoint:id}));
   await second.take('coop-progress',p=>p.checkpoints[id-1].done);
  }
  const complete=await host.take('coop-progress',p=>p.complete);
  assert(complete.checkpoints.every(p=>p.observedCount===2));
  assert.deepEqual(Object.keys(complete).sort(),['checkpoints','complete','type']);
  assert(complete.checkpoints.every(o=>Object.keys(o).length===6));
  second.send(patch('coop-leave'));await second.take('coop-status',p=>p.status==='offered');
  await first.take('coop-progress',p=>p.checkpoints.every(o=>o.observedCount===1)&&!p.complete);
  host.packets.splice(0);
  host.send(patch('revoke',{seat:1}));await first.take('closed');
  await host.take('coop-progress',p=>p.checkpoints.every(o=>o.observedCount===0));
  host.send(patch('coop-stop'));await second.take('coop-status',p=>p.status==='off');
  host.send(patch('approve',{seat:3}));await pending.take('view');
  assert.equal(pending.coop().length,0,'after stop, ordinary approval still works without exercise data');
  host.send(patch('coop-start'));await pending.take('coop-status',p=>p.status==='offered');
  pending.send(patch('coop-join'));await pending.take('coop-progress');
  host.ws.close();await pending.take('paused');
  const resumed=await peer('resumed host');
  resumed.send(patch('resume',{code:hostSession.code,token:hostSession.token}));
  await resumed.take('session');await pending.take('view');await pending.take('coop-progress');
  now=hostSession.expiresAt;
  resumed.send(patch('coop-stop'));await pending.take('closed');
 }finally{
  for(const ws of clients)ws.terminate();
  await service.close();
 }
}
console.log('PASS localhost two opted-in visitors, independent approvals, aggregate completion, hidden non-member exercise data, revoke/leave/stop, host pause/resume/expiry, and default ordinary-only service');

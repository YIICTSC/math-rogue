import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[compiled]}=await build({bundle:true,format:'esm',write:false,stdin:{
  contents:`export {createRace,addRacer,startRace} from './src/mini-games/gakuro-kart/engine';
  export {roster,acceptRoster,encodeSnapshot,decodeSnapshot,snapshotNeedsRoster} from './src/mini-games/gakuro-kart/protocol';
  export {ViewEncoder,ViewReader} from './src/mini-games/secret-mission/packets';`,resolveDir:process.cwd()}});
const {createRace,addRacer,startRace,roster,acceptRoster,encodeSnapshot,decodeSnapshot,snapshotNeedsRoster,ViewEncoder,ViewReader}=await import('data:text/javascript;base64,'+Buffer.from(compiled.contents).toString('base64'));
const old=createRace(0,123,3);addRacer(old,'driver','生徒',0);old.phase='result';old.players.driver.distance=900;
const previous=structuredClone(old);
const race=createRace(1,124,4);race.revision=old.revision;addRacer(race,'driver','生徒',0);startRace(race);
const snapshot=encodeSnapshot(race,32);
assert(!decodeSnapshot(snapshot,previous,31));
assert(snapshotNeedsRoster(snapshot,previous));
assert(snapshotNeedsRoster(snapshot,null));
assert(!snapshotNeedsRoster(new ArrayBuffer(33),previous));
const updated=acceptRoster(roster(race),previous);
assert.equal(updated.phase,'lobby');assert.equal(updated.players.driver.distance,0);
assert(!snapshotNeedsRoster(snapshot,updated));
assert(!snapshotNeedsRoster(encodeSnapshot(old,31),updated));
assert.equal(decodeSnapshot(snapshot,updated,31).world.phase,'countdown');
assert.equal(decodeSnapshot(snapshot,updated,31).world.course,1);
assert(!acceptRoster(roster(old),updated));
const initial={phase:'lobby',settings:{},actors:[],results:'remove me'};
const field={phase:'field',settings:{},actors:[],players:[]};
const meeting={...field,phase:'meeting',seconds:30};
const vote={...meeting,seconds:20};
const codec=new ViewEncoder(),reader=new ViewReader();
const one=codec.encode(initial), two=codec.encode(field), three=codec.encode(meeting);
assert.deepEqual(reader.receive(one).view,initial);
assert.deepEqual(reader.receive(three),{needsFull:true});
assert.deepEqual(reader.receive(codec.encode(vote,true)).view,vote);
assert.deepEqual(reader.receive(two),{});
assert.deepEqual(reader.receive(three),{});
assert.deepEqual(reader.receive(codec.encode(field)).view,field);
const fresh=new ViewReader();
assert.deepEqual(fresh.receive(three),{needsFull:true});
assert.deepEqual(fresh.receive({type:'view',full:initial}).view,initial);
assert.equal(fresh.receive({type:'view',patch:{phase:'field'}}).view.phase,'field');
console.log('PASS kart: missing roster detected; next course replaces result + dynamic state; stale roster rejected');
console.log('PASS Secret Mission: missed transition delta rejected; targeted full state resumes; stale and legacy packets handled');

import {createServer} from 'node:http';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {mkdir,rm} from 'node:fs/promises';
import WebSocket from 'ws';
await mkdir('tmp',{recursive:true});
const target='tmp/action-sync-'+process.pid+'.mjs';
await build({stdin:{contents:`export {miniUpgrade,closeMiniRooms} from './server/miniRooms';
export {secretMissionUpgrade,closeSecretMissionRooms} from './server/secretMissionRooms';`,resolveDir:process.cwd()},
outfile:target,bundle:true,format:'esm',platform:'node',packages:'external',define:{'import.meta.env':'{}'}});
const {miniUpgrade,closeMiniRooms,secretMissionUpgrade,closeSecretMissionRooms}=await import(new URL('../'+target,import.meta.url));
const server=createServer();
server.on('upgrade',(req,socket,head)=>{if(!miniUpgrade(req,socket,head,new Set())&&!secretMissionUpgrade(req,socket,head,new Set()))socket.destroy();});
server.listen(0,'127.0.0.1');await once(server,'listening');
const url='ws://127.0.0.1:'+server.address().port;
const sockets=[];
const avatar={species:0,body:0,outfit:0,hair:0,accessory:0,hairStyle:0,kart:0,expression:0};
async function socket(path,hello){
 const ws=new WebSocket(url+path);
 const packets=[];sockets.push(ws);
 ws.on('message',(data,binary)=>{if(!binary)packets.push(JSON.parse(String(data)));});
 await once(ws,'open');ws.send(JSON.stringify({type:'connect',protocol:1,...hello}));
 return {ws,packets};
}
async function until(fn){
 const stop=Date.now()+15000;
 while(Date.now()<stop){const found=fn();if(found)return found;await delay(25);}
 throw Error('Timed out waiting for server state');
}
try{
 const kart=await socket('/kart',{create:true,course:1,hero:0,name:'Driver',avatar});
 const first=await until(()=>kart.packets.find(p=>p.type==='roster'));
 kart.packets.length=0;
 kart.ws.send(JSON.stringify({type:'sync-roster'}));
 const replay=await until(()=>kart.packets.find(p=>p.type==='roster'));
 assert.equal(replay.revision,first.revision);assert.equal(replay.course,first.course);
 const teacher=await socket('/secret-mission',{create:true,version:1,name:'Teacher',avatar,settings:{mode:'classroom',observer:true,bots:5,difficulty:'easy',roles:{}}});
 const ticket=await until(()=>teacher.packets.find(p=>p.type==='admitted'||p.type==='error'));assert.equal(ticket.type,'admitted',JSON.stringify(ticket));
 const pupil=await socket('/secret-mission',{code:ticket.code,version:1,name:'Cadet',avatar});
 await until(()=>pupil.packets.find(p=>p.type==='view'&&p.full));
 pupil.ws.send(JSON.stringify({type:'ready',value:true}));
 await until(()=>teacher.packets.find(p=>p.type==='view'&&p.patch?.canStart));
 teacher.ws.send(JSON.stringify({type:'start'}));
 await until(()=>pupil.packets.find(p=>p.type==='view'&&p.patch?.phase==='field'));
 teacher.ws.send(JSON.stringify({type:'force-meeting'}));
 await until(()=>pupil.packets.find(p=>p.type==='view'&&p.patch?.phase==='talk'));
 pupil.packets.length=0;pupil.ws.send(JSON.stringify({type:'sync-view'}));
 const replayView=await until(()=>pupil.packets.find(p=>p.type==='view'&&p.full));
 assert.equal(replayView.full.phase,'talk');assert(!replayView.full.reports);
 assert(replayView.full.roster.every(p=>!p.role));
 console.log('PASS production WebSocket handlers: requesting an unchanged kart roster and a private mission meeting snapshot');
}finally{
 for(const s of sockets)s.terminate();closeMiniRooms();closeSecretMissionRooms();await new Promise(r=>server.close(r));
 await rm(target,{force:true});
}

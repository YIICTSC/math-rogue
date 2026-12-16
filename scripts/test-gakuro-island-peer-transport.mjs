import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {build} from 'esbuild';
const output=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/islandVisitPeerTransport';
`,loader:'ts',resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {createIslandVisitPeerAdapter,islandVisitPeerCode}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const peers=new Map(),traffic=[];
let serial=0;
class Link extends EventEmitter {
 constructor(peer,metadata){super();this.peer=peer;this.metadata=metadata;this.open=false;this.dataChannel={readyState:'connecting',bufferedAmount:0};}
 start(){if(this.closed)return;this.open=true;this.dataChannel.readyState='open';this.emit('open');}
 send(raw){traffic.push({to:this.peer,raw});queueMicrotask(()=>{if(this.mate.open)this.mate.emit('data',raw);});}
 close(){
  if(this.closed)return;
  this.closed=true;this.open=false;this.dataChannel.readyState='closed';
  queueMicrotask(()=>{this.emit('close');this.mate?.close();});
 }
}
class Signaler extends EventEmitter{
 constructor(id){
  super();this.id=id??'guest'+(++serial);this.links=new Set();peers.set(this.id,this);
  queueMicrotask(()=>this.emit('open'));
 }
 connect(id,{metadata}){
  const other=peers.get(id),mine=new Link(id,metadata),theirs=new Link(this.id,metadata);
  this.links.add(mine);other.links.add(theirs);mine.mate=theirs;theirs.mate=mine;
  queueMicrotask(()=>{other.emit('connection',theirs);theirs.start();mine.start();});return mine;
 }
 destroy(){peers.delete(this.id);for(const link of this.links)link.close();queueMicrotask(()=>this.emit('close'));}
}
const wait=()=>new Promise(resolve=>setImmediate(resolve));
const map={version:1,access:'view-only',width:5,height:5,terrain:Array(25).fill('grass')};
const origin='https://island.invalid';
let now=100_000;
const make=(site=origin, cottagesEnabled=true)=>createIslandVisitPeerAdapter({project:()=>map,origin:site,options:{},factory:id=>new Signaler(id),now:()=>now,cottagesEnabled});
assert.throws(()=>make('https://island.invalid/path'),/origin/);
const host=make(),guest=make(),wrongPage=make('https://other.invalid');
assert.equal(peers.size,0,'constructing adapter never connects to signaling');
host.open({confirmed:true});await wait();
assert.equal(host.getSnapshot().phase,'hosting');
const short=islandVisitPeerCode(host.getSnapshot().code);
assert.equal(short.length,10);
assert.equal(islandVisitPeerCode('H-'+short),short);
assert.equal(islandVisitPeerCode('S-'+host.getSnapshot().code),'');
wrongPage.request(short);await wait();
assert.equal(host.getSnapshot().guests.length,0,'wrong origin declaration does not reach the room');
assert.equal(wrongPage.getSnapshot().phase,'denied');
guest.request('H-'+short);await wait();
assert.equal(guest.getSnapshot().phase,'waiting');
assert(!traffic.some(({raw})=>raw.includes('"terrain"')),'no terrain before approval');
const seat=host.getSnapshot().guests[0].seat;
host.decide('approve',seat);await wait();
assert.equal(guest.getSnapshot().phase,'viewing');
assert.deepEqual(guest.getSnapshot().map,map);
const rev=()=>host.getSnapshot().cottages.revision;
host.cottages({type:'cottages-open',tiles:[6],revision:rev()});await wait();
const current=rev();
guest.cottages({type:'cottage-place',tile:6,style:'mint',revision:current});await wait();
assert.equal(host.getSnapshot().cottages.plots[0].style,'mint');
guest.cottages({type:'cottage-place',tile:6,style:'navy',revision:current});await wait();
assert.equal(host.getSnapshot().cottages.plots[0].style,'mint','stale change rejected');
host.decide('revoke',seat);await wait();
assert.equal(guest.getSnapshot().map,undefined);
assert.equal(host.getSnapshot().cottages.plots[0].seat,null);
host.clear();await wait();
assert.equal(peers.size,0);
assert(!traffic.some(({raw})=>/playerName|cottageSaveGeneration|inventory/.test(raw)),'projection-only traffic');
const inspection=make(origin,false);
inspection.open({confirmed:true});await wait();assert.equal(inspection.cottages,undefined);
inspection.clear();await wait();
console.log('Injected host/guest authority passed: opt-in connection, room code, origin declaration, approval privacy, cottages/revoke, flag and cleanup.');

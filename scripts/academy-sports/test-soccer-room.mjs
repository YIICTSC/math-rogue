import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {setTimeout as wait} from 'node:timers/promises';

// Fake only the transport and generated questions; use the shipping AcademyRoom
// packet/authority implementation for four distinct connected clients.
const loopback=String.raw`
 import {EventEmitter} from 'node:events';
 const peers=new Map();let id=0;
 class Link extends EventEmitter {
  open=false; dataChannel={bufferedAmount:0};
  constructor(peer){super();this.peer=peer;}
  send(data){queueMicrotask(()=>{if(this.other.open)this.other.emit('data',data);});}
  close(){if(!this.open)return;this.open=false;this.other.open=false;queueMicrotask(()=>{this.emit('close');this.other.emit('close');});}
 }
 export default class Peer extends EventEmitter {
  destroyed=false;
  constructor(requested){super();this.id=typeof requested==='string'?requested:'client-'+(++id);peers.set(this.id,this);queueMicrotask(()=>this.emit('open'));}
  connect(remoteId){const remote=peers.get(remoteId);if(!remote)throw Error('missing local room');const local=new Link(remoteId),other=new Link(this.id);local.other=other;other.other=local;
   queueMicrotask(()=>{local.open=other.open=true;remote.emit('connection',other);other.emit('open');local.emit('open');});return local;
  }
  destroy(){this.destroyed=true;peers.delete(this.id);}
 }
`;
const fixture=String.raw`
 export const buildLesson=()=>({title:'Synthetic arithmetic',questions:[0,1,2].map(i=>({id:'qa-'+i,mode:'ADDITION',question:'1 + 1 = ?',options:['0','1','2','3'],correct:2}))});
`;
const js=await build({stdin:{contents:"export { AcademyRoom } from './src/mini-games/academy-sports/onlineRoom';",resolveDir:process.cwd()},
 bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'},
 plugins:[{name:'local-memory-peer',setup(b){
  b.onResolve({filter:/^peerjs$/},()=>({path:'peer',namespace:'fake'}));
  b.onResolve({filter:/gakuro-kart\/questions$/},()=>({path:'lesson',namespace:'fake'}));
  b.onLoad({filter:/.*/,namespace:'fake'},({path})=>({contents:path==='peer'?loopback:fixture}));
 }}]});
const {AcademyRoom}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].text).toString('base64'));
globalThis.document=Object.assign(new EventTarget(),{hidden:false});
const hidden=value=>{document.hidden=value;document.dispatchEvent(new Event('visibilitychange'));};
const sessions=[],reports=[];
const client=()=>{
 const entry={view:null,room:null,timeline:[]};
 entry.room=new AcademyRoom('soccer',v=>{entry.view=v;if(v)entry.timeline.push({phase:v.phase,remaining:v.soccerStartSeconds,match:v.match?.id});},m=>reports.push(m));
 sessions.push(entry);return entry;
};
const until=async(predicate,message)=>{const t=performance.now();while(!predicate()&&performance.now()-t<7000)await wait(15);assert(predicate(),message);};
const roster=(entry,n)=>entry.view?.players.filter(p=>p.connected).length===n;
try {
 const host=client();await host.room.create('Synthetic host');
 assert(roster(host,1));assert.equal(host.view.phase,'lobby');
 const leaveEarly=client();await leaveEarly.room.join(host.room.code,'Leaves during countdown');
 await until(()=>host.view.soccerStartSeconds===2,'two-client countdown');
 leaveEarly.room.close();await until(()=>roster(host,1)&&host.view.soccerStartSeconds===null,'departure resets countdown');
 hidden(true);
 const peers=[client(),client(),client()];
 await Promise.all(peers.map((p,i)=>p.room.join(host.room.code,'Synthetic guest '+(i+1))));
 await until(()=>roster(host,4),'all four peers admitted');
 for(const p of peers)assert.equal(p.view.phase,'lobby');
 assert.equal(host.view.match,null);
 const t=performance.now();hidden(false);
 await until(()=>host.view.phase==='playing'&&peers.every(p=>p.view.phase==='playing'),'one balanced match reached all four peers');
 assert(performance.now()-t>=1950,'authority waits for the full visible stability interval');
 const first=host.view.match.id;
 for(const p of [host,...peers]){
  assert.equal(p.view.match.id,first);
  assert.deepEqual(p.view.players.map(p=>p.team),[0,1,0,1]);
  assert.equal(p.view.match.clock,0);assert(p.view.loading);assert(p.view.quiz);
  assert(!('correct' in p.view.quiz.question));
 }
 for(const p of peers)p.room.send({type:'start'});
 await wait(40);assert.equal(host.view.match.id,first);
 hidden(true);host.room.send({type:'rematch'});
 peers[1].room.close();peers[2].room.close();
 await until(()=>roster(host,2)&&host.view.phase==='lobby');
 hidden(false);
 await until(()=>host.view.phase==='playing'&&peers[0].view.match?.id===host.view.match?.id,'two participants get the same 1v1 rematch');
 assert.notEqual(host.view.match.id,first);
 assert.deepEqual(host.view.players.filter(p=>p.connected).map(p=>p.team),[0,1]);
 assert.deepEqual(reports,[]);
 console.log('PASS shipping AcademyRoom packet/authority with synthetic in-memory PeerJS: 2-player cancellation, visible 2s, 4 peers share 2v2, then 2 peers share 1v1');
}finally{sessions.forEach(({room})=>room.close(false));delete globalThis.document;}

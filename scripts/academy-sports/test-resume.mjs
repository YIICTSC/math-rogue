import assert from 'node:assert/strict';
import {build} from 'esbuild';
globalThis.document=new EventTarget();globalThis.window=new EventTarget();
const fixture=`const peers=new Map();let n=0;
class E{ev={};on(k,f){(this.ev[k]??=[]).push({f,once:false});}once(k,f){(this.ev[k]??=[]).push({f,once:true});}emit(k,...v){const l=this.ev[k]??[];this.ev[k]=l.filter(e=>!e.once);for(const e of l)e.f(...v);}}
class C extends E{open=false;dataChannel={bufferedAmount:0};constructor(id){super();this.peer=id;}send(s){queueMicrotask(()=>{if(this.other.open)this.other.emit('data',s);});}close(){if(!this.open)return;this.open=this.other.open=false;queueMicrotask(()=>{this.emit('close');this.other.emit('close');});}}
export default class Peer extends E{constructor(id){super();this.id=typeof id==='string'?id:'player-'+ ++n;peers.set(this.id,this);queueMicrotask(()=>this.emit('open'));}connect(id){const h=peers.get(id),a=new C(id),b=new C(this.id);a.other=b;b.other=a;queueMicrotask(()=>{h.emit('connection',b);a.open=b.open=true;a.emit('open');});return a;}destroy(){this.destroyed=true;peers.delete(this.id);}}`;
const lesson=`export function buildLesson(){return{title:'学習',questions:[0,1,2].map(i=>({id:'q'+i,mode:'ADDITION',question:'1+1',options:['0','1','2','3'],correct:2}))}}`;
const contents={peer:fixture,questions:lesson,types:"export const GameMode={MULTIPLICATION:'MULTIPLICATION'}",transport:"export const createHostRoomCode=()=> '123456';export const roomAddress=code=>({code,transport:'host'})"};
const {outputFiles:[f]}=await build({stdin:{contents:"export {AcademyRoom} from './src/mini-games/academy-sports/onlineRoom';",resolveDir:process.cwd()},write:false,bundle:true,format:'esm',define:{'import.meta.env':'{}'},plugins:[{name:'stub',setup(b){b.onResolve({filter:/^peerjs$|gakuro-kart\/questions$|\.\.\/\.\.\/types$|services\/onlineTransport$/},a=>{if(a.path==='../../types'&&!a.importer.endsWith('onlineRoom.ts'))return;const path=a.path==='peerjs'?'peer':a.path.endsWith('questions')?'questions':a.path.endsWith('types')?'types':'transport';return{path,namespace:'fake'}});b.onLoad({filter:/.*/,namespace:'fake'},a=>({contents:contents[a.path]}));}}]});
const {AcademyRoom}=await import('data:text/javascript;base64,'+Buffer.from(f.contents).toString('base64'));
const until=async fn=>{for(let i=0;i<250&&!fn();i++)await new Promise(r=>setTimeout(r,20));assert(fn());};
for(const sport of ['volleyball','baseball','festival','soccer']){let h,g,events=[];const host=new AcademyRoom(sport,v=>h=v,()=>{}),guest=new AcademyRoom(sport,v=>g=v,v=>events.push(v));
try{await host.create('host',{});await guest.join(host.code,'guest');const id=guest.selfId;
if(sport!=='soccer'){host.send({type:'ready',ready:true});guest.send({type:'ready',ready:true});await until(()=>h.players.every(p=>p.ready));host.send({type:'start'});}
await until(()=>g.phase==='playing');const first=g.quiz.id;const firstMatch=g.match.id;guest.links.get('host').close();
await until(()=>events.includes('通信を再接続しています。'));await until(()=>events.at(-1)==='');assert.equal(g.quiz.id,first);assert.equal(g.match.id,firstMatch);assert.equal(guest.selfId,id);
guest.links.get('host').close();await until(()=>events.at(-1)==='通信を再接続しています。');host.send({type:'rematch'});await until(()=>g.phase==='lobby'&&events.at(-1)==='');assert(h.players.some(p=>p.id===id&&p.connected));guest.close();await until(()=>h.players.filter(p=>p.connected).length===1);console.log('PASS',sport,'rejoin retains private quiz and seat through rematch');}finally{host.close(false);guest.close(false);}}

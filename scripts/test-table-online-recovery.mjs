import assert from 'node:assert/strict';
import { build } from 'esbuild';

const shim = `
const peers = new Map();
let nextId=0;
export let missed=0;
export let rejectCommand;
let dropFor='',last;
export const dropNextFor=id=>{dropFor=id;};
export const sever=()=>last.close();
export const emitOld=(packet,sequence)=>last.emit('data',JSON.stringify({type:'state',packet,sequence}));
export const sendOld=(action,revision,seen)=>last.send(JSON.stringify({type:'action',action,revision,seen}));
class E {
  events=new Map();
  on(k,f){const list=this.events.get(k)??[];list.push(f);this.events.set(k,list);return this;}
  once(k,f){const wrapped=(...args)=>{this.events.set(k,this.events.get(k).filter(x=>x!==wrapped));f(...args);};return this.on(k,wrapped);}
  emit(k,...args){for(const f of [...this.events.get(k)??[]])f(...args);}
}
class Link extends E {
  open=false;
  constructor(peer){super();this.peer=peer;this.dataChannel={bufferedAmount:0};}
  send(raw){
    if(!this.open)throw Error('closed');
    const p=JSON.parse(raw);
    if(p.type==='state'&&p.packet.selfId===dropFor){dropFor='';missed++;return;}
    queueMicrotask(()=>{if(this.other.open)this.other.emit('data',raw);});
  }
  close(){
    if(!this.open)return;this.open=false;this.other.open=false;
    queueMicrotask(()=>{this.emit('close');this.other.emit('close');});
  }
}
export default class Peer extends E {
  constructor(id){super();this.id=typeof id==='string'?id:'guest-'+(++nextId);peers.set(this.id,this);queueMicrotask(()=>this.emit('open'));}
  connect(id){const h=peers.get(id),a=new Link(id),b=new Link(this.id);a.other=b;b.other=a;last=a;
    queueMicrotask(()=>{h.emit('connection',b);a.open=b.open=true;a.emit('open');b.emit('open');});return a;
  }
  destroy(){peers.delete(this.id);this.destroyed=true;}
  reconnect(){this.disconnected=false;this.emit('open');}
}
`;
globalThis.window=new EventTarget();
globalThis.document=new EventTarget();
const {outputFiles:[out]}=await build({
  stdin:{contents:"export {PeerTableRoom} from './src/mini-games/shared/PeerTableRoom';export {missed,dropNextFor,sever,emitOld,sendOld} from 'peerjs';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',
  define:{'import.meta.env':'{}'},
  plugins:[{name:'test-channel',setup(b){
    b.onResolve({filter:/^peerjs$/},()=>({path:'mock',namespace:'test'}));
    b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:shim}));
  }}]
});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.contents).toString('base64'));
const opts={namespace:'table-test',protocol:1,seats:4,revision:p=>p?.rev??-1,live:p=>p?.phase==='game'};
class Room extends m.PeerTableRoom{
  game;
  makeSession(emit){
    let rev=0,round=0,commands=0;
    const members=[];
    const publish=()=>{for(const member of members)emit(member.id,{selfId:member.id,round,rev,phase:round?'game':'lobby',secret:'private-for-'+member.id});};
    this.game={members,join(m){if(round)return false;members.push(m);publish();return true;},
      leave(id){const i=members.findIndex(m=>m.id===id);if(i>=0)members.splice(i,1);publish();},
      command(id,action,at){if(at!==rev||!members.some(p=>p.id===id))return false;commands++;rev++;publish();return true;},
      tick(){},next(){round++;rev=0;publish();},commands:()=>commands};
    return this.game;
  }
}
const until=async(cond)=>{const stop=Date.now()+6500;while(!cond()&&Date.now()<stop)await new Promise(r=>setTimeout(r,20));assert(cond());};
let latest,status='';
const host=new Room(opts,()=>{},()=>{}),guest=new Room(opts,p=>latest=p,s=>status=s);
try{
 await host.create({name:'Host',hero:'h'});await guest.join({name:'Guest',hero:'g'},host.code);
 const id=guest.selfId;
 assert.equal(latest.secret,'private-for-'+id);
 const old=latest;
 m.dropNextFor(id);host.game.next();
 await until(()=>m.missed===1);
 assert.equal(latest.round,0);
 await until(()=>latest.round===1);assert.equal(latest.secret,'private-for-'+id);
 m.emitOld(old,0);assert.equal(latest.round,1);
 m.sendOld({type:'play'},latest.rev,0);await new Promise(r=>setTimeout(r,30));assert.equal(host.game.commands(),0);
 m.sever();await until(()=>status==='RECONNECTING');
 host.game.next();
 await until(()=>status===''&&latest.round===2);
 assert.equal(guest.selfId,id);assert.equal(host.game.members.length,2);assert.equal(latest.secret,'private-for-'+id);
 guest.command({type:'play'});await until(()=>host.game.commands()===1);
 guest.close();await until(()=>host.game.members.length===1);
 console.log('PASS missing table snapshot heals; old states/commands cannot rewind rounds; same-seat rejoin preserves private projection and explicit leave');
}finally{guest.close();host.close();}

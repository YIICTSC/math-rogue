import Peer,{type DataConnection,type PeerOptions} from 'peerjs';
import {createIslandVisitBrowserAdapter} from './islandVisitBrowserAdapter';
import {createIslandVisitRoom,stepIslandVisitRoom,type IslandVisitRoom,type IslandVisitRoomResult} from './islandVisitRoom';
import {decodeIslandVisitClient,readIslandVisitPacket,VISIT_MAX_PLAYERS,VISIT_PACKET_LIMIT} from './islandVisitWire';
import {CLOSED_COTTAGES,decodeCottageCommand,pruneCottages,stepCottages,type IslandVisitCottages} from './islandVisitCottages';
import type {IslandVisitPreview} from './islandVisitPreview';

const PREFIX='gakuro-island-host-v1-';
const INTERNAL='1A1500'; // namespace tag within the existing 16-hex room model
const DEADLINE=15_000;
const META_VERSION=1;
const BACKLOG=96*1024;
const actors=new Set(['request','leave']);
const hostActions=new Set(['approve','decline','revoke','close']);
type Socket=Parameters<typeof createIslandVisitBrowserAdapter>[0]['createSocket'] extends ()=>infer T?T:never;
type PeerFactory=(id:string|undefined,options:PeerOptions)=>Peer;
const hex=(count:number)=>Array.from(crypto.getRandomValues(new Uint8Array(count)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
const token=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
export function islandVisitPeerCode(value:string){
 if(typeof value!=='string'||value.length>48)return '';
 const code=value.normalize('NFKC').toUpperCase().trim().replace(/^H(?:-| )/,'').replace(/[- ]/g,'');
 return /^[A-F0-9]{10}$/.test(code)?code:/^1A1500[A-F0-9]{10}$/.test(code)?code.slice(6):'';
}
const loopback=(u:URL)=>u.hostname==='127.0.0.1'||u.hostname==='localhost'||u.hostname==='[::1]';
const allowOrigin=(origin:string)=>{
 try{const u=new URL(origin);return origin===u.origin&&!u.username&&!u.password&&(u.protocol==='https:'||u.protocol==='http:'&&loopback(u));}
 catch{return false;}
};
function validMeta(value:unknown,origin:string){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const data=value as {origin?:unknown;version?:unknown};
 return Object.keys(value).length===2&&data.origin===origin&&data.version===META_VERSION;
}
function peerOptions():PeerOptions {
 const env=import.meta.env;
 const options:PeerOptions=env?.VITE_RPG_PEER_HOST?{host:env.VITE_RPG_PEER_HOST,port:Number(env.VITE_RPG_PEER_PORT||443),
  path:env.VITE_RPG_PEER_PATH||'/',secure:env.VITE_RPG_PEER_SECURE!=='false'}:{};
 if(env?.VITE_KART_ICE_SERVERS){try{options.config={iceServers:JSON.parse(env.VITE_KART_ICE_SERVERS)};}catch{/* unsupported existing config */}}
 return options;
}
class LocalSocket extends EventTarget {
 readyState=0;
 constructor(private write:(raw:string)=>void,private finish:()=>void){super();}
 send(raw:string){if(this.readyState!==1)throw new Error('Island peer closed');this.write(raw);}
 start(){if(this.readyState!==0)return;this.readyState=1;this.dispatchEvent(new Event('open'));}
 deliver(raw:string){if(this.readyState===1)this.dispatchEvent(new MessageEvent('message',{data:raw}));}
 close(){if(this.readyState===3)return;this.readyState=3;this.finish();this.dispatchEvent(new Event('close'));}
 type():Socket{return this as unknown as Socket;}
}
const browserPeer:PeerFactory=(id,options)=>id?new Peer(id,options):new Peer(options);
type Guest={link:DataConnection;id:string;watch:ReturnType<typeof setTimeout>;joined:boolean;heardAt:number;count:number;lastStep?:number;};
const backlogOk=(link:DataConnection,bytes:number)=>
 link.open&&link.dataChannel?.readyState==='open'&&link.dataChannel.bufferedAmount+bytes<=BACKLOG;

/** A local room authority on the host device. The signaling service sees only normal PeerJS metadata. */
export function createIslandVisitPeerAdapter({project,options=peerOptions(),factory=browserPeer,origin=globalThis.location?.origin??'',now=Date.now,cottagesEnabled=false}:{
 project:()=>IslandVisitPreview|null;options?:PeerOptions;factory?:PeerFactory;origin?:string;now?:()=>number;cottagesEnabled?:boolean;
}){
 if(!allowOrigin(origin))throw new Error('Island peer requires an allowed secure origin');
 const signal={origin,version:META_VERSION};
 let nextRole:'host'|'guest'|null=null,nextCode='',peer:Peer|null=null;
 let pulse:ReturnType<typeof setInterval>|null=null,handshake:ReturnType<typeof setTimeout>|null=null;
 let room:IslandVisitRoom|null=null,cottages:IslandVisitCottages=CLOSED_COTTAGES;
 let focused:LocalSocket|null=null;
 const guests=new Map<string,Guest>();
 const host='local-host';
 const wire=(link:DataConnection,packet:unknown)=>{
  const raw=JSON.stringify(packet),bytes=new TextEncoder().encode(raw).byteLength;
  if(bytes>VISIT_PACKET_LIMIT||!backlogOk(link,bytes)){link.close();return false;}
  try{void Promise.resolve(link.send(raw)).catch(()=>link.close());return true;}catch{link.close();return false;}
 };
 function emit(id:string,packet:unknown){
  if(id===host){focused?.deliver(JSON.stringify(packet));return;}
  const guest=guests.get(id);if(guest)wire(guest.link,packet);
 }
 function sendCottages(to?:string){
  if(!room||!cottagesEnabled)return;
  for(const member of [room.host,...room.guests])if(member.approved&&member.connection&&(!to||member.connection===to))
   emit(member.connection,{type:'cottages-state',seat:member.seat,...cottages});
 }
 function apply(result:IslandVisitRoomResult){
  room=result.room;
  const last=cottages;
  cottages=room?pruneCottages(cottages,new Set(room.guests.filter(g=>g.approved).map(g=>g.seat))):CLOSED_COTTAGES;
  for(const e of result.effects){
   emit(e.connection,e.packet);
   if(e.close&&e.connection!==host)guests.get(e.connection)?.link.close();
  }
  if(room&&(cottages!==last||result.effects.some(e=>e.packet.type==='view'||e.packet.type==='session')))sendCottages();
 }
 function tick(){if(room)apply(stepIslandVisitRoom(room,{type:'tick',now:now()}));}
 function handle(id:string,raw:string){
  tick();
  const packet=readIslandVisitPacket(raw),local=id===host;
  if(packet&&typeof packet==='object'&&'type' in packet&&packet.type==='cottages-listen'&&Object.keys(packet).length===1){
   sendCottages(id);return;
  }
  const command=cottagesEnabled&&decodeCottageCommand(packet);
  if(command&&room){
   const actor=[room.host,...room.guests].find(m=>m.connection===id&&m.approved);
   if(!actor)return;
   const guest=guests.get(id);
   if(command.type==='cottages-step'&&guest){
    const time=now();if(guest.lastStep!==undefined&&time-guest.lastStep<120)return;guest.lastStep=time;
   }
   const next=stepCottages(cottages,room.map,actor.seat,command);
   if(next!==cottages){cottages=next;sendCottages();}else sendCottages(id);
   return;
  }
  const message=decodeIslandVisitClient(packet);
  if(local&&message?.type==='open'&&!room){
   apply(createIslandVisitRoom({connection:host,code:INTERNAL+nextCode,token:token(),message,now:now()}));return;
  }
  if(!message||!room||!(local?hostActions:actors).has(message.type)){
   emit(id,{type:'denied'});if(!local)guests.get(id)?.link.close();return;
  }
  const guest=guests.get(id);
  if(!local&&message.type==='request'&&(!guest||guest.joined||message.code!==room.code)){
   emit(id,{type:'denied'});guest?.link.close();return;
  }
  if(guest&&message.type==='request'){guest.joined=true;clearTimeout(guest.watch);}
  apply(stepIslandVisitRoom(room,{type:'packet',connection:id,message,now:now(),...(message.type==='request'?{issuedToken:token()}:{})}));
 }
 function closeAll(){
  const previous=peer;peer=null;room=null;focused=null;cottages=CLOSED_COTTAGES;
  if(pulse!==null)clearInterval(pulse);pulse=null;
  if(handshake!==null)clearTimeout(handshake);handshake=null;
  for(const g of guests.values()){clearTimeout(g.watch);g.link.close();}
  guests.clear();previous?.destroy();
 }
 function admit(link:DataConnection){
  if(!room||!validMeta(link.metadata,origin)||guests.size>=VISIT_MAX_PLAYERS-1||
    [...guests.values()].some(g=>g.link.peer===link.peer)){link.close();return;}
  const id=hex(16),guest:Guest={link,id,watch:setTimeout(()=>{lost();link.close();},DEADLINE),joined:false,heardAt:now(),count:0};
  guests.set(id,guest);
  const lost=()=>{
   clearTimeout(guest.watch);if(!guests.delete(id)||!room)return;
   apply(stepIslandVisitRoom(room,{type:'disconnect',connection:id,now:now()}));
  };
  link.on('close',lost);link.on('error',()=>{lost();link.close();});
  link.on('data',raw=>{
   if(!guests.has(id))return;
   const ms=now();if(ms-guest.heardAt>=10_000){guest.heardAt=ms;guest.count=0;}
   if(typeof raw!=='string'||raw.length>VISIT_PACKET_LIMIT||++guest.count>64){link.close();return;}
   handle(id,raw);
  });
 }
 const base=createIslandVisitBrowserAdapter({project,now,cottagesEnabled,createSocket(){
  if(!nextRole||focused)throw new Error('Island peer is not configured');
  const role=nextRole,code=nextCode;nextRole=null;
  let link:DataConnection|undefined;
  const socket=new LocalSocket(raw=>{
   if(role==='host')handle(host,raw);
   else if(!link||!wire(link,readIslandVisitPacket(raw)))socket.close();
  },closeAll);
  focused=socket;
  queueMicrotask(()=>{
   if(focused!==socket)return;
   let p:Peer;
   try{p=factory(role==='host'?PREFIX+code:undefined,options);}catch{socket.close();return;}
   peer=p;handshake=setTimeout(()=>socket.close(),DEADLINE);
   p.on('error',()=>socket.close());
   p.on('disconnected',()=>socket.close());
   p.on('close',()=>socket.close());
   if(role==='host')p.on('connection',admit);
   else p.on('connection',guest=>guest.close());
   p.on('open',()=>{
    if(focused!==socket||peer!==p)return;
    const done=()=>{if(handshake!==null)clearTimeout(handshake);handshake=null;socket.start();};
    if(role==='host'){done();pulse=setInterval(tick,1_000);return;}
    try{
     link=p.connect(PREFIX+code,{reliable:true,serialization:'raw',metadata:signal});
     link.on('open',done);
     link.on('data',raw=>{if(typeof raw==='string'&&raw.length<=VISIT_PACKET_LIMIT)socket.deliver(raw);else socket.close();});
     link.on('close',()=>socket.close());link.on('error',()=>socket.close());
    }catch{socket.close();}
   });
  });
  return socket.type();
 }});
 // New invites are required after PeerJS disconnect. Present ended, not
 // a paused room whose reconnect control cannot restore the host tab.
 const ended=Object.freeze({phase:'ended' as const});
 const mayOpen=()=>{
  if(base.getSnapshot().phase==='paused')base.clear();
  return ['idle','denied','ended','expired'].includes(base.getSnapshot().phase);
 };
 return {
  ...base,
  getSnapshot:()=>{const s=base.getSnapshot();return s.phase==='paused'?ended:s;},
  open(input:Readonly<{confirmed:true}>){
   if(input.confirmed!==true||!mayOpen())return;
   nextRole='host';nextCode=hex(5);base.open(input);
  },
  request(value:string){
   if(!mayOpen())return;
   const code=islandVisitPeerCode(value);
   if(!code){base.request('');return;}
   nextRole='guest';nextCode=code;base.request(INTERNAL+code);
  },
  resume(){/* No automatic reconnect in host mode. Restart or request a new invite explicitly. */},
 };
}

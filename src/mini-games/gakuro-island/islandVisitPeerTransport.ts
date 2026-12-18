import Peer,{type DataConnection,type PeerOptions} from 'peerjs';
import {createIslandVisitBrowserAdapter} from './islandVisitBrowserAdapter';
import {createIslandVisitRoom,stepIslandVisitRoom,type IslandVisitRoom,type IslandVisitRoomResult} from './islandVisitRoom';
import {decodeIslandVisitClient,readIslandVisitPacket,VISIT_MAX_PLAYERS,VISIT_PACKET_LIMIT} from './islandVisitWire';
import {createIslandHousingHost,createIslandHousingGuest,islandHousingRoomBinding,readHousingGuest,readHousingHost} from './islandVisitPeerHousing';
import type {IslandVisitPreview} from './islandVisitPreview';
import {LIVE_WALK_DELAY,isIslandVisitLiveDirection,readIslandVisitLiveMove,readIslandVisitLiveView,startIslandVisitLiveWalk,stepIslandVisitLiveWalk,
 type IslandVisitLiveDirection,type IslandVisitLivePlot,type IslandVisitLivePoint,type IslandVisitLiveView} from './islandVisitLiveWalk';

const PREFIX='gakuro-island-host-v2-';
const INTERNAL='1A1500'; // namespace tag within the existing 16-hex room model
const DEADLINE=15_000;
const META_VERSION=2;
const BACKLOG=96*1024;
const actors=new Set(['request','leave','coop-join','coop-leave','coop-observe']);
const hostActions=new Set(['approve','decline','revoke','close','coop-start','coop-stop']);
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
type Guest={link:DataConnection;id:string;watch:ReturnType<typeof setTimeout>;joined:boolean;heardAt:number;count:number;};
const backlogOk=(link:DataConnection,bytes:number)=>
 link.open&&link.dataChannel?.readyState==='open'&&link.dataChannel.bufferedAmount+bytes<=BACKLOG;

/** A local room authority on the host device. The signaling service sees only normal PeerJS metadata. */
export function createIslandVisitPeerAdapter({project,options=peerOptions(),factory=browserPeer,origin=globalThis.location?.origin??'',now=Date.now,housing,prepareLiveHost,cooperativeEnabled=true}:{
 project:()=>IslandVisitPreview|null;options?:PeerOptions;factory?:PeerFactory;origin?:string;now?:()=>number;prepareLiveHost?:()=>boolean;cooperativeEnabled?:boolean;
 housing?:{
   db:IDBFactory;
   // Called at room creation: opt in only after confirming the whole map and
   // its private save generation. Do not provide geometry for a cropped view.
   fullMap:(map:IslandVisitPreview)=>{generation:string;active?:()=>boolean;site:(x:number,z:number,others:readonly {x:number;z:number}[])=>boolean;
    spawn?:IslandVisitLivePoint;step?:(from:IslandVisitLivePoint,to:IslandVisitLivePoint)=>boolean}|null;
   changed?:Parameters<typeof createIslandHousingGuest>[0]['changed'];
 };

}){
 if(!allowOrigin(origin))throw new Error('Island peer requires an allowed secure origin');
 const signal={origin,version:META_VERSION};
 let nextRole:'host'|'guest'|null=null,nextCode='',peer:Peer|null=null;
 let connectIssue:'signal'|'invite'|null=null;
 let pulse:ReturnType<typeof setInterval>|null=null,handshake:ReturnType<typeof setTimeout>|null=null;
 let room:IslandVisitRoom|null=null;
 let roomHousing:Awaited<ReturnType<typeof createIslandHousingHost>>|null=null;
 let guestHousing:ReturnType<typeof createIslandHousingGuest>|null=null;
 let binding='';
 let liveMap:IslandVisitPreview|null=null,liveConfig:NonNullable<ReturnType<NonNullable<typeof housing>['fullMap']>>|null=null;
 let livePlots:readonly IslandVisitLivePlot[]=[];let liveReady=false,livePublish=0;
 const pendingPlotEdits=new Map<object,number>();
 let liveView:IslandVisitLiveView|null=null,lastLocalStep=-Infinity,plotRefresh=0;
 let liveSend:((direction:IslandVisitLiveDirection)=>boolean)|null=null;
 const walkers=new Map<string,{slot:number;point:IslandVisitLivePoint;lastStep:number}>();
 const liveListeners=new Set<()=>void>();
 function setLiveView(view:IslandVisitLiveView|null){
  if(liveView===view||view&&liveView?.map===view.map&&liveView.self===view.self&&
   JSON.stringify(liveView.players)===JSON.stringify(view.players)&&JSON.stringify(liveView.plots)===JSON.stringify(view.plots))return;
  liveView=view;for(const f of liveListeners)f();
 }
 function clearLive(){
  liveMap=null;liveConfig=null;livePlots=[];liveReady=false;walkers.clear();pendingPlotEdits.clear();++plotRefresh;++livePublish;lastLocalStep=-Infinity;
  setLiveView(null);
 }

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
 function approved(id:string){
  const guest=guests.get(id);
  return !!guest?.link.open&&!!room?.guests.some(m=>m.connection===id&&m.approved);
 }
 function publishLive(){
  const map=liveMap;
  if(!room||!map||room.map!==map||!walkers.has(host))return;
  const ticket=++livePublish;
  const players=[...walkers.values()].map(({slot,point:{x,z}})=>({slot,x,z})).sort((a,b)=>a.slot-b.slot);
  for(const [id,member] of walkers){
   if(ticket!==livePublish)return;
   const packet={type:'live-view',self:member.slot,players,plots:livePlots};
   if(id===host)setLiveView(readIslandVisitLiveView(packet,map));
   else if(approved(id))emit(id,packet);
  }
 }
 function moveLive(id:string,dir:IslandVisitLiveDirection){
  const walker=walkers.get(id),map=liveMap,ms=now();
  if(!walker||!map||!liveConfig||pendingPlotEdits.size||(id!==host&&!approved(id))||ms-walker.lastStep<LIVE_WALK_DELAY)return false;
  walker.lastStep=ms;
  const point=stepIslandVisitLiveWalk(map,walker.point,dir,livePlots,liveConfig.step);
  if(point===walker.point)return false;
  walker.point=point;publishLive();return true;
 }
 function syncWalkers(){
  if(!liveReady||!room||!liveMap||!liveConfig||room.map!==liveMap)return;
  const map=liveMap,start=startIslandVisitLiveWalk(map,livePlots,liveConfig.spawn);
  if(!start)return;
  const eligible=new Map([[host,0],...room.guests.filter(x=>x.connection&&approved(x.connection)).map(x=>[x.connection!,x.seat] as const)]);
  let changed=false;
  for(const id of walkers.keys())if(!eligible.has(id)){walkers.delete(id);changed=true;}
  for(const [id,slot] of eligible)if(!walkers.has(id)){walkers.set(id,{slot,point:start,lastStep:-Infinity});changed=true;}
  if(changed)publishLive();
 }
 async function refreshLivePlots(authority:NonNullable<typeof roomHousing>){
  const ticket=++plotRefresh;
  const plots=await authority.plots().catch(()=>null);
  if(!plots||authority!==roomHousing||ticket!==plotRefresh||!liveMap||!liveConfig||!room||room.map!==liveMap||
    !(liveConfig.active?.()??true))return;
  const changed=JSON.stringify(livePlots)!==JSON.stringify(plots);
  livePlots=plots;liveReady=true;
  const spawn=startIslandVisitLiveWalk(liveMap,livePlots,liveConfig.spawn);
  if(!spawn){clearLive();return;}
  // A cottage can be placed while somebody is standing there; move only
  // those ephemeral room avatars to the entrance, never a player save.
  for(const walker of walkers.values())if(livePlots.some(p=>p.x===walker.point.x&&p.z===walker.point.z))walker.point=spawn;
  syncWalkers();
  if(changed)publishLive();
 }
 function apply(result:IslandVisitRoomResult){
  room=result.room;
  if(!room){roomHousing?.close();roomHousing=null;clearLive();}
  else for(const [id,g] of guests)if(!approved(id))roomHousing?.disconnect(g.link);
  for(const e of result.effects){
   emit(e.connection,e.packet);
   if(e.close&&e.connection!==host)guests.get(e.connection)?.link.close();
  }
  if(roomHousing)for(const [id,g] of guests)if(approved(id))roomHousing.approve(g.link);
  if(liveReady)syncWalkers();
 }
 function initHousing(){
  const map=room?.map,ownerMap=map&&housing?.fullMap(map),thisSocket=focused;
  if(!map||!ownerMap||!housing||!binding||!thisSocket)return;
  const {generation,site,active}=ownerMap;
  void createIslandHousingHost({
   db:housing.db,generation,binding,now,
   approved:link=>(active?.()??true)&&focused===thisSocket&&room?.map===map&&[...guests].some(([id,g])=>g.link===link&&approved(id)),
   site:(x,z,others)=>focused===thisSocket&&room?.map===map&&x<map.width&&z<map.height&&
    (map.terrain[z*map.width+x]==='grass'||map.terrain[z*map.width+x]==='sand')&&site(x,z,others),
   send:(link,msg)=>{const g=[...guests.values()].find(g=>g.link===link);if(g&&approved(g.id))wire(g.link,msg);},
  }).then(authority=>{
   if(focused!==thisSocket||room?.map!==map){authority.close();return;}
   roomHousing=authority;liveMap=map;liveConfig=ownerMap;
   void refreshLivePlots(authority);
   for(const [id,g] of guests)if(approved(id))authority.approve(g.link);
  }).catch(()=>{/* The basic visit can still proceed without housing. */});
 }
 function tick(){
  if(!room)return;
  if(liveConfig&&liveConfig.active?.()===false){
   apply(stepIslandVisitRoom(room,{type:'packet',connection:host,message:{type:'close'},now:now()}));return;
  }
  apply(stepIslandVisitRoom(room,{type:'tick',now:now()}));
 }
 function handle(id:string,raw:string){
  tick();
  const packet=readIslandVisitPacket(raw),local=id===host;
  const guestLink=guests.get(id)?.link;
  const direction=readIslandVisitLiveMove(packet);
  if(direction){moveLive(id,direction);return;}
  const edit=readHousingGuest(packet),authority=roomHousing;
  if(edit){
   if(guestLink&&approved(id)&&authority){
    const editing=edit.type==='housing-edit';
    if(editing)pendingPlotEdits.set(authority,(pendingPlotEdits.get(authority)??0)+1);
    void authority.receive(guestLink,edit).then(()=>refreshLivePlots(authority)).finally(()=>{
     if(!editing)return;
     const remaining=(pendingPlotEdits.get(authority)??1)-1;
     if(remaining>0)pendingPlotEdits.set(authority,remaining);else pendingPlotEdits.delete(authority);
    });
   }
   return;
  }
  const message=decodeIslandVisitClient(packet);
  if(!cooperativeEnabled&&message?.type.startsWith('coop-'))return;
  if(local&&message?.type==='open'&&!room){
   apply(createIslandVisitRoom({connection:host,code:INTERNAL+nextCode,token:token(),message,now:now(),...(cooperativeEnabled?{cooperativeEnabled:true as const}:{})}));initHousing();return;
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
  const previous=peer;peer=null;room=null;focused=null;binding='';liveSend=null;clearLive();
  roomHousing?.close();roomHousing=null;guestHousing?.close();guestHousing=null;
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
   clearTimeout(guest.watch);roomHousing?.disconnect(link);if(!guests.delete(id)||!room)return;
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
 const base=createIslandVisitBrowserAdapter({project,now,cooperativeEnabled,createSocket(){
  if(!nextRole||focused)throw new Error('Island peer is not configured');
  const role=nextRole,code=nextCode;nextRole=null;
  let link:DataConnection|undefined;
  let signalRetry:ReturnType<typeof setTimeout>|undefined,signalAttempts=0,signalIdUnavailable=false;
  const socket=new LocalSocket(raw=>{
   if(role==='host')handle(host,raw);
   else if(!link||!wire(link,readIslandVisitPacket(raw)))socket.close();
  },()=>{clearTimeout(signalRetry);closeAll();});
  focused=socket;
  const failConnect=(issue:'signal'|'invite'='signal')=>{
   if(focused!==socket)return;
   const phase=base.getSnapshot().phase;
   if(phase==='opening'||phase==='requesting')connectIssue=issue;
   socket.close();
  };
  queueMicrotask(async()=>{
   if(focused!==socket)return;
   if(housing){
    try{const nextBinding=await islandHousingRoomBinding(origin,code);if(focused===socket)binding=nextBinding;}
    catch{failConnect();return;}
    if(focused!==socket)return;
   }
   let p:Peer;
   try{p=factory(role==='host'?PREFIX+code:undefined,options);}catch{failConnect();return;}
   peer=p;handshake=setTimeout(()=>failConnect(),DEADLINE);
   // Losing signaling is not the same as losing an established data channel.
   const running=()=>focused===socket&&peer===p&&socket.readyState===1&&(role==='host'||!!link?.open);
   p.on('error',error=>{
    if(running()&&error.type==='unavailable-id'){signalIdUnavailable=true;return;}
    if(running()&&['network','disconnected','server-error','socket-error','socket-closed'].includes(error.type))return;
    failConnect(role==='guest'&&error.type==='peer-unavailable'?'invite':'signal');
   });
   p.on('disconnected',()=>{
    if(focused!==socket||peer!==p)return;
    if(!running()){failConnect();return;}
    if(signalIdUnavailable||signalRetry!==undefined)return;
    const reconnect=()=>{
     signalRetry=undefined;
     if(running()&&!p.destroyed&&p.disconnected)try{p.reconnect();}catch{/* Keep the existing data channel. */}
    };
    const delay=signalAttempts++===0?0:Math.min(30_000,750*2**Math.min(6,signalAttempts-2));
    if(delay===0)reconnect();else signalRetry=setTimeout(reconnect,delay);
   });
   p.on('close',()=>failConnect());
   if(role==='host')p.on('connection',admit);
   else p.on('connection',guest=>guest.close());
   p.on('open',()=>{
    if(focused!==socket||peer!==p)return;
    signalAttempts=0;clearTimeout(signalRetry);signalRetry=undefined;
    if(socket.readyState!==0)return;
    const done=()=>{if(handshake!==null)clearTimeout(handshake);handshake=null;socket.start();};
    if(role==='host'){
     try{if(prepareLiveHost&&!prepareLiveHost()){failConnect();return;}}catch{failConnect();return;}
     done();if(focused===socket)pulse=setInterval(tick,1_000);return;
    }
    try{
     link=p.connect(PREFIX+code,{reliable:true,serialization:'raw',metadata:signal});
     liveSend=direction=>!!link&&wire(link,{type:'live-move',direction});
     link.on('open',done);
     link.on('data',raw=>{
      if(typeof raw!=='string'||raw.length>VISIT_PACKET_LIMIT){socket.close();return;}
      const packet=readIslandVisitPacket(raw),snapshot=base.getSnapshot();
      if(packet&&typeof packet==='object'&&'type' in packet&&packet.type==='live-view'){
       if(housing&&focused===socket&&link?.open&&snapshot.phase==='viewing'&&snapshot.expiresAt>now()){
        const next=readIslandVisitLiveView(packet,snapshot.map);
        if(next&&next.self!==0&&(!liveView||liveView.self===next.self))setLiveView(next);
       }
       return;
      }
      const msg=readHousingHost(packet);
      if(!msg){socket.deliver(raw);return;}
      if(!housing||!binding||!link?.open||base.getSnapshot().phase!=='viewing')return;
      guestHousing??=createIslandHousingGuest({
       db:housing.db,binding,now,approved:()=>focused===socket&&!!link?.open&&base.getSnapshot().phase==='viewing',
       send:m=>{if(link)wire(link,m);},changed:(view,status)=>housing.changed?.(view,status),
      });
      void guestHousing.receive(msg);
     });
     link.on('close',()=>failConnect());link.on('error',()=>failConnect());
    }catch{failConnect();}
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
 // Keep the shared walk without exposing the adapter's other optional games.
 const {treasure:_treasure,building:_building,pond:_pond,...walkOnlyBase}=base;
 return {
  ...walkOnlyBase,
  live:{
   getSnapshot:()=>liveView,
   getMap:()=>liveView?.map??null,
   subscribe(listener:()=>void){liveListeners.add(listener);return ()=>{liveListeners.delete(listener);};},
   move(direction:IslandVisitLiveDirection){
    if(!liveView||!isIslandVisitLiveDirection(direction))return false;
    const snap=base.getSnapshot();
    if(snap.phase==='hosting'){tick();return moveLive(host,direction);}
    const ms=now();
    if(snap.phase!=='viewing'||snap.expiresAt<=ms||ms-lastLocalStep<LIVE_WALK_DELAY||!liveSend)return false;
    lastLocalStep=ms;return liveSend(direction);
   },
  },
  housing: {
   own:()=>guestHousing?.getSnapshot()??null,
   edit:(change:Parameters<ReturnType<typeof createIslandHousingGuest>['edit']>[0])=>guestHousing?.edit(change)??false,
   hostPlots:async()=>await roomHousing?.plots()??[],
  },
  getSnapshot:()=>{const s=base.getSnapshot();return s.phase==='paused'?ended:s;},
  getConnectIssue:()=>connectIssue,
  open(input:Readonly<{confirmed:true}>){
   if(input.confirmed!==true||!mayOpen())return;
   connectIssue=null;nextRole='host';nextCode=hex(5);base.open(input);
  },
  request(value:string){
   if(!mayOpen())return;
   connectIssue=null;
   const code=islandVisitPeerCode(value);
   if(!code){base.request('');return;}
   nextRole='guest';nextCode=code;base.request(INTERNAL+code);
  },
  resume(){/* No automatic reconnect in host mode. Restart or request a new invite explicitly. */},
 };
}


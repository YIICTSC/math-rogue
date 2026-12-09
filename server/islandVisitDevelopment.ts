import {createServer,type RequestListener} from 'node:http';
import {randomBytes} from 'node:crypto';
import {WebSocket,WebSocketServer} from 'ws';
import {VISIT_CODE,VISIT_REJOIN_MS,VISIT_MAX_MS,VISIT_SESSION,VISIT_MAX_GUESTS,readVisitTrialSize,type VisitTrialSize,readIslandVisitWire,visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import type {IslandVisitPreview} from '../src/mini-games/gakuro-island/islandVisitPreview';
import {applyGardenCommand,gardenView,GARDEN_PROOF,type GardenState} from '../src/mini-games/gakuro-island/islandSharedGarden';
import {applySupperCommand,supperView,type SupperState} from '../src/mini-games/gakuro-island/islandSharedSupper';
import {applySurveyCommand} from './islandVisitSurvey';
import type {SurveyState} from '../src/mini-games/gakuro-island/islandSharedSurvey';
import {applyAlbumCommand,type AlbumState} from '../src/mini-games/gakuro-island/islandVisitAlbumState';
import {applyBuild,buildPreview,type BuildState} from '../src/mini-games/gakuro-island/islandVisitBuildState';
import {applyExchange,exchangeEpoch,exchangeIdentity,exchangeView,type ExchangeState} from './islandVisitExchange';
import {canWalk,type Island,type Point} from '../src/mini-games/gakuro-island/islandCreativeStudioData';
import {getPlazaSpawn,getPlazaStep} from '../src/mini-games/gakuro-island/islandPlazaPresence';
import {indoorStep,newRoomSpot,plazaDoorway,plazaFacility,type Facility} from '../src/mini-games/gakuro-island/islandPlazaRoomState';
import type {IslandGardenDevStore} from './islandGardenDevStore';
import {createVisitPracticeGifts,type IslandVisitPracticeGifts} from './islandVisitPracticeGifts';
import {createIslandVisitTrialGate,type IslandTrialAdmission} from './islandVisitTrialGate';

type Participant={id:number;socket:WebSocket|null;token:string;absentUntil:number;approved:boolean;visibility?:'view'|'waiting'|'paused';builder?:boolean;subject?:string};
type Room={code:string;until:number;map:IslandVisitPreview;host:Participant;guests:Map<number,Participant>;sequence:number;garden?:{id:string;state:GardenState;supper:SupperState;survey:SurveyState;album:AlbumState;build:BuildState;exchange:ExchangeState};exchangeDeadline?:number;exchangeVoided?:Set<number>;walking?:Map<number,Point>;indoors?:Map<number,{facility:Facility;point:Point}>;walkWorld?:{rev:number;world:Island};gifts?:IslandVisitPracticeGifts};
type Connection={room:Room;member:Participant;role:'host'|'guest'};
const newToken=()=>randomBytes(32).toString('base64url');
function send(socket:WebSocket|null,data:unknown){
 if(socket?.readyState!==WebSocket.OPEN)return;
 if(socket.bufferedAmount>=64_000){socket.terminate();return;}
 try{socket.send(JSON.stringify(data));}catch{socket.terminate();}
}
/** Local-development listener only. Not registered in the normal game server. */
type VisitOptions={now?:()=>number;roomMs?:number;rejoinMs?:number;gardenStore?:IslandGardenDevStore};
export function createIslandVisitDevService(origin:string,options:VisitOptions={}){
 const url=new URL(origin);
 if(url.origin!==origin||url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Visit dev UI must be on loopback');
 return createIslandVisitService(origin,options);
}
/** Deliberately separate listener. Only a configured HTTPS origin and issued trial credentials are allowed. */
export function createIslandVisitStagingService(origin:string,secret:Uint8Array,options:VisitOptions&{gardenStore:IslandGardenDevStore;maxPlayers?:VisitTrialSize;httpHandler?:RequestListener;host?:'127.0.0.1'|'0.0.0.0'}){
 const verify=createIslandVisitTrialGate(origin,secret);
 if(!options.gardenStore)throw Error('An isolated trial store is required');
 const cap=options.maxPlayers===undefined?4:readVisitTrialSize(options.maxPlayers);
 if(!cap)throw Error('Invalid closed trial room size');
 return createIslandVisitService(origin,options,verify,cap-1,options.httpHandler,options.host);
}
function createIslandVisitService(origin:string,{now=Date.now,roomMs=VISIT_MAX_MS,rejoinMs=VISIT_REJOIN_MS,gardenStore}:VisitOptions,verify?:ReturnType<typeof createIslandVisitTrialGate>,maxGuests=VISIT_MAX_GUESTS,httpHandler?:RequestListener,host:'127.0.0.1'|'0.0.0.0'='127.0.0.1'){
 if(!Number.isSafeInteger(roomMs)||roomMs<1||roomMs>VISIT_MAX_MS||!Number.isSafeInteger(rejoinMs)||rejoinMs<1||rejoinMs>VISIT_REJOIN_MS)throw Error('Invalid visit lifetime');
 const rooms=new Map<string,Room>();
 const server=createServer(httpHandler||((_req,res)=>{res.writeHead(404).end();}));
 const ws=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:49_152});
 const active=(room:Room,p:Participant)=>room.host===p||room.guests.get(p.id)===p;
 function issue(room:Room,p:Participant,role:Connection['role'],recovery?:string){
  send(p.socket,{type:'session',role,code:room.code,token:p.token,expiresAt:room.until,maxPlayers:maxGuests+1,...(role==='host'&&recovery?{recovery}:{})});
 }
 function publishGarden(room:Room){
  if(!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const packet={type:'garden',board:gardenView(room.garden.state)};
  send(room.host.socket,packet);
  for(const p of room.guests.values())if(p.approved)send(p.socket,packet);
 }
 function publishSupper(room:Room){
  if(!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const packet={type:'supper',board:supperView(room.garden.supper)};
  send(room.host.socket,packet);
  for(const p of room.guests.values())if(p.approved)send(p.socket,packet);
 }
 function publishSurvey(room:Room){
  if(!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const {rev,route,spots}=room.garden.survey;
  const packet={type:'survey',board:{rev,route,spots}};
  send(room.host.socket,packet);
  for(const p of room.guests.values())if(p.approved)send(p.socket,packet);
 }
 function publishAlbum(room:Room){
  if(!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const {rev,photos}=room.garden.album;
  const packet={type:'album',album:{rev,photos}};
  send(room.host.socket,packet);
  for(const p of room.guests.values())if(p.approved)send(p.socket,packet);
 }
 function publishBuild(room:Room){
  if(!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const {rev,patches,opened}=room.garden.build;
  for(const p of [room.host,...room.guests.values()])if(p.approved){
   send(p.socket,{type:'build-board',board:{rev,patches,opened},editable:p===room.host||p.builder===true});
  }
 }
 function voidExchangeOffers(room:Room,p:Participant){
  if(!p.subject||!room.garden?.exchange.offers.length)return;
  const actor=exchangeIdentity(p.subject);
  for(const o of room.garden.exchange.offers)if(o.epoch===exchangeEpoch(room.code)&&(o.from===actor||o.to===actor)){
   (room.exchangeVoided??=new Set()).add(o.id);
  }
 }
 function exchangePeers(room:Room){
  return new Map([room.host,...room.guests.values()].flatMap(p=>p.approved&&p.subject&&p.socket?.readyState===WebSocket.OPEN?[[p.id,exchangeIdentity(p.subject)] as const]:[]));
 }
 function publishExchange(room:Room){
  if(!verify||!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const exchange=room.garden.exchange,epoch=exchangeEpoch(room.code),peers=exchangePeers(room),t=now();
  room.exchangeDeadline=Math.min(Infinity,...exchange.offers.filter(o=>o.epoch===epoch&&o.until>t&&!room.exchangeVoided?.has(o.id)).map(o=>o.until));
  for(const p of [room.host,...room.guests.values()]){
   const actor=peers.get(p.id);if(actor)send(p.socket,{type:'exchange',exchange:exchangeView(exchange,{actor,epoch,now:t,peers,voided:room.exchangeVoided})});
  }
 }
 function publishGifts(room:Room){
  if(!room.gifts||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const peers=[room.host,...[...room.guests.values()].filter(p=>p.approved&&p.socket?.readyState===WebSocket.OPEN)];
  const ids=new Set(peers.map(p=>p.id));
  for(const p of peers)send(p.socket,{type:'gifts',view:room.gifts.view(p.id,ids)});
 }
 function plazaWorld(room:Room){
  const build=room.garden?.build;
  if(!build)return null;
  if(room.walkWorld?.rev!==build.rev)room.walkWorld={rev:build.rev,world:buildPreview(build)};
  return room.walkWorld.world;
 }
 function publishWalkers(room:Room){
  if(!room.walking?.size||room.host.socket?.readyState!==WebSocket.OPEN)return;
  const active=[room.host,...room.guests.values()].filter(p=>p.approved&&p.socket?.readyState===WebSocket.OPEN&&room.walking!.has(p.id));
  const inside=room.indoors;
  const byArea=new Map<number,Array<{seat:number}&Point>>();
  for(const p of active){
   const info=inside?.get(p.id),area=info?.facility.i??-1;
   let walkers=byArea.get(area);if(!walkers){walkers=[];byArea.set(area,walkers);}
   walkers.push({seat:p.id,...(info?.point??room.walking!.get(p.id)!)});
  }
  for(const p of active){
   const facility=inside?.get(p.id)?.facility??null;
   send(p.socket,{type:'plaza-presence',presence:{self:p.id,facility,walkers:byArea.get(facility?.i??-1)}});
  }
 }
 function rehomeWalkers(room:Room){
  if(!room.walking?.size)return;
  const world=plazaWorld(room);if(!world)return;
  for(const [id,entry] of room.indoors??[]){
   if(plazaFacility(room.garden!.build,entry.facility.i)?.kind!==entry.facility.kind)room.indoors?.delete(id);
  }
  for(const [id,p] of room.walking)if(!canWalk(world,p)){
   const spawn=getPlazaSpawn(world,room.walking.values());
   if(spawn)room.walking.set(id,spawn);else room.walking.delete(id);
  }
  publishWalkers(room);
 }
 function status(room:Room){
  send(room.host.socket,{type:'roster',guests:[...room.guests.values()].map(({id,approved,builder,socket})=>({id,approved,builder:builder===true,connected:Boolean(socket)}))});
  for(const p of room.guests.values())if(p.socket?.readyState===WebSocket.OPEN){
   const visibility=room.host.socket?.readyState!==WebSocket.OPEN?'paused':p.approved?'view':'waiting';
   if(visibility==='view'&&p.visibility===visibility)continue;
   p.visibility=visibility;send(p.socket,visibility==='view'?{type:visibility,map:room.map}:{type:visibility});
  }
  publishGarden(room);publishSupper(room);publishSurvey(room);publishAlbum(room);publishBuild(room);publishExchange(room);publishGifts(room);publishWalkers(room);
 }
 function goodbye(p:Participant){
  send(p.socket,{type:'closed'});
  p.token='';const s=p.socket;p.socket=null;s?.close(1000);
 }
 function stop(room:Room){
  rooms.delete(room.code);goodbye(room.host);
  for(const p of room.guests.values())goodbye(p);
  room.guests.clear();
 }
 function sweep(t:number){
  for(const room of rooms.values()){
   if(t>=room.until||(!room.host.socket&&t>=room.host.absentUntil)){stop(room);continue;}
   let changed=false;
   for(const [id,p] of room.guests)if(!p.socket&&t>=p.absentUntil){room.guests.delete(id);room.walking?.delete(id);room.indoors?.delete(id);voidExchangeOffers(room,p);room.gifts?.remove(id);goodbye(p);changed=true;}
   const expiredOffer=room.gifts?.sweep(t);
   if(changed)status(room);else{if(expiredOffer)publishGifts(room);if(t>=(room.exchangeDeadline??Infinity))publishExchange(room);}
  }
 }
 const interval=setInterval(()=>sweep(now()),1000);interval.unref();
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!==(verify?'/island-visit-trial':'/island-visit-dev')||req.headers.origin!==origin||ws.clients.size>=64){socket.destroy();return;}
  ws.handleUpgrade(req,socket,head,s=>ws.emit('connection',s));
 });
 ws.on('connection',(socket:WebSocket)=>{
  let current:Connection|null=null,admission:IslandTrialAdmission|null=null,count=0,windowAt=now();
  let credentialTimer:ReturnType<typeof setTimeout>|undefined;
  const timer=setTimeout(()=>{if(!current)socket.close(1008);},10000);timer.unref();
  function attach(room:Room,member:Participant,role:Connection['role'],recovery?:string){
   current={room,member,role};member.socket=socket;member.visibility=undefined;member.absentUntil=0;clearTimeout(timer);issue(room,member,role,recovery);
   if(role==='host'&&room.garden)send(socket,{type:'album-map',map:room.map});
   status(room);
  }
  socket.on('error',()=>{});
  socket.on('message',(raw,binary)=>{
   if(binary){socket.close(1003);return;}
   const t=now();if(t-windowAt>=1000){count=0;windowAt=t;}if(++count>12){socket.close(1008);return;}
   let data:Record<string,unknown>|null=null;
   try{data=visitRecord(JSON.parse(raw.toString()));}catch{}
   if(!data||typeof data.type!=='string'){send(socket,{type:'denied'});return;}
   sweep(t);
   if(verify){
    if(!admission){
     if(data.type!=='authenticate'||!(admission=verify(data.credential,t))){send(socket,{type:'denied'});socket.close(1008);return;}
     credentialTimer=setTimeout(()=>socket.close(1008),admission.expiresAt-t);credentialTimer.unref();
     send(socket,{type:'authenticated'});return;
    }
    if(t>=admission.expiresAt){socket.close(1008);return;}
   }
   if(!current){
    if((data.type==='open'||data.type==='restore-garden')&&data.confirmed===true&&rooms.size<12){
     let publicMap:IslandVisitPreview|null=null,garden:Room['garden'],recovery:string|undefined;
     if(data.type==='restore-garden'){
      if(typeof data.proof==='string'&&GARDEN_PROOF.test(data.proof)){
       const saved=gardenStore?.recover(data.proof,admission?.subject);
       if(saved&&![...rooms.values()].some(r=>r.garden?.id===saved.id)){
        publicMap=saved.map;garden={id:saved.id,state:saved.state,supper:saved.supper,survey:saved.survey,album:saved.album,build:saved.build,exchange:saved.exchange};recovery=data.proof;
       }
      }
     }else{
      publicMap=readIslandVisitWire(data.map);
      if(publicMap&&data.sharedGarden===true){
       const created=gardenStore?.create(publicMap,admission?.subject);
       if(created){garden={id:created.id,state:created.state,supper:created.supper,survey:created.survey,album:created.album,build:created.build,exchange:created.exchange};recovery=created.proof;}
       else publicMap=null;
      }
     }
     if(!publicMap){send(socket,{type:'denied'});return;}
     let code:string;do{code=randomBytes(8).toString('hex').toUpperCase();}while(rooms.has(code));
     const host:Participant={id:0,token:newToken(),socket,approved:true,absentUntil:0,subject:admission?.subject};
     const gifts=garden?createVisitPracticeGifts():undefined;gifts?.open(0);
     const room:Room={code,host,until:t+roomMs,map:publicMap,guests:new Map(),sequence:0,garden,gifts};
     rooms.set(code,room);attach(room,host,'host',recovery);return;
    }
    const room=typeof data.code==='string'&&VISIT_CODE.test(data.code)?rooms.get(data.code):null;
    if(room&&data.type==='request'&&room.host.socket&&room.guests.size<maxGuests&&room.sequence<1000
     &&(!admission||![room.host,...room.guests.values()].some(p=>p.subject===admission?.subject))){
     const guest={id:++room.sequence,token:newToken(),socket,approved:false,absentUntil:0,subject:admission?.subject};
     room.guests.set(guest.id,guest);attach(room,guest,'guest');return;
    }
    if(room&&data.type==='resume'&&typeof data.token==='string'&&VISIT_SESSION.test(data.token)){
     const member=[room.host,...room.guests.values()].find(p=>p.token===data?.token&&(!admission||p.subject===admission.subject));
     if(member&&!member.socket&&t<member.absentUntil){attach(room,member,member===room.host?'host':'guest');return;}
    }
    send(socket,{type:'denied'});return;
   }
   const {room,member,role}=current;
   if(!rooms.has(room.code)||!active(room,member)||member.socket!==socket){socket.close(1000);return;}
   if(data.type==='garden-act'){
    const g=room.garden;
    if(!g||!member.approved||room.host.socket?.readyState!==WebSocket.OPEN){
     send(socket,{type:'garden-result',result:'unavailable'});return;
    }
    const next=applyGardenCommand(g.state,data.command);
    if(next.result==='accepted'){
     if(!gardenStore?.commit(g.id,g.state.rev,next.state)){send(socket,{type:'garden-result',result:'storage'});return;}
     g.state=next.state;
    }
    send(socket,{type:'garden-result',result:next.result});
    publishGarden(room);return;
   }
   if(data.type==='supper-act'){
    const g=room.garden;
    if(!g||!member.approved||room.host.socket?.readyState!==WebSocket.OPEN){
     send(socket,{type:'supper-result',result:'unavailable'});return;
    }
    const next=applySupperCommand(g.supper,data.command);
    if(next.result==='accepted'){
     if(!gardenStore?.commitSupper(g.id,g.supper.rev,next.state)){send(socket,{type:'supper-result',result:'storage'});return;}
     g.supper=next.state;
    }
    send(socket,{type:'supper-result',result:next.result});
    publishSupper(room);return;
   }
   if(data.type==='survey-act'){
    const g=room.garden;
    if(!g||!member.approved||room.host.socket?.readyState!==WebSocket.OPEN){
     send(socket,{type:'survey-result',result:'unavailable'});return;
    }
    const next=applySurveyCommand(g.survey,data.command);
    if(next.result==='accepted'){
     if(!gardenStore?.commitSurvey(g.id,g.survey.rev,next.state)){send(socket,{type:'survey-result',result:'storage'});return;}
     g.survey=next.state;
    }
    send(socket,{type:'survey-result',result:next.result});
    publishSurvey(room);return;
   }
   if(data.type==='album-act'){
    const g=room.garden;
    if(!g||!member.approved||room.host.socket?.readyState!==WebSocket.OPEN){
     send(socket,{type:'album-result',result:'unavailable'});return;
    }
    const next=applyAlbumCommand(g.album,data.command,room.map,role==='host');
    if(next.result==='accepted'){
     if(!gardenStore?.commitAlbum(g.id,g.album.rev,next.state)){send(socket,{type:'album-result',result:'storage'});return;}
     g.album=next.state;
    }
    send(socket,{type:'album-result',result:next.result});
    publishAlbum(room);return;
   }
   if(data.type==='build-act'){
    const g=room.garden;
    if(!g||!member.approved||room.host.socket?.readyState!==WebSocket.OPEN){
     send(socket,{type:'build-result',result:'unavailable'});return;
    }
    const next=applyBuild(g.build,data.command,role==='host',member.builder===true);
    if(next.result==='accepted'){
     if(!gardenStore?.commitBuild(g.id,g.build.rev,next.state)){send(socket,{type:'build-result',result:'storage'});return;}
     g.build=next.state;
    }
    send(socket,{type:'build-result',result:next.result});
    publishBuild(room);if(next.result==='accepted')rehomeWalkers(room);return;
   }
   if(data.type==='plaza-door-enter'||data.type==='plaza-door-exit'){
    const point=room.walking?.get(member.id);
    if(!member.approved||!point||!room.garden||room.host.socket?.readyState!==WebSocket.OPEN)return;
    const indoors=room.indoors??=new Map();
    if(data.type==='plaza-door-enter'&&!indoors.has(member.id)&&typeof data.i==='number'){
     const facility=plazaDoorway(room.garden.build,data.i,point);if(!facility)return;
     const used=[...indoors.values()].filter(e=>e.facility.i===facility.i).map(e=>e.point);
     indoors.set(member.id,{facility,point:newRoomSpot(used,facility.kind)});
    }else if(data.type==='plaza-door-exit')indoors.delete(member.id);
    else return;
    publishWalkers(room);return;
   }
   if(data.type==='plaza-enter'||data.type==='plaza-walk'||data.type==='plaza-exit'){
    if(!member.approved||room.host.socket?.readyState!==WebSocket.OPEN||!room.garden)return;
    const world=plazaWorld(room);if(!world)return;
    const walking=room.walking??=new Map();
    const current=walking.get(member.id);
    if(data.type==='plaza-enter'&&!current){
     const spawn=getPlazaSpawn(world,walking.values());if(spawn)walking.set(member.id,spawn);
    }else if(data.type==='plaza-exit'){walking.delete(member.id);room.indoors?.delete(member.id);}
    else if(data.type==='plaza-walk'&&current){
     const inside=room.indoors?.get(member.id);
     if(inside){
      const next=indoorStep(inside.facility.kind,inside.point,data.dx,data.dz);
      if(next)inside.point=next;else return;
     }else{
      const next=getPlazaStep(world,current,data.dx,data.dz);
      if(next)walking.set(member.id,next);else return;
     }
    }else if(data.type!=='plaza-enter')return;
    publishWalkers(room);return;
   }
   if(data.type==='exchange-act'){
    const g=room.garden;
    if(!verify||!g||!member.approved||room.host.socket?.readyState!==WebSocket.OPEN){
     send(socket,{type:'exchange-result',result:'unavailable'});return;
    }
    const peers=exchangePeers(room),actor=peers.get(member.id);
    if(!actor){send(socket,{type:'exchange-result',result:'unavailable'});return;}
    const next=applyExchange(g.exchange,data.command,{actor,epoch:exchangeEpoch(room.code),now:t,peers,voided:room.exchangeVoided});
    if(next.result==='accepted'){
     if(!gardenStore?.commitExchange(g.id,g.exchange.rev,next.state)){send(socket,{type:'exchange-result',result:'storage'});return;}
     g.exchange=next.state;
    }
    send(socket,{type:'exchange-result',result:next.result});
    publishExchange(room);return;
   }
   if(data.type==='gift-offer'||data.type==='gift-answer'||data.type==='gift-cancel'){
    if(!member.approved||room.host.socket?.readyState!==WebSocket.OPEN||!room.gifts?.change(member.id,data,t)){
     send(socket,{type:'gift-result',ok:false});return;
    }
    send(socket,{type:'gift-result',ok:true});publishGifts(room);return;
   }
   if(role==='host'){
    if(data.type==='close'){stop(room);return;}
    const guest=typeof data.id==='number'&&Number.isSafeInteger(data.id)?room.guests.get(data.id):null;
    if(guest&&data.type==='approve'){guest.approved=true;room.gifts?.open(guest.id);status(room);return;}
    if(guest?.approved&&room.garden&&data.type==='build-access'&&typeof data.allow==='boolean'){
     guest.builder=data.allow;status(room);return;
    }
    if(guest&&data.type==='remove'){room.guests.delete(guest.id);room.walking?.delete(guest.id);room.indoors?.delete(guest.id);voidExchangeOffers(room,guest);room.gifts?.remove(guest.id);goodbye(guest);status(room);return;}
   }
   if(role==='guest'&&data.type==='leave'){room.guests.delete(member.id);room.walking?.delete(member.id);room.indoors?.delete(member.id);voidExchangeOffers(room,member);room.gifts?.remove(member.id);goodbye(member);status(room);return;}
   send(socket,{type:'denied'});
  });
  socket.on('close',()=>{
   clearTimeout(timer);clearTimeout(credentialTimer);if(!current)return;
   const {room,member}=current;
   if(!rooms.has(room.code)||!active(room,member)||member.socket!==socket)return;
   member.socket=null;if(member===room.host){room.walking?.clear();room.indoors?.clear();}else{room.walking?.delete(member.id);room.indoors?.delete(member.id);}member.absentUntil=Math.min(now()+rejoinMs,room.until);status(room);
  });
 });
 return {listen(port=0){return new Promise<number>((resolve,reject)=>{
  server.once('error',reject);
  server.listen(port,host,()=>{server.off('error',reject);const a=server.address();if(a&&typeof a!=='string')resolve(a.port);else reject(Error('No address'));});
 });},close(){clearInterval(interval);for(const r of rooms.values())stop(r);for(const s of ws.clients)s.terminate();ws.close();return new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}};
}

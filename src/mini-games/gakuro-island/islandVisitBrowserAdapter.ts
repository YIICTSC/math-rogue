import {decodeCottageView,type CottageCommand} from './islandVisitCottages';
import {decodeIslandVisitServer, normalizeIslandVisitCode, readIslandVisitPacket, type IslandVisitClient, type IslandVisitServer,type IslandVisitTreasureAction,type IslandVisitBuildAction,type IslandVisitPondAction,type IslandVisitFarmAction,type IslandVisitCookAction} from './islandVisitWire';
import type {IslandVisitPreview} from './islandVisitPreview';
import type {IslandVisitPanelAdapter, IslandVisitPanelSnapshot} from './islandVisitPanelState';

import {readVisitGiftPacket,type VisitGiftAction,type VisitGiftPacket,type VisitGiftResult} from './islandVisitGiftProtocol';

type Socket = Pick<WebSocket, 'readyState'|'send'|'close'|'addEventListener'>;
type Session = Extract<IslandVisitServer, {type:'session'}>;
export const ISLAND_VISIT_GUEST_RECONNECT_MS=4000;
const idle: IslandVisitPanelSnapshot = Object.freeze({phase:'idle'});

export function islandVisitLoopbackUrl({dev,enabled,port,protocol,hostname}:{
 dev:boolean;enabled:unknown;port:unknown;protocol:string;hostname:string;
}): string|null {
 if(!dev||enabled!=='1'||protocol!=='http:'||hostname!=='127.0.0.1'||
   typeof port!=='string'||!/^[1-9][0-9]{0,4}$/.test(port)||Number(port)>65535)return null;
 return 'ws://127.0.0.1:'+port+'/island-visit-loopback';
}

/** Page-lifetime only. Credentials never enter the view snapshot, browser storage or logs. */
export function createIslandVisitBrowserAdapter({createSocket,project,now=Date.now,cooperativeEnabled=false,giftEnabled=false,farmEnabled=false,cookEnabled=false,cottagesEnabled=false}:{
 createSocket:()=>Socket;project:()=>IslandVisitPreview|null;now?:()=>number;cooperativeEnabled?:boolean;giftEnabled?:boolean;farmEnabled?:boolean;cookEnabled?:boolean;cottagesEnabled?:boolean;
}):IslandVisitPanelAdapter {
 let snapshot:IslandVisitPanelSnapshot=idle, socket:Socket|null=null, credentials:Session|null=null;
 let pendingGift:VisitGiftAction|null=null, giftOutcome:VisitGiftResult|'sending'|undefined, giftTimer:ReturnType<typeof setTimeout>|null=null;
 let pendingCookLeave:Readonly<{round:number;attempt:number}>|null=null;
 let pendingFarmLeave:Readonly<{round:number;attempt:number}>|null=null;
 let pendingBuildLeave:Readonly<{round:number;attempt:number}>|null=null;
 let pendingPondLeave:Readonly<{round:number;attempt:number}>|null=null;
 let pendingTreasureLeave:Readonly<{round:number;attempt:number}>|null=null;
 let guestWatch:ReturnType<typeof setTimeout>|null=null;
 const listeners=new Set<()=>void>();
 const emit=(next:IslandVisitPanelSnapshot)=>{
  if(snapshot.phase==='idle'&&next.phase==='idle')return;
  snapshot=Object.freeze(next);
  for(const listener of listeners)listener();
 };
 function stopGuestWatch(){
  if(guestWatch!==null){clearTimeout(guestWatch);guestWatch=null;}
 }
 function stopGiftTimer(){if(giftTimer!==null){clearTimeout(giftTimer);giftTimer=null;}}
 function disconnect(){
  stopGiftTimer();if(pendingGift)giftOutcome='unavailable';
  stopGuestWatch();
  const old=socket;socket=null;
  try{old?.close();}catch{/* already disconnected */}
 }
 function reset(phase:'idle'|'denied'|'ended'|'expired'){
  pendingGift=null;giftOutcome=undefined;stopGiftTimer();
  credentials=null;pendingTreasureLeave=null;pendingBuildLeave=null;pendingPondLeave=null;pendingFarmLeave=null;pendingCookLeave=null;disconnect();emit(phase==='idle'?idle:{phase});
 }
 function paused(reconnect?:'connecting'|'retry'){
  if(!credentials){reset('denied');return;}
  if(credentials.expiresAt<=now()){reset('expired');return;}
  emit({phase:'paused',role:credentials.role,canResume:socket===null,expiresAt:credentials.expiresAt,...(reconnect&&credentials.role==='guest'?{reconnect}:{})});
 }
 function send(message:IslandVisitClient|CottageCommand|{type:'cottages-listen'}|{type:'gift-command';action:VisitGiftAction}|{type:'gift-enable'}){
  if(socket?.readyState!==1)return false;
  try{socket.send(JSON.stringify(message));return true;}
  catch{disconnect();paused();return false;}
 }
 function consumeGift(msg:VisitGiftPacket){
  if(!credentials||credentials.expiresAt<=now()||(snapshot.phase!=='hosting'&&snapshot.phase!=='viewing'))return;
  if(msg.type==='gift-off'){
   stopGiftTimer();if(pendingGift)giftOutcome='unavailable';
   const {gift:_,...without}=snapshot;emit(without);
  }else if(msg.type==='gift-view')emit({...snapshot,gift:{snapshot:msg.snapshot,outcome:giftOutcome}});
  else if(pendingGift?.request===msg.request){
   stopGiftTimer();giftOutcome=msg.status;
   if(msg.status!=='unavailable')pendingGift=null;
   if(snapshot.gift)emit({...snapshot,gift:{...snapshot.gift,outcome:giftOutcome}});
  }
 }
 function consume(msg:IslandVisitServer,initial:IslandVisitClient) {
  if(msg.type==='session'){
   if(msg.expiresAt<=now()){reset('expired');return;}
   const expected=initial.type==='open'?'host':initial.type==='request'?'guest':credentials?.role;
   if(msg.role!==expected||(initial.type!=='open'&&'code' in initial&&msg.code!==initial.code)){reset('denied');return;}
   stopGuestWatch();
   credentials=msg;
   emit(msg.role==='host'?{phase:'hosting',code:msg.code,expiresAt:msg.expiresAt,guests:Object.freeze([])}:
    {phase:'waiting',expiresAt:msg.expiresAt});
   if(cottagesEnabled)send({type:'cottages-listen'});
   if(giftEnabled)send({type:'gift-enable'});
   if(farmEnabled)send({type:'farm-enable'});
   if(cookEnabled)send({type:'cook-enable'});
   return;
  }
  if(msg.type==='closed'){reset('ended');return;}
  if(msg.type==='denied'){
   // A host with a valid session may have clicked a seat which just went away.
   if(snapshot.phase!=='hosting')reset('denied');
   return;
  }
  if(!credentials||credentials.expiresAt<=now())return;
  if(msg.type==='roster'&&credentials.role==='host'){
   const cottages=snapshot.phase==='hosting'&&snapshot.cottages;
   const retained=snapshot.phase==='hosting'&&snapshot.cooperative,treasure=snapshot.phase==='hosting'&&snapshot.treasure,building=snapshot.phase==='hosting'&&snapshot.building,pond=snapshot.phase==='hosting'&&snapshot.pond,farm=snapshot.phase==='hosting'&&snapshot.farm,cook=snapshot.phase==='hosting'&&snapshot.cook,gift=snapshot.phase==='hosting'&&snapshot.gift;
   emit({phase:'hosting',code:credentials.code,expiresAt:credentials.expiresAt,guests:Object.freeze(msg.guests.map(x=>Object.freeze({...x}))),
    ...(cottages?{cottages}:{}),...(retained?{cooperative:retained}:{}),...(treasure?{treasure}:{}),...(building?{building}:{}),...(pond?{pond}:{}),...(farm?{farm}:{}),...(cook?{cook}:{}),...(gift?{gift}:{})});
  }else if(msg.type==='view'&&credentials.role==='guest'){
   emit({phase:'viewing',map:msg.map,expiresAt:credentials.expiresAt});
  }else if(cooperativeEnabled&&(msg.type==='coop-status'||msg.type==='coop-progress')){
   if(snapshot.phase==='hosting'){
    if(msg.type==='coop-status'&&msg.status==='offered')return;
    emit({...snapshot,cooperative:msg});
   }else if(snapshot.phase==='viewing'){
    if(msg.type==='coop-status'&&msg.status==='too-small')return;
    if(msg.type==='coop-progress'){
     const map=snapshot.map;
     if(!msg.checkpoints.every(p=>p.x<map.width&&p.z<map.height&&map.terrain[p.z*map.width+p.x]===p.terrain))return;
    }
    emit({...snapshot,cooperative:msg});
   }
  }else if(cooperativeEnabled&&(msg.type==='treasure-status'||msg.type==='treasure-offer'||msg.type==='treasure-board')){
   if(snapshot.phase==='hosting'){
    if(msg.type==='treasure-offer'||(msg.type==='treasure-board'&&msg.action!=='none'))return;
    emit({...snapshot,treasure:msg});
   }else if(snapshot.phase==='viewing'){
    if(msg.type==='treasure-status'&&msg.status==='too-small')return;
    if(msg.type==='treasure-board'){
     const {map}=snapshot;
     const isWalkable=({x,z}:{x:number;z:number})=>x<map.width&&z<map.height&&
      map.terrain[z*map.width+x]!=='sea'&&map.terrain[z*map.width+x]!=='river';
     if(!msg.candidates.every(isWalkable)||!isWalkable(msg.clue.origin))return;
    }
    emit({...snapshot,treasure:msg});
    const pending=pendingTreasureLeave;
    if(pending){
     if(msg.type!=='treasure-board'||msg.round!==pending.round)pendingTreasureLeave=null;
     else if(msg.attempt>pending.attempt){
      pendingTreasureLeave={round:msg.round,attempt:msg.attempt};
      send({type:'treasure-leave',...pendingTreasureLeave});
     }
    }
   }
  }else if(cooperativeEnabled&&(msg.type==='build-status'||msg.type==='build-offer'||msg.type==='build-board')){
   if(snapshot.phase==='hosting'){
    if(msg.type==='build-offer'||msg.type==='build-board'&&msg.remaining!==0)return;
    emit({...snapshot,building:msg});
   }else if(snapshot.phase==='viewing'){
    emit({...snapshot,building:msg});
    const pending=pendingBuildLeave;
    if(pending){
     if(msg.type!=='build-board'||msg.round!==pending.round)pendingBuildLeave=null;
     else if(msg.attempt>pending.attempt){
      pendingBuildLeave={round:msg.round,attempt:msg.attempt};
      send({type:'build-leave',...pendingBuildLeave});
     }
    }
   }
  }else if(cooperativeEnabled&&(msg.type==='pond-status'||msg.type==='pond-offer'||msg.type==='pond-board')){
   if(snapshot.phase==='hosting'){
    if(msg.type==='pond-offer'||msg.type==='pond-board'&&msg.cue!==null)return;
    emit({...snapshot,pond:msg});
   }else if(snapshot.phase==='viewing'){
    if(msg.type==='pond-board'&&msg.cue===null)return;
    emit({...snapshot,pond:msg});
    const pending=pendingPondLeave;
    if(pending){
     if(msg.type!=='pond-board'||msg.round!==pending.round)pendingPondLeave=null;
     else if(msg.attempt>pending.attempt){
      pendingPondLeave={round:msg.round,attempt:msg.attempt};
      send({type:'pond-leave',...pendingPondLeave});
     }
    }
   }
  }else if(farmEnabled&&(msg.type==='farm-status'||msg.type==='farm-offer'||msg.type==='farm-board')){
   if(snapshot.phase==='hosting'){
    if(msg.type==='farm-offer'||msg.type==='farm-board'&&msg.beds.some(b=>b.move!==null))return;
    emit({...snapshot,farm:msg});
   }else if(snapshot.phase==='viewing'){
    emit({...snapshot,farm:msg});
    const pending=pendingFarmLeave;
    if(pending){
     if(msg.type!=='farm-board'||msg.round!==pending.round)pendingFarmLeave=null;
     else if(msg.attempt>pending.attempt){
      pendingFarmLeave={round:msg.round,attempt:msg.attempt};send({type:'farm-leave',...pendingFarmLeave});
     }
    }
   }
  }else if(cookEnabled&&(msg.type==='cook-status'||msg.type==='cook-offer'||msg.type==='cook-board')){
   if(snapshot.phase==='hosting'){
    if(msg.type==='cook-offer'||msg.type==='cook-board'&&(msg.role!==null||msg.move!==null))return;
    emit({...snapshot,cook:msg});
   }else if(snapshot.phase==='viewing'){
    emit({...snapshot,cook:msg});
    const pending=pendingCookLeave;
    if(pending){
     if(msg.type!=='cook-board'||msg.round!==pending.round)pendingCookLeave=null;
     else if(msg.attempt>pending.attempt){
      pendingCookLeave={round:msg.round,attempt:msg.attempt};send({type:'cook-leave',...pendingCookLeave});
     }
    }
   }
  }else if(msg.type==='waiting'&&credentials.role==='guest'){
   emit({phase:'waiting',expiresAt:credentials.expiresAt});
  }else if(msg.type==='paused')paused();
 }
 function connect(message:IslandVisitClient,phase:'opening'|'requesting'){
  if(socket!==null)return;
  const guestResume=message.type==='resume'&&credentials?.role==='guest';
  let next:Socket;
  try{next=createSocket();}catch{if(guestResume)paused('retry');else reset('denied');return;}
  socket=next;
  if(guestResume){
   const until=Math.min(ISLAND_VISIT_GUEST_RECONNECT_MS,Math.max(0,(credentials?.expiresAt??0)-now()));
   guestWatch=setTimeout(()=>{if(socket===next){disconnect();paused('retry');}},until);
   paused('connecting');
  }else emit({phase});
  next.addEventListener('open',()=>{if(socket===next&&!send(message)){disconnect();paused(guestResume?'retry':undefined);}});
  next.addEventListener('message',ev=>{
   if(socket!==next)return;
   const raw=readIslandVisitPacket((ev as MessageEvent).data);
   if(cottagesEnabled&&raw&&typeof raw==='object'&&'type' in raw&&(raw.type==='cottages-state'||raw.type==='cottages-unavailable')){
    const cottages=decodeCottageView(raw);
    const current=snapshot;
    if(cottages&&(current.phase==='hosting'||current.phase==='viewing')&&
      (current.phase==='hosting'?cottages.seat===0:cottages.seat>0&&[...cottages.plots,...cottages.positions].every(p=>p.tile<current.map.terrain.length))&&
      cottages.revision>=(current.cottages?.revision??0))emit({...current,cottages});
    return;
   }
   const gift=giftEnabled&&readVisitGiftPacket(raw);
   if(gift){consumeGift(gift);return;}
   const packet=decodeIslandVisitServer(raw);
   if(!packet){reset('denied');return;}
   consume(packet,message);
  });
  const closed=()=>{if(socket===next){
   const failedGuestResume=guestResume&&guestWatch!==null;
   disconnect();paused(failedGuestResume?'retry':undefined);
  }};
  next.addEventListener('close',closed);
  next.addEventListener('error',closed);
 }
 function canStart(){
  return socket===null&&!credentials&&['idle','denied','ended','expired'].includes(snapshot.phase);
 }
 return {
  getSnapshot:()=>snapshot,
  ...(cottagesEnabled?{cottages:(command:CottageCommand)=>{if((snapshot.phase==='hosting'||snapshot.phase==='viewing')&&snapshot.cottages?.revision===command.revision)send(command);}}:{}),
  subscribe(listener){listeners.add(listener);return ()=>{listeners.delete(listener);};},
  open(input){
   if(input.confirmed!==true||!canStart())return;
   const map=project();
   if(!map){reset('denied');return;}
   connect({type:'open',confirmed:true,map},'opening');
  },
  request(value){
   if(!canStart())return;
   const code=normalizeIslandVisitCode(value);
   if(!code){reset('denied');return;}
   connect({type:'request',code},'requesting');
  },
  decide(type,seat){
   if(snapshot.phase!=='hosting'||!credentials||credentials.expiresAt<=now())return;
   if(snapshot.guests.some(g=>g.seat===seat))send({type,seat});
  },
  ...(cookEnabled?{cook(action:IslandVisitCookAction){
   if(!credentials||credentials.expiresAt<=now())return;
   if(action.type==='cook-start'||action.type==='cook-stop'){if(snapshot.phase==='hosting')send(action);return;}
   if(action.type==='cook-enable'||snapshot.phase!=='viewing'||!snapshot.cook||!('round' in action)||!('round' in snapshot.cook))return;
   const cook=snapshot.cook;
   if(action.round!==cook.round||action.attempt!==cook.attempt)return;
   if(action.type==='cook-join'&&cook.type==='cook-offer'&&!cook.full)send(action);
   if(action.type==='cook-leave'&&cook.type==='cook-board'){pendingCookLeave={round:action.round,attempt:action.attempt};send(action);}
   if(action.type==='cook-act'&&cook.type==='cook-board'&&cook.turn===action.turn&&cook.move===action.move)send(action);
  }}:{}),
  ...(farmEnabled?{farm(action:IslandVisitFarmAction){
   if(!credentials||credentials.expiresAt<=now())return;
   if(action.type==='farm-start'||action.type==='farm-stop'){if(snapshot.phase==='hosting')send(action);return;}
   if(action.type==='farm-enable'||snapshot.phase!=='viewing'||!snapshot.farm||!('round' in action)||!('round' in snapshot.farm))return;
   const farm=snapshot.farm;
   if(action.round!==farm.round||action.attempt!==farm.attempt)return;
   if(action.type==='farm-join'&&farm.type==='farm-offer'&&!farm.full)send(action);
   if(action.type==='farm-leave'&&farm.type==='farm-board'){pendingFarmLeave={round:action.round,attempt:action.attempt};send(action);}
   if(action.type==='farm-tend'&&farm.type==='farm-board'&&farm.beds[action.bed].turn===action.turn&&farm.beds[action.bed].move===action.move)send(action);
  }}:{}),
  ...(giftEnabled?{gift(action:VisitGiftAction|'retry'){
   if(!credentials||credentials.expiresAt<=now()||(snapshot.phase!=='hosting'&&snapshot.phase!=='viewing')||!snapshot.gift)return;
   if(action==='retry'){if(!pendingGift||giftOutcome!=='unavailable')return;}
   else{if(pendingGift)return;pendingGift=action;}
   if(!pendingGift)return;
   giftOutcome='sending';emit({...snapshot,gift:{...snapshot.gift,outcome:giftOutcome}});
   if(send({type:'gift-command',action:pendingGift})){
    stopGiftTimer();giftTimer=setTimeout(()=>{
     if((snapshot.phase==='hosting'||snapshot.phase==='viewing')&&snapshot.gift&&pendingGift){
      giftOutcome='unavailable';emit({...snapshot,gift:{...snapshot.gift,outcome:giftOutcome}});
     }
    },4000);
   }
  }}:{}),
  ...(cooperativeEnabled?{cooperate(action:Extract<IslandVisitClient,{type:'coop-start'|'coop-stop'|'coop-join'|'coop-leave'|'coop-observe'}>){
   if(!credentials||credentials.expiresAt<=now())return;
   if(action.type==='coop-start'||action.type==='coop-stop'){if(snapshot.phase==='hosting')send(action);}
   else if(snapshot.phase==='viewing'&&snapshot.cooperative){
    const allowed=action.type==='coop-join'?snapshot.cooperative.type==='coop-status'&&snapshot.cooperative.status==='offered':
      snapshot.cooperative.type==='coop-progress';
    if(allowed)send(action);
   }
  },
  treasure(action:IslandVisitTreasureAction){
   if(!credentials||credentials.expiresAt<=now())return;
   if(action.type==='treasure-start'||action.type==='treasure-stop'){
    if(snapshot.phase==='hosting')send(action);
    return;
   }
   if(snapshot.phase!=='viewing'||!snapshot.treasure||!('round' in action)||!('round' in snapshot.treasure))return;
   const game=snapshot.treasure;
   if(action.round!==game.round||action.attempt!==game.attempt)return;
   if(action.type==='treasure-leave'&&game.type==='treasure-board'){
    pendingTreasureLeave={round:action.round,attempt:action.attempt};
    send(action);return;
   }
   if((action.type==='treasure-join'&&game.type==='treasure-offer')||
     (game.type==='treasure-board'&&((action.type==='treasure-guess'&&game.action==='guess')||
      (action.type==='treasure-confirm'&&game.action==='confirm'))))send(action);
  },
  building(action:IslandVisitBuildAction){
   if(!credentials||credentials.expiresAt<=now())return;
   if(action.type==='build-start'||action.type==='build-stop'){
    if(snapshot.phase==='hosting')send(action);
    return;
   }
   if(snapshot.phase!=='viewing'||!snapshot.building||!('round' in action)||!('round' in snapshot.building))return;
   const game=snapshot.building;
   if(action.round!==game.round||action.attempt!==game.attempt)return;
   if(action.type==='build-leave'&&game.type==='build-board'){
    pendingBuildLeave={round:action.round,attempt:action.attempt};
    send(action);return;
   }
   if(action.type==='build-join'&&game.type==='build-offer'||
     action.type==='build-place'&&game.type==='build-board'&&game.phase==='building'&&game.builders>=2&&game.remaining>0)send(action);
  },
  pond(action:IslandVisitPondAction){
   if(!credentials||credentials.expiresAt<=now())return;
   if(action.type==='insect-start'||action.type==='pond-start'||action.type==='pond-stop'){
    if(snapshot.phase==='hosting')send(action);
    return;
   }
   if(snapshot.phase!=='viewing'||!snapshot.pond||!('round' in action)||!('round' in snapshot.pond))return;
   const game=snapshot.pond;
   if(action.round!==game.round||action.attempt!==game.attempt)return;
   if(action.type==='pond-leave'&&game.type==='pond-board'){
    pendingPondLeave={round:action.round,attempt:action.attempt};
    send(action);return;
   }
   if(action.type==='pond-join'&&game.type==='pond-offer')send(action);
   if('turn' in action&&game.type==='pond-board'&&action.turn===game.turn&&game.anglers>=2&&game.catches<2&&
    (action.type==='pond-cast'?(game.cue==='idle'||game.cue==='missed'):(game.cue==='waiting'||game.cue==='bite')))send(action);
  }}:{}),
  resume(){
   if(snapshot.phase!=='paused'||!snapshot.canResume||!credentials||socket!==null)return;
   if(credentials.expiresAt<=now()){reset('expired');return;}
   connect({type:'resume',code:credentials.code,token:credentials.token},credentials.role==='host'?'opening':'requesting');
  },
  clear(){
   if(credentials)send({type:credentials.role==='host'?'close':'leave'});
   reset('idle');
  },
 };
}

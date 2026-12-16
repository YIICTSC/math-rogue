import {createIslandVisitCook,islandVisitCookView,stepIslandVisitCook,type IslandVisitCook} from './islandVisitCook';
import {createIslandVisitFarm,islandVisitFarmView,stepIslandVisitFarm,type IslandVisitFarm} from './islandVisitFarm';
import {createIslandVisitPond,islandVisitPondView,stepIslandVisitPond,type IslandVisitPond} from './islandVisitPond';
import {decodeIslandVisitClient,isIslandVisitCode,isIslandVisitToken,VISIT_MAX_MS,VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID,VISIT_REJOIN_MS,type IslandVisitClientMessage,type IslandVisitClientOpen,type IslandVisitServerMessage,type IslandVisitTreasureView,type IslandVisitBuildView} from './islandVisitWire';
import {islandVisitWalkStart,type IslandVisitPreview} from './islandVisitPreview';
import {createIslandVisitCooperativeWalk,islandVisitCooperativeWalkSummary,stepIslandVisitCooperativeWalk,
 type IslandVisitCooperativeWalk} from './islandVisitCooperativeWalk';
import {createIslandVisitBuild,islandVisitBuildView,stepIslandVisitBuild,type IslandVisitBuild} from './islandVisitBuild';
import {createIslandVisitTreasure,islandVisitTreasureView,stepIslandVisitTreasure,type IslandVisitTreasure} from './islandVisitTreasure';

type Member=Readonly<{seat:number;token:string;connection:string|null;until:number|null;approved:boolean}>;
export type IslandVisitRoom=Readonly<{
 code:string;map:IslandVisitPreview;host:Member;guests:readonly Member[];
 expiresAt:number;rejoinMs:number;now:number;lastSeat:number;
 cooperativeEnabled?:true;cooperative?:IslandVisitCooperativeWalk;
 treasure?:IslandVisitTreasure;treasureRound?:number;
 building?:IslandVisitBuild;buildRound?:number;
 pond?:IslandVisitPond;pondRound?:number;
 farmEnabled?:true;farm?:IslandVisitFarm;farmRound?:number;
 cookEnabled?:true;cook?:IslandVisitCook;cookRound?:number;
}>;
export type IslandVisitEffect=Readonly<{connection:string;packet:IslandVisitServerMessage;close?:true}>;
export type IslandVisitRoomResult=Readonly<{room:IslandVisitRoom|null;effects:readonly IslandVisitEffect[]}>;
export type IslandVisitRoomEvent=
 |Readonly<{type:'packet';connection:string;message:IslandVisitClientMessage;issuedToken?:string;treasureDraw?:number;now:number}>
 |Readonly<{type:'disconnect';connection:string;now:number}>
 |Readonly<{type:'tick';now:number}>;
type Create=Readonly<{connection:string;code:string;token:string;message:IslandVisitClientOpen;now:number;roomMs?:number;rejoinMs?:number;cooperativeEnabled?:true;farmEnabled?:true;cookEnabled?:true}>;
const clock=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const duration=(d:number,limit:number)=>Number.isSafeInteger(d)&&d>0&&d<=limit;
const validConnection=(s:string)=>typeof s==='string'&&s.length>0&&s.length<=128;
const members=(room:IslandVisitRoom)=>[room.host,...room.guests];
const fresh=(room:IslandVisitRoom,token:unknown):token is string=>isIslandVisitToken(token)&&members(room).every(p=>p.token!==token);
const session=(room:IslandVisitRoom,member:Member):IslandVisitServerMessage=>({
 type:'session',role:member.seat===0?'host':'guest',code:room.code,token:member.token,expiresAt:room.expiresAt,maxPlayers:VISIT_MAX_PLAYERS,
});
const roster=(room:IslandVisitRoom):IslandVisitServerMessage=>({
 type:'roster',guests:room.guests.map(g=>({seat:g.seat,approved:g.approved,connected:g.connection!==null})),
});
const visitorView=(room:IslandVisitRoom,member:Member):IslandVisitServerMessage=>
 !member.approved?{type:'waiting'}:room.host.connection?{type:'view',map:room.map}:{type:'paused'};
function emit(effects:IslandVisitEffect[],connection:string|null,packet:IslandVisitServerMessage,close=false){
 if(connection!==null)effects.push(close?{connection,packet,close:true}:{connection,packet});
}
function update(room:IslandVisitRoom,p:Member):IslandVisitRoom{
 return p.seat===0?{...room,host:p}:{...room,guests:room.guests.map(g=>g.seat===p.seat?p:g)};
}
function treasurePacket(game:IslandVisitTreasure,recipient:Parameters<typeof islandVisitTreasureView>[1]):IslandVisitTreasureView{
 const state=islandVisitTreasureView(game,recipient);
 if(!('round' in state))return {type:'treasure-status',status:'off'};
 if(!('candidates' in state)||!state.clue)return {type:'treasure-offer',round:state.round,attempt:state.attempt};
 return {type:'treasure-board',phase:state.status,round:state.round,attempt:state.attempt,clue:state.clue,candidates:state.candidates,action:state.action};
}
function buildPacket(game:IslandVisitBuild,recipient:Parameters<typeof islandVisitBuildView>[1]):IslandVisitBuildView{
 const s=islandVisitBuildView(game,recipient);
 if(!('round' in s))return {type:'build-status',status:'off'};
 if(!('board' in s))return {type:'build-offer',round:s.round,attempt:s.attempt};
 return {type:'build-board',phase:s.status,blueprint:s.blueprint,round:s.round,attempt:s.attempt,
  board:s.board,builders:s.builders,remaining:s.remaining};
}
function closeRoom(room:IslandVisitRoom,effects:IslandVisitEffect[]):IslandVisitRoomResult{
 for(const p of members(room))emit(effects,p.connection,{type:'closed'},true);
 return {room:null,effects};
}
export function createIslandVisitRoom(options:Create):IslandVisitRoomResult{
 const {connection,code,token,now,roomMs=VISIT_MAX_MS,rejoinMs=VISIT_REJOIN_MS}=options;
 const effects:IslandVisitEffect[]=[];
 const message=decodeIslandVisitClient(options.message);
 if(!validConnection(connection)||!isIslandVisitCode(code)||!isIslandVisitToken(token)||!clock(now)
  ||!duration(roomMs,VISIT_MAX_MS)||!duration(rejoinMs,VISIT_REJOIN_MS)||!clock(now+roomMs)||message?.type!=='open'){
  if(validConnection(connection))emit(effects,connection,{type:'denied'},true);
  return {room:null,effects};
 }
 const host={seat:0,token,connection,until:null,approved:true};
 const room:IslandVisitRoom={code,map:message.map,host,guests:[],expiresAt:now+roomMs,rejoinMs,now,lastSeat:0,
  ...(options.cooperativeEnabled===true?{cooperativeEnabled:true}:{}),...(options.farmEnabled===true?{farmEnabled:true}:{}),...(options.cookEnabled===true?{cookEnabled:true}:{})};
 emit(effects,connection,session(room,host));
 emit(effects,connection,roster(room));
 return {room,effects};
}

/** One deterministic room. The adapter supplies opaque connection keys, clock and fresh random tokens. */
export function stepIslandVisitRoom(input:IslandVisitRoom,event:IslandVisitRoomEvent):IslandVisitRoomResult{
 const effects:IslandVisitEffect[]=[];
 const now=event.now;
 if(!clock(now)||now<input.now)return {room:input,effects};
 // Equal-to-deadline is expired, even if a queued resume reaches us before the sweep.
 if(now>=input.expiresAt||(input.host.until!==null&&now>=input.host.until)){
  const stopped=closeRoom(input,effects);
  // A new socket trying to enter an expired room is not in the terminal fan-out.
  if(event.type==='packet'&&validConnection(event.connection)&&!members(input).some(p=>p.connection===event.connection))
   emit(effects,event.connection,{type:'denied'},true);
  return stopped;
 }
 const guests=input.guests.filter(g=>g.until===null||now<g.until);
 let room:IslandVisitRoom={...input,now,guests};
 const changed=guests.length!==input.guests.length;
 const result=(updateRoster=false,refreshExercise=false,refreshTreasure=refreshExercise,refreshBuilding=refreshExercise,refreshPond=refreshExercise,refreshFarm=refreshExercise,refreshCook=refreshExercise):IslandVisitRoomResult=>{
  if(changed||updateRoster)emit(effects,room.host.connection,roster(room));
  if(room.cooperative){
   const stillJoined=room.cooperative.approvedSeats.filter(seat=>room.guests.some(g=>g.seat===seat&&g.approved));
   if(stillJoined.length!==room.cooperative.approvedSeats.length){
    room={...room,cooperative:stepIslandVisitCooperativeWalk(room.cooperative,{type:'approvals',now,approvedSeats:stillJoined})};
    refreshExercise=true;
   }
  }
  if(refreshExercise&&room.cooperative&&room.host.connection){
   const {checkpoints,complete}=islandVisitCooperativeWalkSummary(room.cooperative);
   const progress={type:'coop-progress',checkpoints,complete} as const;
   emit(effects,room.host.connection,progress);
   for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,
    room.cooperative.approvedSeats.includes(guest.seat)?progress:{type:'coop-status',status:'offered'});
  }
  if(room.treasure){
   const approved=room.guests.filter(g=>g.approved).map(g=>g.seat);
   const old=room.treasure.approved;
   if(approved.length!==old.length||approved.some((seat,i)=>seat!==old[i])){
    room={...room,treasure:stepIslandVisitTreasure(room.treasure,{type:'approvals',now,seats:approved})};
    refreshTreasure=true;
   }
  }
  if(refreshTreasure&&room.treasure&&room.host.connection){
   emit(effects,room.host.connection,treasurePacket(room.treasure,{role:'host'}));
   for(const guest of room.guests)if(guest.approved)
    emit(effects,guest.connection,treasurePacket(room.treasure,{role:'guest',seat:guest.seat}));
  }
  if(room.building){
   const approved=room.guests.filter(g=>g.approved).map(g=>g.seat);
   const old=room.building.approved;
   if(approved.length!==old.length||approved.some((seat,i)=>seat!==old[i])){
    room={...room,building:stepIslandVisitBuild(room.building,{type:'approvals',now,seats:approved})};
    refreshBuilding=true;
   }
  }
  if(refreshBuilding&&room.building&&room.host.connection){
   emit(effects,room.host.connection,buildPacket(room.building,{role:'host'}));
   for(const guest of room.guests)if(guest.approved)
    emit(effects,guest.connection,buildPacket(room.building,{role:'guest',seat:guest.seat}));
  }
  if(room.pond){
   const approved=room.guests.filter(g=>g.approved).map(g=>g.seat);
   const old=room.pond.approved;
   const stepped=approved.length!==old.length||approved.some((seat,i)=>seat!==old[i])?
    stepIslandVisitPond(room.pond,{type:'approvals',now,seats:approved}):stepIslandVisitPond(room.pond,{type:'tick',now});
   if(stepped!==room.pond){room={...room,pond:stepped};refreshPond=true;}
  }
  if(refreshPond&&room.pond&&room.host.connection){
   emit(effects,room.host.connection,islandVisitPondView(room.pond,{role:'host'}));
   for(const guest of room.guests)if(guest.approved)
    emit(effects,guest.connection,islandVisitPondView(room.pond,{role:'guest',seat:guest.seat}));
  }
  if(room.farm){
   const approved=room.guests.filter(g=>g.approved).map(g=>g.seat);
   const different=approved.length!==room.farm.approved.length||approved.some((seat,i)=>seat!==room.farm!.approved[i]);
   const stepped=stepIslandVisitFarm(room.farm,different?{type:'approvals',now,seats:approved}:{type:'tick',now});
   if(stepped!==room.farm){room={...room,farm:stepped};refreshFarm=true;}
  }
  if(refreshFarm&&room.farm&&room.host.connection){
   emit(effects,room.host.connection,islandVisitFarmView(room.farm,{role:'host'}));
   for(const guest of room.guests)if(guest.approved)
    emit(effects,guest.connection,islandVisitFarmView(room.farm,{role:'guest',seat:guest.seat}));
  }
  if(room.cook){
   const approved=room.guests.filter(g=>g.approved).map(g=>g.seat);
   const different=approved.length!==room.cook.approved.length||approved.some((seat,i)=>seat!==room.cook!.approved[i]);
   const stepped=stepIslandVisitCook(room.cook,different?{type:'approvals',now,seats:approved}:{type:'tick',now});
   if(stepped!==room.cook){room={...room,cook:stepped};refreshCook=true;}
  }
  if(refreshCook&&room.cook&&room.host.connection){
   emit(effects,room.host.connection,islandVisitCookView(room.cook,{role:'host'}));
   for(const guest of room.guests)if(guest.approved)
    emit(effects,guest.connection,islandVisitCookView(room.cook,{role:'guest',seat:guest.seat}));
  }
  return {room,effects};
 };
 if(event.type==='tick'||!validConnection(event.connection))return result();
 const {connection}=event;
 const actor=members(room).find(p=>p.connection===connection);
 if(event.type==='disconnect'){
  if(!actor)return result();
  const until=now+Math.min(room.rejoinMs,room.expiresAt-now);
  room=update(room,{...actor,connection:null,until});
  if(actor.seat===0)for(const g of room.guests)if(g.approved)emit(effects,g.connection,{type:'paused'});
  return result(actor.seat!==0);
 }
 const deny=(close=!actor):IslandVisitRoomResult=>{emit(effects,connection,{type:'denied'},close);return result();};
 const message=decodeIslandVisitClient(event.message);
 if(!message)return deny();
 switch(message.type){
 case 'open':return deny();
 case 'request':{
  if(actor||message.code!==room.code||room.host.connection===null||room.guests.length>=VISIT_MAX_PLAYERS-1
   ||room.lastSeat>=VISIT_MAX_SEAT_ID||!fresh(room,event.issuedToken))return deny();
  const guest:Member={seat:room.lastSeat+1,token:event.issuedToken,connection,until:null,approved:false};
  room={...room,guests:[...room.guests,guest],lastSeat:guest.seat};
  emit(effects,connection,session(room,guest));emit(effects,connection,{type:'waiting'});
  return result(true);
 }
 case 'resume':{
  if(actor||message.code!==room.code||!fresh(room,event.issuedToken))return deny();
  const p=members(room).find(m=>m.connection===null&&m.until!==null&&now<m.until&&m.token===message.token);
  if(!p)return deny();
  const joined:Member={...p,connection,token:event.issuedToken,until:null};
  room=update(room,joined);
  emit(effects,connection,session(room,joined));
  if(joined.seat===0){
   for(const g of room.guests)if(g.approved)emit(effects,g.connection,visitorView(room,g));
  }else emit(effects,connection,visitorView(room,joined));
  return result(true,true);
 }
 case 'approve':case 'decline':case 'revoke':{
  if(actor?.seat!==0)return deny();
  const guest=room.guests.find(g=>g.seat===message.seat);
  if(!guest||(message.type==='revoke'?!guest.approved:guest.approved))return deny();
  if(message.type==='approve'){
   // The host should actively approve a connected visitor, not a stale roster row.
   if(guest.connection===null)return deny();
   const approved={...guest,approved:true};
   room=update(room,approved);
   emit(effects,approved.connection,visitorView(room,approved));
  }else{
   room={...room,guests:room.guests.filter(g=>g!==guest)};
   emit(effects,guest.connection,{type:'closed'},true);
  }
  return result(true,message.type==='approve');
 }
 case 'leave':{
  if(!actor||actor.seat===0)return deny();
  room={...room,guests:room.guests.filter(g=>g!==actor)};
  emit(effects,connection,{type:'closed'},true);
  return result(true);
 }
 case 'coop-start':{
  if(room.cooperativeEnabled!==true||actor?.seat!==0||room.cooperative||room.treasure||room.building||room.pond||room.farm||room.cook)return result();
  const spawn=islandVisitWalkStart(room.map);
  const cooperative=spawn&&createIslandVisitCooperativeWalk(room.map,spawn,now,room.expiresAt);
  if(!cooperative){emit(effects,connection,{type:'coop-status',status:'too-small'});return result();}
  room={...room,cooperative};
  return result(false,true);
 }
 case 'coop-stop':{
  if(actor?.seat!==0||!room.cooperative)return result();
  const {cooperative:_removed,...ordinaryRoom}=room;
  room=ordinaryRoom;
  emit(effects,connection,{type:'coop-status',status:'off'});
  for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,{type:'coop-status',status:'off'});
  return result();
 }
 case 'coop-join':case 'coop-leave':{
  const game=room.cooperative;
  if(!game||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  const joined=game.approvedSeats.includes(actor.seat);
  if(joined===(message.type==='coop-join'))return result();
  const approvedSeats=joined?game.approvedSeats.filter(s=>s!==actor.seat):[...game.approvedSeats,actor.seat];
  room={...room,cooperative:stepIslandVisitCooperativeWalk(game,{type:'approvals',now,approvedSeats})};
  return result(false,true);
 }
 case 'coop-observe':{
  const game=room.cooperative;
  if(!game||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  const next=stepIslandVisitCooperativeWalk(game,{type:'observe',now,seat:actor.seat,checkpoint:message.checkpoint});
  if(next===game)return result();
  room={...room,cooperative:next};
  return result(false,true);
 }
 case 'treasure-start':{
  if(room.cooperativeEnabled!==true||actor?.seat!==0||room.cooperative||room.treasure||room.building||room.pond||room.farm||room.cook||event.treasureDraw===undefined)return result();
  const treasureRound=(room.treasureRound??0)+1;
  const treasure=createIslandVisitTreasure(room.map,now,room.expiresAt,treasureRound,event.treasureDraw);
  if(!treasure){emit(effects,connection,{type:'treasure-status',status:'too-small'});return result();}
  room={...room,treasureRound,treasure};
  return result(false,false,true);
 }
 case 'treasure-stop':{
  if(actor?.seat!==0||!room.treasure)return result();
  const {treasure:_removed,...ordinaryRoom}=room;
  room=ordinaryRoom;
  emit(effects,connection,{type:'treasure-status',status:'off'});
  for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,{type:'treasure-status',status:'off'});
  return result();
 }
 case 'treasure-join':case 'treasure-leave':case 'treasure-guess':case 'treasure-confirm':{
  const game=room.treasure;
  if(!game||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  // Refresh only the affected guest when a withdrawal raced with an updated board. The adapter
  // may retry a user-initiated withdrawal; never upgrade a delayed command at the room boundary.
  if(message.type==='treasure-leave'&&message.round===game.round&&message.attempt!==game.attempt){
   emit(effects,connection,treasurePacket(game,{role:'guest',seat:actor.seat}));
   return result();
  }
  const input={now,seat:actor.seat,round:message.round,attempt:message.attempt};
  const next=stepIslandVisitTreasure(game,message.type==='treasure-join'?{...input,type:'join'}:
   message.type==='treasure-leave'?{...input,type:'leave'}:
   'candidate' in message?{...input,type:message.type==='treasure-guess'?'guess':'confirm',candidate:message.candidate}:
   {...input,type:'tick'});
  if(next===game)return result();
  room={...room,treasure:next};
  return result(false,false,true);
 }
 case 'build-start':{
  if(room.cooperativeEnabled!==true||actor?.seat!==0||room.cooperative||room.treasure||room.building||room.pond||room.farm||room.cook)return result();
  const buildRound=(room.buildRound??0)+1;
  const building=createIslandVisitBuild(message.blueprint,now,room.expiresAt,buildRound);
  if(!building)return result();
  room={...room,buildRound,building};
  return result(false,false,false,true);
 }
 case 'build-stop':{
  if(actor?.seat!==0||!room.building)return result();
  const {building:_closed,...ordinaryRoom}=room;
  room=ordinaryRoom;
  emit(effects,connection,{type:'build-status',status:'off'});
  for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,{type:'build-status',status:'off'});
  return result();
 }
 case 'build-join':case 'build-leave':case 'build-place':{
  const game=room.building;
  if(!game||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  if(message.type==='build-leave'&&message.round===game.round&&message.attempt!==game.attempt){
   emit(effects,connection,buildPacket(game,{role:'guest',seat:actor.seat}));
   return result();
  }
  const input={now,seat:actor.seat,round:message.round,attempt:message.attempt};
  const next=stepIslandVisitBuild(game,message.type==='build-join'?{...input,type:'join'}:
   message.type==='build-leave'?{...input,type:'leave'}:
   'cell' in message?{...input,type:'place',cell:message.cell,material:message.material}:{type:'tick',now});
  if(next===game)return result();
  room={...room,building:next};
  return result(false,false,false,true);
 }
 case 'insect-start':case 'pond-start':{
  if(room.cooperativeEnabled!==true||actor?.seat!==0||room.cooperative||room.treasure||room.building||room.pond||room.farm||room.cook)return result();
  const pondRound=(room.pondRound??0)+1;
  const pond=createIslandVisitPond(now,room.expiresAt,pondRound,message.type==='insect-start'?'insects':'fish');
  if(!pond)return result();
  room={...room,pondRound,pond};
  return result(false,false,false,false,true);
 }
 case 'pond-stop':{
  if(actor?.seat!==0||!room.pond)return result();
  const {pond:_closed,...ordinaryRoom}=room;
  room=ordinaryRoom;
  emit(effects,connection,{type:'pond-status',status:'off'});
  for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,{type:'pond-status',status:'off'});
  return result();
 }
 case 'pond-join':case 'pond-leave':case 'pond-cast':case 'pond-reel':{
  const game=room.pond;
  if(!game||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  if(message.type==='pond-leave'&&message.round===game.round&&message.attempt!==game.attempt){
   emit(effects,connection,islandVisitPondView(game,{role:'guest',seat:actor.seat}));
   return result();
  }
  const input={now,seat:actor.seat,round:message.round,attempt:message.attempt};
  const next=stepIslandVisitPond(game,'turn' in message?{...input,turn:message.turn,type:message.type==='pond-cast'?'cast':'reel'}:
   {...input,type:message.type==='pond-join'?'join':'leave'});
  if(next===game)return result();
  room={...room,pond:next};
  return result(false,false,false,false,true);
 }
 case 'farm-enable':{
  if(room.farmEnabled!==true||!room.farm||!room.host.connection||!actor?.approved)return result();
  emit(effects,connection,islandVisitFarmView(room.farm,actor.seat===0?{role:'host'}:{role:'guest',seat:actor.seat}));
  return result();
 }
 case 'farm-start':{
  if(room.farmEnabled!==true||room.cooperativeEnabled!==true||actor?.seat!==0||room.cooperative||room.treasure||room.building||room.pond||room.farm||room.cook)return result();
  const farmRound=(room.farmRound??0)+1,farm=createIslandVisitFarm(now,room.expiresAt,farmRound);
  if(!farm)return result();room={...room,farm,farmRound};
  return result(false,false,false,false,false,true);
 }
 case 'farm-stop':{
  if(actor?.seat!==0||!room.farm)return result();
  const {farm:_closed,...ordinaryRoom}=room;room=ordinaryRoom;
  emit(effects,connection,{type:'farm-status',status:'off'});
  for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,{type:'farm-status',status:'off'});
  return result();
 }
 case 'farm-join':case 'farm-leave':case 'farm-tend':{
  const farm=room.farm;
  if(!farm||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  if(message.type==='farm-leave'&&message.round===farm.round&&message.attempt!==farm.attempt){
   emit(effects,connection,islandVisitFarmView(farm,{role:'guest',seat:actor.seat}));
   return result();
  }
  const key={now,seat:actor.seat,round:message.round,attempt:message.attempt};
  const event=message.type==='farm-tend'?{...key,type:'tend' as const,bed:message.bed,turn:message.turn,move:message.move}:
   {...key,type:message.type==='farm-join'?'join' as const:'leave' as const};
  const next=stepIslandVisitFarm(farm,event);
  if(next===farm)return result();
  room={...room,farm:next};return result(false,false,false,false,false,true);
 }
 case 'cook-enable':{
  if(room.cookEnabled!==true||!room.cook||!room.host.connection||!actor?.approved)return result();
  emit(effects,connection,islandVisitCookView(room.cook,actor.seat===0?{role:'host'}:{role:'guest',seat:actor.seat}));
  return result();
 }
 case 'cook-start':{
  if(room.cookEnabled!==true||room.cooperativeEnabled!==true||actor?.seat!==0||room.cooperative||room.treasure||room.building||room.pond||room.farm||room.cook)return result();
  const cookRound=(room.cookRound??0)+1,cook=createIslandVisitCook(now,room.expiresAt,cookRound);
  if(!cook)return result();room={...room,cook,cookRound};
  return result(false,false,false,false,false,false,true);
 }
 case 'cook-stop':{
  if(actor?.seat!==0||!room.cook)return result();
  const {cook:_closed,...ordinaryRoom}=room;room=ordinaryRoom;
  emit(effects,connection,{type:'cook-status',status:'off'});
  for(const guest of room.guests)if(guest.approved)emit(effects,guest.connection,{type:'cook-status',status:'off'});
  return result();
 }
 case 'cook-join':case 'cook-leave':case 'cook-act':{
  const cook=room.cook;
  if(!cook||!room.host.connection||!actor?.approved||actor.seat===0)return result();
  if(message.type==='cook-leave'&&message.round===cook.round&&message.attempt!==cook.attempt){
   emit(effects,connection,islandVisitCookView(cook,{role:'guest',seat:actor.seat}));
   return result();
  }
  const key={now,seat:actor.seat,round:message.round,attempt:message.attempt};
  const event=message.type==='cook-act'?{...key,type:'act' as const,turn:message.turn,move:message.move}:
   {...key,type:message.type==='cook-join'?'join' as const:'leave' as const};
  const next=stepIslandVisitCook(cook,event);
  if(next===cook)return result();
  room={...room,cook:next};return result(false,false,false,false,false,false,true);
 }
 case 'close':return actor?.seat===0?closeRoom(room,effects):deny();
 }
}

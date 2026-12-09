import {CREATE_PROJECT_MAX_PLAYERS,parseCreateProjectMetadata} from './projectMetadata';
import type {InvitePreviewV2Status} from './invitePreviewV2';
import type {OnlinePublicationV1} from './onlinePublication';

type Seating=OnlinePublicationV1['seating'];
type Role='player'|'spectator';
type Phase='lobby'|'playing'|'closed';
export const ONLINE_ROOM_RECONNECT_GRACE_MS=120_000;
export type OnlineRoomOccupant=Readonly<{
  id:string;role:Role;ready:boolean;connected:boolean;reservedUntil:number|null;
}>;
export type OnlineRoomState=Readonly<{
  phase:Phase;hostId:string;minimum:number;capacity:number;title?:string;lateJoin:Seating['lateJoin'];
  occupants:readonly OnlineRoomOccupant[];checkedAt:number;
}>;
export type OnlineRoomEvent=
  | {type:'join'|'disconnect'|'leave'|'start'|'close';id:string}
  | {type:'ready';id:string;ready:boolean};
export type OnlineRoomError=
  |'invalid-event'|'invalid-time'|'closed'|'host-away'|'full'|'late-closed'
  |'already-connected'|'not-connected'|'not-host'|'wrong-phase'|'not-player'
  |'below-minimum'|'not-ready';
export type OnlineRoomResult=
  | Readonly<{ok:true;state:OnlineRoomState;outcome:'joined-player'|'joined-spectator'|'resumed'|'disconnected'|'left'|'ready'|'started'|'closed'}>
  | Readonly<{ok:false;state:OnlineRoomState;reason:OnlineRoomError}>;
export type OnlineRoomSummary=Readonly<{
  /** Display-only. Older hosts omit it; never used for admission. */
  title?:string;
  /** Includes host seat, spectators, and live reservations so preview == admission. */
  players:number;
  capacity:number;availableSeats:number;
  connectedPlayers:number;readyPlayers:number;phase:Phase;
  /** A fresh guest admission policy; existing connections may resume despite closure. */
  admission:'player'|'spectator'|'none';
  /** 'closed' means no fresh admissions; inspect phase separately for match end. */
  status:InvitePreviewV2Status;
  canStart:boolean;
}>;

const validTime=(stamp:number)=>Number.isSafeInteger(stamp)&&stamp>=0&&stamp<=Number.MAX_SAFE_INTEGER-ONLINE_ROOM_RECONNECT_GRACE_MS;
const validId=(id:unknown):id is string=>typeof id==='string'&&id.length>0&&id.length<=128&&id.trim()===id&&!/[\u0000-\u001f\u007f]/.test(id);
const seal=(state:OnlineRoomState):OnlineRoomState=>Object.freeze({...state,occupants:Object.freeze(state.occupants.map(seat=>Object.freeze(seat)))});
const hostIsConnected=(state:OnlineRoomState)=>state.occupants.some(seat=>seat.id===state.hostId&&seat.connected);
const hostSeat=(id:string):OnlineRoomOccupant=>({id,role:'player',ready:true,connected:true,reservedUntil:null});

/** Keep an old, absent or malformed wire title out of presentation. */
export function readOnlineRoomTitle(value:unknown):string|undefined {
  return parseCreateProjectMetadata({version:1,title:value,description:'',thumbnailKey:null,
    genre:'build',minPlayers:1,maxPlayers:1,timeLimitSeconds:null})?.title;
}

/** Use the authoritative transport's total seat limit (which includes its host).
 * An infeasible minimum does not silently change or become less restrictive. */
export function createOnlineRoomLifecycle(seating:Seating,hostId:string,transportTotalSeats:number,now:number,publicationTitle?:string):OnlineRoomState|null{
  if(!seating||!validId(hostId)||!validTime(now)||seating.hostCounts!==true||
    !Number.isSafeInteger(seating.minimum)||!Number.isSafeInteger(seating.maximum)||seating.minimum<1||
    seating.maximum<seating.minimum||seating.maximum>CREATE_PROJECT_MAX_PLAYERS||
    !Number.isSafeInteger(transportTotalSeats)||transportTotalSeats<1||
    !['join','spectate','closed'].includes(seating.lateJoin))return null;
  const capacity=Math.min(seating.maximum,transportTotalSeats,CREATE_PROJECT_MAX_PLAYERS);
  if(capacity<seating.minimum)return null;
  const title=readOnlineRoomTitle(publicationTitle);
  return seal({phase:'lobby',hostId,minimum:seating.minimum,capacity,lateJoin:seating.lateJoin,
    ...(title===undefined?{}:{title}),
    occupants:[hostSeat(hostId)],checkedAt:now});
}

export function advanceOnlineRoom(state:OnlineRoomState,now:number):OnlineRoomState{
  if(!validTime(now)||now<=state.checkedAt||state.phase==='closed')return state;
  const occupants=state.occupants.filter(seat=>seat.connected||(seat.reservedUntil!==null&&seat.reservedUntil>now));
  if(!occupants.some(seat=>seat.id===state.hostId))
    return seal({...state,phase:'closed',occupants:[],checkedAt:now});
  return seal({...state,occupants,checkedAt:now});
}

function admission(state:OnlineRoomState):OnlineRoomSummary['admission']{
  if(state.phase==='closed'||!hostIsConnected(state))return 'none';
  if(state.phase==='lobby'||state.lateJoin==='join')return 'player';
  return state.lateJoin==='spectate'?'spectator':'none';
}
export function inspectOnlineRoom(state:OnlineRoomState,now=state.checkedAt):OnlineRoomSummary{
  const current=advanceOnlineRoom(state,now);
  const players=current.occupants.length;
  const connected=current.occupants.filter(seat=>seat.connected&&seat.role==='player');
  const readyPlayers=connected.filter(seat=>seat.ready).length;
  const route=admission(current);
  const status=route==='none'
    ?current.phase==='closed'||hostIsConnected(current)?'closed':'preparing'
    :players>=current.capacity?'full':'open';
  return Object.freeze({
    ...(current.title===undefined?{}:{title:current.title}),
    players,capacity:current.capacity,availableSeats:route==='none'?0:current.capacity-players,
    connectedPlayers:connected.length,readyPlayers,phase:current.phase,admission:players>=current.capacity?'none':route,status,
    canStart:current.phase==='lobby'&&hostIsConnected(current)&&connected.length>=current.minimum&&readyPlayers===connected.length,
  });
}

/** Apply only host/server-authenticated stable identities, not arbitrary client
 * ID strings or stale socket-close callbacks. The connection layer owns proof
 * of identity and preventing an obsolete socket from changing the same seat.
 * Feed result.state back even after rejection to retain elapsed reservations. */
export function applyOnlineRoomEvent(state:OnlineRoomState,event:OnlineRoomEvent,now:number):OnlineRoomResult{
  if(!validTime(now)||now<state.checkedAt)return {ok:false,state,reason:'invalid-time'};
  let current=advanceOnlineRoom(state,now);
  const reject=(reason:OnlineRoomError):OnlineRoomResult=>({ok:false,state:current,reason});
  const accept=(outcome:Extract<OnlineRoomResult,{ok:true}>['outcome'],next:OnlineRoomState=current):OnlineRoomResult=>{
    current=seal(next);return {ok:true,state:current,outcome};
  };
  if(!event||!validId(event.id)||!['join','ready','disconnect','leave','start','close'].includes(event.type))return reject('invalid-event');
  if(current.phase==='closed')return reject('closed');
  const seat=current.occupants.find(seat=>seat.id===event.id);
  const replace=(occupant:OnlineRoomOccupant)=>current.occupants.map(s=>s.id===occupant.id?occupant:s);

  if(event.type==='join'){
    if(seat?.connected)return reject('already-connected');
    // A reservation is already counted, so it is not a new join. In particular
    // a closed late-join policy does not silently turn someone into a spectator.
    if(seat)return accept('resumed',{...current,occupants:replace({...seat,connected:true,reservedUntil:null})});
    if(!hostIsConnected(current))return reject('host-away');
    const role=admission(current);
    if(role==='none')return reject('late-closed');
    if(current.occupants.length>=current.capacity)return reject('full');
    return accept(role==='player'?'joined-player':'joined-spectator',{
      ...current,occupants:[...current.occupants,{id:event.id,role,ready:false,connected:true,reservedUntil:null}],
    });
  }
  if(event.type==='close'){
    if(event.id!==current.hostId)return reject('not-host');
    return accept('closed',{...current,phase:'closed',occupants:[]});
  }
  if(event.type==='start'){
    if(event.id!==current.hostId)return reject('not-host');
    if(!hostIsConnected(current))return reject('host-away');
    if(current.phase!=='lobby')return reject('wrong-phase');
    const summary=inspectOnlineRoom(current,now);
    if(summary.connectedPlayers<current.minimum)return reject('below-minimum');
    if(!summary.canStart)return reject('not-ready');
    return accept('started',{...current,phase:'playing'});
  }
  if(event.type==='leave'){
    if(!seat)return reject('not-connected');
    if(seat.id===current.hostId)return accept('closed',{...current,phase:'closed',occupants:[]});
    return accept('left',{...current,occupants:current.occupants.filter(s=>s.id!==seat.id)});
  }
  if(!seat?.connected)return reject('not-connected');
  if(event.type==='disconnect')return accept('disconnected',{
    ...current,occupants:replace({...seat,connected:false,reservedUntil:now+ONLINE_ROOM_RECONNECT_GRACE_MS}),
  });
  if(event.type==='ready'){
    if(typeof event.ready!=='boolean')return reject('invalid-event');
    if(seat.role!=='player')return reject('not-player');
    if(current.phase!=='lobby')return reject('wrong-phase');
    return accept('ready',{...current,occupants:replace({...seat,ready:event.ready})});
  }
  return reject('invalid-event');
}

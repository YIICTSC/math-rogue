import {canWalk,getConditions,getIslandForState,INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {bambooMap,beginBambooTrip,canWalkBamboo,finishBambooTrip,gatherOnBambooTrip,moveOnBambooTrip,type BambooTrip} from './islandBambooExpedition';

interface ActiveBambooTrip extends BambooTrip {readonly day:number;readonly revision:number;readonly phase:'on-island'}
export type BambooExpeditionSave=Readonly<{lastDay:number;maxDay:number;active?:ActiveBambooTrip}>;
export type BambooTripReceipt=Readonly<{key:string;revision:number}>;
type Failure='need-home-dock'|'already-sailed'|'active-trip'|'no-trip'|'stale'|'clock-rollback'|'expired'|'invalid-move'|'not-gathered'|'need-island-dock'|'busy';
export type BambooExpeditionResult=
 |{code:Failure;state:IslandState}
 |{code:'departed'|'moved'|'gathered';state:IslandState;receipt:BambooTripReceipt}
 |{code:'returned'|'abandoned';state:IslandState;wood:number;leftBehind:number};
export const emptyBambooExpedition=():BambooExpeditionSave=>({lastDay:0,maxDay:0});
const MAX_DAY=100_000,MAX_REVISION=100_000;
const validDay=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1&&v<=MAX_DAY;
const validRevision=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=MAX_REVISION;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const homeDock=(state:IslandState)=>{
 const w=getIslandForState(state),dock=w.entities.find(e=>e.id==='dock'&&e.kind==='dock');
 return dock&&canWalk(w,dock)?{x:dock.x,z:dock.z}:null;
};
const tripOwner=(state:IslandState)=>JSON.stringify([state.seed,state.mode,state.createdAt]);
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const dist=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const reject=(state:IslandState,code:Failure):BambooExpeditionResult=>({state,code});
const woodRoom=(state:IslandState)=>Math.max(0,INVENTORY_LIMIT-state.inventory.wood);
export function bambooTripReceipt(state:IslandState):BambooTripReceipt|null {
 const active=state.bambooExpedition.active;
 return active?{key:active.key,revision:active.revision}:null;
}
function changeTrip(state:IslandState,active:ActiveBambooTrip,code:'departed'|'moved'|'gathered'):BambooExpeditionResult {
 const day=getConditions(state).day;
 const next={...state,bambooExpedition:{lastDay:active.day,maxDay:Math.max(state.bambooExpedition.maxDay,active.day,validDay(day)?day:0),active}};
 return {code,state:next,receipt:{key:active.key,revision:active.revision}};
}
function validate(state:IslandState,receipt:BambooTripReceipt):{trip:ActiveBambooTrip}|{error:Failure} {
 const trip=state.bambooExpedition.active;
 if(!trip)return {error:'no-trip'};
 if(trip.key!==receipt?.key||trip.revision!==receipt?.revision)return {error:'stale'};
 return {trip};
}

/** Read-only boarding gate shared by the pier's desk and the voyage commit. */
export function bambooBoarding(state:IslandState):{code:'ready';day:number;dock:IslandPoint}|{code:Failure}{
 const day=getConditions(state).day,ledger=state.bambooExpedition;
 if(ledger.active)return {code:'active-trip'};
 if(!validDay(day)||day<ledger.maxDay)return {code:'clock-rollback'};
 if(day===ledger.lastDay)return {code:'already-sailed'};
 const dock=homeDock(state),world=getIslandForState(state);
 if(!dock||!canWalk(world,state.position)||dist(state.position,dock)>1)return {code:'need-home-dock'};
 return {code:'ready',day,dock};
}
export function departBambooExpedition(state:IslandState):BambooExpeditionResult {
 const boarding=bambooBoarding(state);if(boarding.code!=='ready')return reject(state,boarding.code);
 const {day,dock}=boarding;
 const trip=beginBambooTrip(tripOwner(state),day);
 if(!trip)return reject(state,'clock-rollback');
 return changeTrip({...state,position:dock},{...trip,day,revision:0,phase:'on-island'},'departed');
}
export function moveBambooExpedition(state:IslandState,receipt:BambooTripReceipt,target:IslandPoint):BambooExpeditionResult {
 const valid=validate(state,receipt);if('error' in valid)return reject(state,valid.error);
 const trip=valid.trip;
 if(trip.revision>=MAX_REVISION)return reject(state,'busy'); // emergency return remains available
 const next=moveOnBambooTrip(trip,target);
 if(next===trip)return reject(state,'invalid-move');
 return changeTrip(state,{...next,day:trip.day,revision:trip.revision+1,phase:'on-island'},'moved');
}
export function gatherBambooExpedition(state:IslandState,receipt:BambooTripReceipt,siteId:string):BambooExpeditionResult {
 const valid=validate(state,receipt);if('error' in valid)return reject(state,valid.error);
 const trip=valid.trip,day=getConditions(state).day;
 if(day<state.bambooExpedition.maxDay||day<trip.day)return reject(state,'clock-rollback');
 if(day>trip.day)return reject(state,'expired');
 if(trip.revision>=MAX_REVISION)return reject(state,'busy');
 const next=gatherOnBambooTrip(trip,siteId);
 if(next===trip)return reject(state,'not-gathered');
 return changeTrip(state,{...next,day,revision:trip.revision+1,phase:'on-island'},'gathered');
}
function closeTrip(state:IslandState,trip:ActiveBambooTrip,abandon:boolean):BambooExpeditionResult {
 const day=getConditions(state).day;
 const wood=abandon?0:Math.min(trip.picked.length,woodRoom(state));
 const base=getIslandForState(state),dock=homeDock(state)??base.spawn;
 return {code:abandon?'abandoned':'returned',wood,leftBehind:trip.picked.length-wood,state:{
  ...state,position:dock,
  inventory:wood?{...state.inventory,wood:state.inventory.wood+wood}:state.inventory,
  // Closing an old journey on a new day doesn't spend that new day's voyage.
  bambooExpedition:{lastDay:trip.day,maxDay:Math.max(state.bambooExpedition.maxDay,trip.day,validDay(day)?day:0)},
 }};
}
export function returnBambooExpedition(state:IslandState,receipt:BambooTripReceipt):BambooExpeditionResult {
 const valid=validate(state,receipt);if('error' in valid)return reject(state,valid.error);
 if(finishBambooTrip(valid.trip)===valid.trip)return reject(state,'need-island-dock');
 return closeTrip(state,valid.trip,false);
}
/** Explicit emergency exit. Dismissing a dialog does not call this. */
export function abandonBambooExpedition(state:IslandState,receipt:BambooTripReceipt):BambooExpeditionResult {
 const valid=validate(state,receipt);if('error' in valid)return reject(state,valid.error);
 return closeTrip(state,valid.trip,true);
}

/** Read v1 without trusting serialized keys, quantities, or off-map positions. */
export function parseBambooExpedition(raw:unknown,state:IslandState):BambooExpeditionSave {
 if(raw===undefined)return emptyBambooExpedition();
 const day=getConditions(state).day;
 const contents=record(raw)?raw:{};
 const candidate=record(contents.active)?contents.active:null;
 const last=validDay(contents.lastDay)||contents.lastDay===0?contents.lastDay:validDay(day)?day:0;
 const activeDay=validDay(candidate?.day)?candidate.day:0;
 const lastDay=Math.max(last,activeDay);
 const suppliedMax=validDay(contents.maxDay)?contents.maxDay:0;
 const maxDay=Math.max(lastDay,suppliedMax,lastDay>0&&validDay(day)?day:0);
 if(!candidate||!activeDay||activeDay!==lastDay||activeDay!==last||!homeDock(state)||!validRevision(candidate.revision))return {lastDay,maxDay};
 const initial=beginBambooTrip(tripOwner(state),activeDay);
 if(!initial||candidate.key!==initial.key||candidate.phase!=='on-island')return {lastDay,maxDay};
 const map=bambooMap(initial.key);
 const position=record(candidate.position)?{x:candidate.position.x as number,z:candidate.position.z as number}:null;
 const onLand=position&&canWalkBamboo(map,position);
 const validIds=new Set(map.harvests.map(site=>site.id));
 const picked=onLand&&Array.isArray(candidate.picked)?[...new Set(candidate.picked.slice(0,16).filter((id):id is string=>typeof id==='string'&&validIds.has(id)))].slice(0,candidate.revision):[];
 return {lastDay,maxDay,active:{...initial,phase:'on-island',day:activeDay,revision:candidate.revision,
   position:onLand&&position?position:map.dock,picked}};
}

/** Remember observed days once this island has used the dock; a roll-back cannot re-open them. */
export function observeBambooDay(state:IslandState):IslandState {
 if(!state.bambooExpedition.lastDay)return state;
 const day=getConditions(state).day;
 return validDay(day)&&day>state.bambooExpedition.maxDay
  ?{...state,bambooExpedition:{...state.bambooExpedition,maxDay:day}}:state;
}

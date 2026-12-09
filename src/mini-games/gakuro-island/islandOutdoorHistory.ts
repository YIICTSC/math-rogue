import {INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {applyIslandOutdoorEdit,type IslandOutdoorAction,type IslandOutdoorEditCode} from './islandOutdoorEdit';
import {canonicalIslandOutdoorFixtures,type IslandOutdoorFixture} from './islandOutdoorTopology';

export const ISLAND_OUTDOOR_HISTORY_LIMIT=20;
type Identity=Readonly<Pick<IslandState,'seed'|'mode'|'createdAt'>>;
type Costs=Readonly<{wood:number;stone:number;energy:number}>;
interface Entry {
 readonly point:Readonly<IslandPoint>;
 readonly destination?:Readonly<IslandPoint>;
 readonly before?:IslandOutdoorFixture;
 readonly after?:IslandOutdoorFixture;
 readonly paid:Costs;
}
export interface IslandOutdoorHistory {
 readonly owner:Identity|null;
 readonly past:readonly Entry[];
 readonly future:readonly Entry[];
}
export type IslandOutdoorHistoryCode=IslandOutdoorEditCode|'undone'|'redone'|'no-history'|'history-conflict'|'material-full'|'energy-full';
export type IslandOutdoorHistoryResult={state:IslandState;history:IslandOutdoorHistory;code:IslandOutdoorHistoryCode};
export const createIslandOutdoorHistory=():IslandOutdoorHistory=>({owner:null,past:[],future:[]});
export const canUndoIslandOutdoor=(history:IslandOutdoorHistory)=>history.past.length>0;
export const canRedoIslandOutdoor=(history:IslandOutdoorHistory)=>history.future.length>0;
const identity=({seed,mode,createdAt}:IslandState):Identity=>Object.freeze({seed,mode,createdAt});
const ownerMatches=(state:IslandState,owner:Identity|null)=>
 owner===null||(owner.seed===state.seed&&owner.mode===state.mode&&owner.createdAt===state.createdAt);
const samePoint=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const fixtureAt=(state:IslandState,point:IslandPoint)=>state.outdoorFixtures?.find(p=>samePoint(p,point));
const sameFixture=(a:IslandOutdoorFixture|undefined,b:IslandOutdoorFixture|undefined)=>
 !a||!b?a===b:samePoint(a,b)&&a.fixture===b.fixture&&a.rotation===b.rotation;
const snapshot=(p:IslandOutdoorFixture|undefined)=>p&&Object.freeze({...p});
const count=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const validBalances=({energy,inventory}:IslandState)=>count(energy,Number.MAX_SAFE_INTEGER)&&
 count(inventory.wood,INVENTORY_LIMIT)&&count(inventory.stone,INVENTORY_LIMIT);

/** Record confirmed edits only. A successful save must commit both outputs, or neither. */
export function editIslandOutdoor(state:IslandState,history:IslandOutdoorHistory,action:IslandOutdoorAction):IslandOutdoorHistoryResult {
 if(!ownerMatches(state,history.owner)||!validBalances(state))return {state,history,code:'history-conflict'};
 const result=applyIslandOutdoorEdit(state,action);
 if(result.state===state||action.kind==='toggle-light')return {...result,history};
 const point=Object.freeze({x:action.point.x,z:action.point.z});
 const destination=action.kind==='move'?Object.freeze({...action.destination}):undefined;
 const entry:Entry=Object.freeze({point,destination,before:snapshot(fixtureAt(state,point)),after:snapshot(fixtureAt(result.state,destination??point)),
  paid:Object.freeze({wood:state.inventory.wood-result.state.inventory.wood,
   stone:state.inventory.stone-result.state.inventory.stone,energy:state.energy-result.state.energy})});
 return {...result,history:{owner:history.owner??identity(state),
  past:[...history.past,entry].slice(-ISLAND_OUTDOOR_HISTORY_LIMIT),future:[]}};
}
function replay(state:IslandState,history:IslandOutdoorHistory,undo:boolean):IslandOutdoorHistoryResult {
 const reject=(code:IslandOutdoorHistoryCode):IslandOutdoorHistoryResult=>({state,history,code});
 if(!ownerMatches(state,history.owner)||!validBalances(state))return reject('history-conflict');
 const entry=(undo?history.past:history.future).at(-1);
 if(!entry)return reject('no-history');
 const {point,destination,paid}=entry,expected=undo?entry.after:entry.before,desired=undo?entry.before:entry.after;
 const origin=undo&&destination?destination:point;
 const targetPoint=destination?(undo?point:destination):point;
 const actual=fixtureAt(state,origin);
 // Lighting is a live cosmetic control, not a structural edit.
 if(!sameFixture(actual,expected)||destination&&fixtureAt(state,targetPoint))return reject('history-conflict');

 // Consult the live edit rules again. The temporary balances are used only
 // for geometry/occupation validation; undoing removal is not a new purchase.
 const survey={...state,energy:INVENTORY_LIMIT,
  inventory:{...state.inventory,wood:INVENTORY_LIMIT,stone:INVENTORY_LIMIT}};
 const action:IslandOutdoorAction=destination?{kind:'move',point:origin,destination:targetPoint}:desired?(expected?{kind:'rotate',point}:{kind:'place',point,fixture:desired.fixture})
  :{kind:'remove',point};
 const vetted=applyIslandOutdoorEdit(survey,action);
 if(vetted.state===survey)return reject(vetted.code);

 const sign=undo?1:-1;
 const energy=state.energy+sign*paid.energy;
 const wood=state.inventory.wood+sign*paid.wood;
 const stone=state.inventory.stone+sign*paid.stone;
 if(energy<0)return reject('need-energy');
 if(wood<0||stone<0)return reject('need-material');
 if(!count(energy,Number.MAX_SAFE_INTEGER))return reject('energy-full');
 if(!count(wood,INVENTORY_LIMIT)||!count(stone,INVENTORY_LIMIT))return reject('material-full');
 // Restored placement and undo-rotation use the recorded quarter-turn,
 // never the normal placement heading or the newly validated forward turn.
 const target=actual&&desired?{...desired,lit:actual.lit}:desired;
 const accepted=(vetted.state.outdoorFixtures??[]).map(row=>target&&samePoint(row,targetPoint)?target:row);
 // If replay removes a fixture, remember its latest lighting for the next
 // reappearance. Rotating a fixture never rolls back a later light switch.
 const replayed=actual&&!desired?
  Object.freeze({...entry,...(undo?{after:snapshot(actual)}:{before:snapshot(actual)})}):entry;
 const {outdoorFixtures:_,...rest}=state;
 const next={...rest,energy,inventory:paid.wood||paid.stone?{...state.inventory,wood,stone}:state.inventory,
  ...(accepted.length?{outdoorFixtures:canonicalIslandOutdoorFixtures(accepted)}:{})};
 return {code:undo?'undone':'redone',state:next,history:undo?
  {owner:history.owner,past:history.past.slice(0,-1),future:[...history.future,replayed]}:
  {owner:history.owner,past:[...history.past,replayed],future:history.future.slice(0,-1)}};
}

/** History is session-only. Reset on every save load/replace/slot switch. */
export const undoIslandOutdoor=(state:IslandState,history:IslandOutdoorHistory)=>replay(state,history,true);
export const redoIslandOutdoor=(state:IslandState,history:IslandOutdoorHistory)=>replay(state,history,false);

import {getIslandForState,type IslandPoint,type IslandState} from './engine';
import {parseIslandBridges,placeIslandBridge,removeIslandBridge,type IslandBridgeResult} from './islandBridgePreview';
import {bridgeId,type IslandPlacedBridge} from './islandBridgeTopology';

export const ISLAND_BRIDGE_HISTORY_LIMIT=20;
const INVENTORY_LIMIT=999;
type Owner=Pick<IslandState,'seed'|'mode'|'createdAt'>;
type Costs=Readonly<{wood:number;stone:number;energy:number}>;
interface Edit {
  readonly bridge:Readonly<{id:string;start:Readonly<IslandPoint>;end:Readonly<IslandPoint>}>;
  readonly kind:'placed'|'removed';
  readonly paid:Costs;
}
export interface IslandBridgeHistory {
  readonly owner:Owner|null;
  readonly past:readonly Edit[];
  readonly future:readonly Edit[];
}
export type IslandBridgeEdit={kind:'place';start:IslandPoint;end:IslandPoint}|{kind:'remove';id:string};
export type BridgeHistoryCode=IslandBridgeResult['code']|'undone'|'redone'|'no-history'|'history-conflict'|'material-full'|'energy-full';
export interface BridgeHistoryResult {
  state:IslandState;
  history:IslandBridgeHistory;
  code:BridgeHistoryCode;
  bridge?:IslandPlacedBridge;
}

export const createIslandBridgeHistory=():IslandBridgeHistory=>({owner:null,past:[],future:[]});
export const canUndoIslandBridge=(history:IslandBridgeHistory)=>history.past.length>0;
export const canRedoIslandBridge=(history:IslandBridgeHistory)=>history.future.length>0;

const identity=({seed,mode,createdAt}:IslandState):Owner=>({seed,mode,createdAt});
const ownerMatches=(state:IslandState,owner:Owner|null)=>
  owner===null||(state.seed===owner.seed&&state.mode===owner.mode&&state.createdAt===owner.createdAt);
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const count=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const validBalances=(state:IslandState)=>count(state.energy,Number.MAX_SAFE_INTEGER)
  &&count(state.inventory.wood,INVENTORY_LIMIT)&&count(state.inventory.stone,INVENTORY_LIMIT);

// Do not let replay silently normalize a changed or impossible current bridge list.
function canonicalBridges(state:IslandState) {
  const validated=parseIslandBridges(getIslandForState(state),state.customBridges,state.customPaths);
  return validated.length===state.customBridges.length&&validated.every((bridge,i)=>{
    const current=state.customBridges[i];
    return same(bridge.start,current.start)&&same(bridge.end,current.end);
  });
}

/** Use for confirmed new edits, never previews. Return state and history together.
 * Reset on loading/replacing a save or changing slots, including same-seed loads.
 */
export function editIslandBridge(state:IslandState,history:IslandBridgeHistory,edit:IslandBridgeEdit):BridgeHistoryResult {
  if(!ownerMatches(state,history.owner)||!validBalances(state)||!canonicalBridges(state))return {state,history,code:'history-conflict'};
  const result=edit.kind==='place'?placeIslandBridge(state,edit.start,edit.end):removeIslandBridge(state,edit.id);
  if(!('bridge' in result))return {...result,history};
  const {id,start,end}=result.bridge;
  const entry:Edit=Object.freeze({
    bridge:Object.freeze({id,start:Object.freeze({...start}),end:Object.freeze({...end})}),
    kind:result.code,
    paid:Object.freeze({wood:state.inventory.wood-result.state.inventory.wood,
      stone:state.inventory.stone-result.state.inventory.stone,energy:state.energy-result.state.energy}),
  });
  return {...result,history:{owner:history.owner??identity(state),past:[...history.past,entry].slice(-ISLAND_BRIDGE_HISTORY_LIMIT),future:[]}};
}

function replay(state:IslandState,history:IslandBridgeHistory,undo:boolean):BridgeHistoryResult {
  const reject=(code:BridgeHistoryCode):BridgeHistoryResult=>({state,history,code});
  if(!ownerMatches(state,history.owner))return reject('history-conflict');
  const entry=(undo?history.past:history.future).at(-1);
  if(!entry)return reject('no-history');
  if(!validBalances(state)||!canonicalBridges(state))return reject('history-conflict');
  const {bridge,paid,kind}=entry;
  const putting=(kind==='removed')===undo;
  const present=state.customBridges.some(({start,end})=>bridgeId(start,end)===bridge.id);
  if(present===putting)return reject('history-conflict');

  // Reuse ordinary placement/removal guards against the now-current map and
  // player. This temporary balance is never returned; only the recorded delta
  // is applied below (undoing a removal must not pay a new construction cost).
  const survey={...state,energy:INVENTORY_LIMIT,inventory:{...state.inventory,wood:INVENTORY_LIMIT,stone:INVENTORY_LIMIT}};
  const chosen=putting&&Math.abs(state.position.x-bridge.end.x)+Math.abs(state.position.z-bridge.end.z)
    <Math.abs(state.position.x-bridge.start.x)+Math.abs(state.position.z-bridge.start.z);
  const next=putting?placeIslandBridge(survey,chosen?bridge.end:bridge.start,chosen?bridge.start:bridge.end)
    :removeIslandBridge(survey,bridge.id);
  if(!('bridge' in next))return reject(next.code);
  const sign=undo?1:-1;
  const energy=state.energy+sign*paid.energy;
  const wood=state.inventory.wood+sign*paid.wood;
  const stone=state.inventory.stone+sign*paid.stone;
  if(energy<0||wood<0||stone<0)return reject('not-enough');
  if(!count(energy,Number.MAX_SAFE_INTEGER))return reject('energy-full');
  if(!count(wood,INVENTORY_LIMIT)||!count(stone,INVENTORY_LIMIT))return reject('material-full');
  return {
    state:{...state,customBridges:next.state.customBridges,energy,
      inventory:paid.wood||paid.stone?{...state.inventory,wood,stone}:state.inventory},
    history:undo?{owner:history.owner,past:history.past.slice(0,-1),future:[...history.future,entry]}
      :{owner:history.owner,past:[...history.past,entry],future:history.future.slice(0,-1)},
    code:undo?'undone':'redone',bridge:next.bridge,
  };
}

export const undoIslandBridge=(state:IslandState,history:IslandBridgeHistory)=>replay(state,history,true);
export const redoIslandBridge=(state:IslandState,history:IslandBridgeHistory)=>replay(state,history,false);

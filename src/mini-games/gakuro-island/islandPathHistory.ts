import type {IslandPoint,IslandState} from './engine';
import {ENERGY_PER_ACTION} from './islandEnergy';
import {islandPathTargetIssue,placeIslandPath,removeIslandPath,PATH_STYLES,type IslandPath,type PathCode} from './islandPaths';

export const ISLAND_PATH_HISTORY_LIMIT=20;
const INVENTORY_LIMIT=999;
type Identity=Pick<IslandState,'seed'|'mode'|'createdAt'>;
interface PathEdit {
  readonly path:Readonly<IslandPath>;
  readonly kind:'placed'|'removed';
}
export interface IslandPathHistory {
  readonly owner:Identity|null;
  readonly past:readonly PathEdit[];
  readonly future:readonly PathEdit[];
}
export type PathHistoryCode=PathCode|'undone'|'redone'|'no-history'|'history-conflict'|'material-full'|'energy-full';
export interface PathHistoryResult {state:IslandState;history:IslandPathHistory;code:PathHistoryCode;path?:IslandPath}

export const createIslandPathHistory=():IslandPathHistory=>({owner:null,past:[],future:[]});
export const canUndoIslandPath=(history:IslandPathHistory)=>history.past.length>0;
export const canRedoIslandPath=(history:IslandPathHistory)=>history.future.length>0;
const ownerMatches=(state:IslandState,owner:Identity|null)=>
  owner===null||(state.seed===owner.seed&&state.mode===owner.mode&&state.createdAt===owner.createdAt);
function reject(state:IslandState,history:IslandPathHistory,code:PathHistoryCode,path?:IslandPath):PathHistoryResult {
  return {state,history,code,path};
}
export function editIslandPath(state:IslandState,history:IslandPathHistory,position:IslandPoint,style:string|null):PathHistoryResult {
  if(!ownerMatches(state,history.owner))return reject(state,history,'history-conflict');
  const result=style===null?removeIslandPath(state,position):placeIslandPath(state,position,style);
  if((result.code!=='placed'&&result.code!=='removed')||!result.path)return {...result,history};
  const owner=history.owner??{seed:state.seed,createdAt:state.createdAt,mode:state.mode};
  const edit={kind:result.code,path:Object.freeze({...result.path})};
  return {...result,history:{owner,past:[...history.past,edit].slice(-ISLAND_PATH_HISTORY_LIMIT),future:[]}};
}
function replay(state:IslandState,history:IslandPathHistory,undo:boolean):PathHistoryResult {
  if(!ownerMatches(state,history.owner))return reject(state,history,'history-conflict');
  const entry=(undo?history.past:history.future).at(-1);
  if(!entry)return reject(state,history,'no-history');
  const {path,kind}=entry,issue=islandPathTargetIssue(state,path);
  if(issue)return reject(state,history,issue,path);
  const putting=undo?kind==='removed':kind==='placed';
  const expected=putting?undefined:path.style;
  if(state.customPaths[path.id]!==expected)return reject(state,history,'history-conflict',path);
  // Undo uses the inverse recorded delta, not the cost of a new edit, and
  // neither direction restores old game snapshots or unrelated progress.
  const energy=state.energy+(undo?ENERGY_PER_ACTION:-ENERGY_PER_ACTION);
  if(energy<0)return reject(state,history,'need-energy',path);
  if(!Number.isSafeInteger(energy))return reject(state,history,'energy-full',path);
  let inventory=state.inventory;
  const {material}=PATH_STYLES[path.style];
  if(kind==='placed'&&material){
    const amount=inventory[material]+(undo?1:-1);
    if(amount<0)return reject(state,history,'no-material',path);
    if(amount>INVENTORY_LIMIT)return reject(state,history,'material-full',path);
    inventory={...inventory,[material]:amount};
  }
  const customPaths={...state.customPaths};
  if(putting)customPaths[path.id]=path.style;
  else delete customPaths[path.id];
  const next: IslandPathHistory=undo
    ?{owner:history.owner,past:history.past.slice(0,-1),future:[...history.future,entry]}
    :{owner:history.owner,past:[...history.past,entry],future:history.future.slice(0,-1)};
  return {state:{...state,energy,inventory,customPaths},history:next,code:undo?'undone':'redone',path};
}
export const undoIslandPath=(state:IslandState,history:IslandPathHistory)=>replay(state,history,true);
export const redoIslandPath=(state:IslandState,history:IslandPathHistory)=>replay(state,history,false);

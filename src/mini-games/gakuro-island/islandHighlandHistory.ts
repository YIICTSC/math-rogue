import type {IslandPoint,IslandState} from './engine';
import {applyIslandHighlandEdit,ISLAND_HIGHLAND_EDIT_ENERGY,type HighlandEditCode,type IslandHighlandAction} from './islandHighlandEdit';
import {isIslandHighlandTile} from './islandHighlandTopology';

export const ISLAND_HIGHLAND_HISTORY_LIMIT=20;
type Identity=Readonly<Pick<IslandState,'seed'|'mode'|'createdAt'>>;
type Entry=Readonly<{points:readonly Readonly<IslandPoint>[];kind:IslandHighlandAction['kind'];paid:number;square:boolean}>;
export const ISLAND_HIGHLAND_BATCH_LIMIT=8;
export interface IslandHighlandHistory {
 readonly owner:Identity|null;
 readonly past:readonly Entry[];
 readonly future:readonly Entry[];
}
export type HighlandHistoryCode=HighlandEditCode|'undone'|'redone'|'no-history'|'history-conflict'|'energy-full'|'invalid-batch';
export type HighlandHistoryResult={state:IslandState;history:IslandHighlandHistory;code:HighlandHistoryCode;count?:number};
export const createIslandHighlandHistory=():IslandHighlandHistory=>({owner:null,past:[],future:[]});
export const canUndoIslandHighland=(history:IslandHighlandHistory)=>history.past.length>0;
export const canRedoIslandHighland=(history:IslandHighlandHistory)=>history.future.length>0;
const ownerMatches=(state:IslandState,owner:Identity|null)=>
 owner===null||(state.seed===owner.seed&&state.mode===owner.mode&&state.createdAt===owner.createdAt);
const valid=(energy:number)=>Number.isSafeInteger(energy)&&energy>=0;

/** Stage only confirmed edits, and adopt the two results only after persisting state. */
export function editIslandHighland(state:IslandState,history:IslandHighlandHistory,action:IslandHighlandAction):HighlandHistoryResult {
 return editIslandHighlands(state,history,[action.point],action.kind,false);
}

export function editIslandHighlands(state:IslandState,history:IslandHighlandHistory,points:readonly IslandPoint[],kind:IslandHighlandAction['kind'],square=true):HighlandHistoryResult {
 const reject=(code:HighlandHistoryCode):HighlandHistoryResult=>({state,history,code});
 if(!ownerMatches(state,history.owner)||!valid(state.energy))return reject('history-conflict');
 if(!points.length||points.length>ISLAND_HIGHLAND_BATCH_LIMIT||
    new Set(points.map(p=>p.x+','+p.z)).size!==points.length)return reject('invalid-batch');
 let candidate=state;
 for(const point of points){
  const changed=applyIslandHighlandEdit(candidate,{kind,point},square);
  if(changed.state===candidate)return reject(changed.code);
  candidate=changed.state;
 }
 const entry:Entry=Object.freeze({points:Object.freeze(points.map(({x,z})=>Object.freeze({x,z}))),kind,
  paid:state.energy-candidate.energy,square});
 return {state:candidate,code:kind==='raise'?'raised':'lowered',count:points.length,history:{
  owner:history.owner??Object.freeze({seed:state.seed,mode:state.mode,createdAt:state.createdAt}),
  past:[...history.past,entry].slice(-ISLAND_HIGHLAND_HISTORY_LIMIT),future:[],
 }};
}
function replay(state:IslandState,history:IslandHighlandHistory,undo:boolean):HighlandHistoryResult {
 const reject=(code:HighlandHistoryCode):HighlandHistoryResult=>({state,history,code});
 if(!ownerMatches(state,history.owner)||!valid(state.energy))return reject('history-conflict');
 const entry=(undo?history.past:history.future).at(-1);
 if(!entry)return reject('no-history');
 const {points,paid,square}=entry,raising=(entry.kind==='lower')===undo;
 // Invert the original order, retaining the single-tile route checks in both
 // directions. Local candidates are never published until the whole operation passes.
 let surveyed=state;
 for(const point of undo?[...points].reverse():points){
  if(isIslandHighlandTile(surveyed,point)===raising)return reject('history-conflict');
  const survey={...surveyed,energy:ISLAND_HIGHLAND_EDIT_ENERGY};
  const vetted=applyIslandHighlandEdit(survey,{kind:raising?'raise':'lower',point},square);
  if(vetted.state===survey)return reject(vetted.code);
  surveyed=vetted.state;
 }
 const energy=state.energy+(undo?paid:-paid);
 if(energy<0)return reject('need-energy');
 if(!valid(energy))return reject('energy-full');
 const {raisedTerrain:_,...current}=state;
 const raisedTerrain=surveyed.raisedTerrain;
 return {
  state:{...current,energy,...(raisedTerrain?.length?{raisedTerrain}:{})},
  history:undo?{owner:history.owner,past:history.past.slice(0,-1),future:[...history.future,entry]}:
   {owner:history.owner,past:[...history.past,entry],future:history.future.slice(0,-1)},
  code:undo?'undone':'redone',count:points.length,
 };
}
/** History is session-only and must not be persisted with IslandState. */
export const undoIslandHighland=(state:IslandState,history:IslandHighlandHistory)=>replay(state,history,true);
export const redoIslandHighland=(state:IslandState,history:IslandHighlandHistory)=>replay(state,history,false);

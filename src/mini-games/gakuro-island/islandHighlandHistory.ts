import type {IslandPoint,IslandState} from './engine';
import {applyIslandHighlandEdit,ISLAND_HIGHLAND_EDIT_ENERGY,type HighlandEditCode,type IslandHighlandAction} from './islandHighlandEdit';
import {isIslandHighlandTile} from './islandHighlandTopology';

export const ISLAND_HIGHLAND_HISTORY_LIMIT=20;
type Identity=Readonly<Pick<IslandState,'seed'|'mode'|'createdAt'>>;
type Entry=Readonly<{point:Readonly<IslandPoint>;kind:IslandHighlandAction['kind'];paid:number}>;
export interface IslandHighlandHistory {
 readonly owner:Identity|null;
 readonly past:readonly Entry[];
 readonly future:readonly Entry[];
}
export type HighlandHistoryCode=HighlandEditCode|'undone'|'redone'|'no-history'|'history-conflict'|'energy-full';
export type HighlandHistoryResult={state:IslandState;history:IslandHighlandHistory;code:HighlandHistoryCode};
export const createIslandHighlandHistory=():IslandHighlandHistory=>({owner:null,past:[],future:[]});
export const canUndoIslandHighland=(history:IslandHighlandHistory)=>history.past.length>0;
export const canRedoIslandHighland=(history:IslandHighlandHistory)=>history.future.length>0;
const ownerMatches=(state:IslandState,owner:Identity|null)=>
 owner===null||(state.seed===owner.seed&&state.mode===owner.mode&&state.createdAt===owner.createdAt);
const valid=(energy:number)=>Number.isSafeInteger(energy)&&energy>=0;

/** Stage only confirmed edits, and adopt the two results only after persisting state. */
export function editIslandHighland(state:IslandState,history:IslandHighlandHistory,action:IslandHighlandAction):HighlandHistoryResult {
 if(!ownerMatches(state,history.owner)||!valid(state.energy))return {state,history,code:'history-conflict'};
 const result=applyIslandHighlandEdit(state,action);
 if(result.state===state)return {...result,history};
 const entry:Entry=Object.freeze({point:Object.freeze({x:action.point.x,z:action.point.z}),kind:action.kind,
  paid:state.energy-result.state.energy});
 return {...result,history:{
  owner:history.owner??Object.freeze({seed:state.seed,mode:state.mode,createdAt:state.createdAt}),
  past:[...history.past,entry].slice(-ISLAND_HIGHLAND_HISTORY_LIMIT),future:[],
 }};
}
function replay(state:IslandState,history:IslandHighlandHistory,undo:boolean):HighlandHistoryResult {
 const reject=(code:HighlandHistoryCode):HighlandHistoryResult=>({state,history,code});
 if(!ownerMatches(state,history.owner)||!valid(state.energy))return reject('history-conflict');
 const entry=(undo?history.past:history.future).at(-1);
 if(!entry)return reject('no-history');
 const {point,paid}=entry;
 const raising=(entry.kind==='lower')===undo;
 if(isIslandHighlandTile(state,point)===raising)return reject('history-conflict');
 // Treat replay as a confirmed edit against the live terrain, but never
 // adopt the normal action's fee or any unrelated state from the survey.
 const survey={...state,energy:ISLAND_HIGHLAND_EDIT_ENERGY};
 const vetted=applyIslandHighlandEdit(survey,{kind:raising?'raise':'lower',point});
 if(vetted.state===survey)return reject(vetted.code);
 const energy=state.energy+(undo?paid:-paid);
 if(energy<0)return reject('need-energy');
 if(!valid(energy))return reject('energy-full');
 const {raisedTerrain:_,...current}=state;
 const raisedTerrain=vetted.state.raisedTerrain;
 return {
  state:{...current,energy,...(raisedTerrain?.length?{raisedTerrain}:{})},
  history:undo?{owner:history.owner,past:history.past.slice(0,-1),future:[...history.future,entry]}:
   {owner:history.owner,past:[...history.past,entry],future:history.future.slice(0,-1)},
  code:undo?'undone':'redone',
 };
}
/** History is session-only and must not be persisted with IslandState. */
export const undoIslandHighland=(state:IslandState,history:IslandHighlandHistory)=>replay(state,history,true);
export const redoIslandHighland=(state:IslandState,history:IslandHighlandHistory)=>replay(state,history,false);

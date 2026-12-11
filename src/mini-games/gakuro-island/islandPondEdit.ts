import {wouldPreserveIslandHighlands,wouldPreserveIslandOutdoorFixtures,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {ENERGY_PER_ACTION} from './islandEnergy';
import {editIslandPond,type IslandPondFailure} from './islandPondTopology';

export const ISLAND_POND_EDIT_ENERGY=ENERGY_PER_ACTION;
export type IslandPondEditAction='dig'|'fill';
export type PaidIslandPondResult=
  |{code:IslandPondFailure|'need-energy';state:IslandState}
  |{code:'dug'|'filled';state:IslandState;world:IslandWorld};

/**
 * Return a staged candidate only. Persist it against the original state and
 * publish it to the UI only on success; don't charge a second action energy.
 */
export function applyIslandPondEdit(before:IslandState,point:IslandPoint,action:IslandPondEditAction,
  reserved?:readonly IslandPoint[]):PaidIslandPondResult {
  const draft=stageIslandPondEdit(before,point,action,reserved);
  if(!('world' in draft))return draft;
  if(!Number.isSafeInteger(before.energy)||before.energy<ISLAND_POND_EDIT_ENERGY)return {code:'need-energy',state:before};
  return {...draft,state:{...draft.state,energy:before.energy-ISLAND_POND_EDIT_ENERGY}};
}

function stageIslandPondEdit(before:IslandState,point:IslandPoint,action:IslandPondEditAction,
  reserved?:readonly IslandPoint[]):PaidIslandPondResult {
  const result=editIslandPond(before,before.customPonds??[],point,action,reserved);
  if(!('world' in result))return {code:result.code,state:before};
  const {customPonds:_,...remaining}=before;
  const state=result.ponds.length?{...remaining,customPonds:result.ponds}:remaining;
  if(!wouldPreserveIslandOutdoorFixtures(state)||!wouldPreserveIslandHighlands(state))return {code:'would-block',state:before};
  return {code:result.code,state,world:result.world};
}

const LIMIT=20;
type PondOwner=Pick<IslandState,'seed'|'mode'|'createdAt'>;
type PondChange=Readonly<{point:Readonly<IslandPoint>;action:IslandPondEditAction}>;
export type IslandPondHistory=Readonly<{owner:PondOwner|null;past:readonly PondChange[];future:readonly PondChange[]}>;
export type PondHistoryResult=
  |{code:IslandPondFailure|'need-energy'|'energy-full'|'no-history'|'history-conflict';state:IslandState;history:IslandPondHistory}
  |{code:'dug'|'filled'|'undone'|'redone';state:IslandState;history:IslandPondHistory;world:IslandWorld};
export const createIslandPondHistory=():IslandPondHistory=>({owner:null,past:[],future:[]});
const owns=(s:IslandState,h:IslandPondHistory)=>!h.owner||
  (s.seed===h.owner.seed&&s.mode===h.owner.mode&&s.createdAt===h.owner.createdAt);

export function recordIslandPondEdit(state:IslandState,history:IslandPondHistory,point:IslandPoint,action:IslandPondEditAction):PondHistoryResult {
  if(!owns(state,history))return {state,history,code:'history-conflict'};
  const result=applyIslandPondEdit(state,point,action);
  if(!('world' in result))return {...result,history};
  const entry=Object.freeze({point:Object.freeze({...point}),action});
  const owner=history.owner??{seed:state.seed,mode:state.mode,createdAt:state.createdAt};
  return {...result,history:{owner,past:[...history.past,entry].slice(-LIMIT),future:[]}};
}

export function replayIslandPondEdit(state:IslandState,history:IslandPondHistory,direction:'undo'|'redo'):PondHistoryResult {
  if(!owns(state,history))return {state,history,code:'history-conflict'};
  const undo=direction==='undo';
  const entry=(undo?history.past:history.future).at(-1);
  if(!entry)return {state,history,code:'no-history'};
  const action=undo?(entry.action==='dig'?'fill':'dig'):entry.action;
  const stage=stageIslandPondEdit(state,entry.point,action);
  if(!('world' in stage))return {state,history,code:stage.code==='already-dug'||stage.code==='not-found'?'history-conflict':stage.code};
  const energy=state.energy+(undo?ISLAND_POND_EDIT_ENERGY:-ISLAND_POND_EDIT_ENERGY);
  if(!Number.isSafeInteger(energy))return {state,history,code:'energy-full'};
  if(energy<0)return {state,history,code:'need-energy'};
  return {code:undo?'undone':'redone',world:stage.world,state:{...stage.state,energy},
    history:{owner:history.owner,past:undo?history.past.slice(0,-1):[...history.past,entry],
      future:undo?[...history.future,entry]:history.future.slice(0,-1)}};
}

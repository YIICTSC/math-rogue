import {islandHighlandContext,type IslandPoint,type IslandState} from './engine';
import {ENERGY_PER_ACTION} from './islandEnergy';
import {fossilSites} from './fossils';
import {isHighlandPoint,isIslandHighlandTile,islandHighlandReach} from './islandHighlandTopology';
import {islandHighlandRampIssue,makeIslandHighlandRamp,rampLandings,type HighlandRampIssue,type IslandHighlandRamp} from './islandHighlandRamp';

export const ISLAND_HIGHLAND_RAMP_ENERGY=ENERGY_PER_ACTION;
export type HighlandRampAction={kind:'place';point:IslandPoint;uphill:{dx:number;dz:number};style?:'stairs'}|{kind:'remove';point:IslandPoint};
export type HighlandRampCode='placed'|'removed'|'need-energy'|'too-far'|'already-placed'|'not-found'|'away'|HighlandRampIssue;
export type HighlandRampResult={state:IslandState;code:HighlandRampCode};
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
/** The same topological validation is used for direct edits and history replay. */
function stageIslandAccess(before:IslandState,action:HighlandRampAction):HighlandRampResult {
 const fail=(code:HighlandRampCode)=>({state:before,code});
 if(before.bambooExpedition.active)return fail('away');
 if(!action||!isHighlandPoint(action.point)||!['place','remove'].includes(action.kind))return fail('invalid-tile');
 const ctx=islandHighlandContext(before);
 if(!ctx)return fail('would-block');
 let next=before.highlandRamp;
 if(action.kind==='place'){
  if(next)return fail('already-placed');
  next=makeIslandHighlandRamp({...action.point,dx:action.uphill?.dx,dz:action.uphill?.dz,style:action.style});
  if(!next)return fail('invalid-tile');
  const {low}=rampLandings(next);
  if(!same(before.position,low))return fail('too-far');
  const issue=islandHighlandRampIssue(before,ctx,next,before.position);
  if(issue)return fail(issue);
  if(fossilSites(before).some(p=>same(p,low)||same(p,next!)))return fail('occupied');
 }else{
  if(!next||!same(next,action.point))return fail('not-found');
  if(same(before.position,next)||isIslandHighlandTile(before,before.position))return fail('would-block');
  const {low}=rampLandings(next);
  if(!same(before.position,low))return fail('too-far');
  if(!islandHighlandReach(ctx,before.raisedTerrain??[]).has(low.x+','+low.z))return fail('would-block');
  next=undefined;
 }
 const {highlandRamp:_,...state}=before;
 return {code:next?'placed':'removed',state:next?{...state,highlandRamp:next}:state};
}

export function applyIslandHighlandRampEdit(before:IslandState,action:HighlandRampAction):HighlandRampResult {
 const draft=stageIslandAccess(before,action);
 if(draft.state===before)return draft;
 const energy=before.energy-ISLAND_HIGHLAND_RAMP_ENERGY;
 if(!Number.isSafeInteger(before.energy)||energy<0)return {state:before,code:'need-energy'};
 return {...draft,state:{...draft.state,energy}};
}

type AccessChange=Readonly<{kind:'place'|'remove';access:IslandHighlandRamp}>;
type Owner=Pick<IslandState,'seed'|'createdAt'|'mode'>;
export type HighlandAccessHistory=Readonly<{owner?:Owner;past:readonly AccessChange[];future:readonly AccessChange[]}>;
type AccessHistoryResult={state:IslandState;history:HighlandAccessHistory;code:HighlandRampCode|'undone'|'redone'|'no-history'|'history-conflict'|'energy-full'};
export const createHighlandAccessHistory=():HighlandAccessHistory=>({past:[],future:[]});
const owned=(s:IslandState,{owner}:HighlandAccessHistory)=>!owner||
 (s.seed===owner.seed&&s.createdAt===owner.createdAt&&s.mode===owner.mode);
const matches=(r:IslandHighlandRamp|undefined,expected:IslandHighlandRamp)=>!!r&&same(r,expected)&&
 r.dx===expected.dx&&r.dz===expected.dz&&r.style===expected.style;

export function recordHighlandAccess(before:IslandState,history:HighlandAccessHistory,action:HighlandRampAction):AccessHistoryResult {
 if(!owned(before,history))return {state:before,history,code:'history-conflict'};
 const result=applyIslandHighlandRampEdit(before,action);
 if(result.state===before)return {...result,history};
 const access=action.kind==='place'?result.state.highlandRamp:before.highlandRamp;
 if(!access)return {state:before,history,code:'history-conflict'};
 const change:AccessChange={kind:action.kind,access};
 const owner=history.owner??{seed:before.seed,createdAt:before.createdAt,mode:before.mode};
 return {...result,history:{owner,past:[...history.past,change].slice(-20),future:[]}};
}

export function replayHighlandAccess(before:IslandState,history:HighlandAccessHistory,direction:'undo'|'redo'):AccessHistoryResult {
 const fail=(code:AccessHistoryResult['code']):AccessHistoryResult=>({state:before,history,code});
 if(!owned(before,history))return fail('history-conflict');
 const undo=direction==='undo',entry=(undo?history.past:history.future).at(-1);
 if(!entry)return fail('no-history');
 const remove=undo?entry.kind==='place':entry.kind==='remove',r=entry.access;
 if(remove?!matches(before.highlandRamp,r):before.highlandRamp!==undefined)return fail('history-conflict');
 const result=stageIslandAccess(before,remove?{kind:'remove',point:r}:{kind:'place',point:r,uphill:r,style:r.style});
 if(result.state===before)return fail(result.code);
 const energy=before.energy+(undo?ISLAND_HIGHLAND_RAMP_ENERGY:-ISLAND_HIGHLAND_RAMP_ENERGY);
 if(!Number.isSafeInteger(energy))return fail('energy-full');
 if(energy<0)return fail('need-energy');
 return {state:{...result.state,energy},code:undo?'undone':'redone',history:{owner:history.owner,
  past:undo?history.past.slice(0,-1):[...history.past,entry],future:undo?[...history.future,entry]:history.future.slice(0,-1)}};
}

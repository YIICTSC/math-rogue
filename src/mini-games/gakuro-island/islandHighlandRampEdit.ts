import {islandHighlandContext,type IslandPoint,type IslandState} from './engine';
import {ENERGY_PER_ACTION,spendIslandEnergy} from './islandEnergy';
import {fossilSites} from './fossils';
import {isHighlandPoint,isIslandHighlandTile,islandHighlandReach} from './islandHighlandTopology';
import {islandHighlandRampIssue,makeIslandHighlandRamp,rampLandings,type HighlandRampIssue} from './islandHighlandRamp';

export const ISLAND_HIGHLAND_RAMP_ENERGY=ENERGY_PER_ACTION;
export type HighlandRampAction={kind:'place';point:IslandPoint;uphill:{dx:number;dz:number}}|{kind:'remove';point:IslandPoint};
export type HighlandRampCode='placed'|'removed'|'need-energy'|'too-far'|'already-placed'|'not-found'|'away'|HighlandRampIssue;
export type HighlandRampResult={state:IslandState;code:HighlandRampCode};
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
export function applyIslandHighlandRampEdit(before:IslandState,action:HighlandRampAction):HighlandRampResult {
 const fail=(code:HighlandRampCode)=>({state:before,code});
 if(before.bambooExpedition.active)return fail('away');
 if(!action||!isHighlandPoint(action.point)||!['place','remove'].includes(action.kind))return fail('invalid-tile');
 const ctx=islandHighlandContext(before);
 if(!ctx)return fail('would-block');
 let next=before.highlandRamp;
 if(action.kind==='place'){
  if(next)return fail('already-placed');
  next=makeIslandHighlandRamp({...action.point,dx:action.uphill?.dx,dz:action.uphill?.dz});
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
 if(!Number.isSafeInteger(before.energy)||before.energy<ISLAND_HIGHLAND_RAMP_ENERGY)return fail('need-energy');
 const {highlandRamp:_,...paid}=spendIslandEnergy(before)!;
 return {code:next?'placed':'removed',state:next?{...paid,highlandRamp:next}:paid};
}

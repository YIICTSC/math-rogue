import {isIslandHighlandUpperSurface} from './islandHighlandRamp';
import {islandHighlandContext,wouldPreserveIslandOutdoorFixtures,wouldPreserveIslandHighlandRamp,type IslandState,type IslandPoint} from './engine';
import {ENERGY_PER_ACTION,spendIslandEnergy} from './islandEnergy';
import {fossilSites} from './fossils';
import {MAX_ISLAND_HIGHLANDS,canonicalIslandHighlands,isHighlandPoint,islandHighlandReach,islandHighlandSiteIssue,
 normalizeIslandHighlands,preservesIslandHighlandReach,isIslandHighlandTile} from './islandHighlandTopology';

export const ISLAND_HIGHLAND_EDIT_ENERGY=ENERGY_PER_ACTION;
export type IslandHighlandAction={kind:'raise'|'lower';point:IslandPoint};
export type HighlandEditCode='raised'|'lowered'|'invalid-tile'|'occupied'|'would-block'|'too-far'|'limit'|'not-found'|'already-raised'|'invalid-layout'|'need-energy'|'away';
export type HighlandEditResult={state:IslandState;code:HighlandEditCode};

/** Pure preview/commit candidate. The caller applies a success only after persistence. */
export function applyIslandHighlandEdit(before:IslandState,action:IslandHighlandAction,square=false):HighlandEditResult {
 const fail=(code:HighlandEditCode)=>({state:before,code});
 if(before.bambooExpedition.active)return fail('away');
 if(before.highlandRamp&&isIslandHighlandUpperSurface(before,before.position))return fail('would-block');
 if(!action||(action.kind!=='raise'&&action.kind!=='lower')||!isHighlandPoint(action.point))return fail('invalid-tile');
 const {position}=before,{point}=action;
 const dx=Math.abs(position.x-point.x),dz=Math.abs(position.z-point.z);
 if((square?Math.max(dx,dz):dx+dz)!==1)return fail('too-far');
 const ctx=islandHighlandContext(before);
 if(!ctx)return fail('invalid-layout');
 const current=before.raisedTerrain??[];
 if(normalizeIslandHighlands(current,ctx,position).length!==current.length)return fail('invalid-layout');
 let next:readonly IslandPoint[];
 if(action.kind==='raise'){
  if(isIslandHighlandTile(before,point))return fail('already-raised');
  if(current.length>=MAX_ISLAND_HIGHLANDS)return fail('limit');
  const issue=islandHighlandSiteIssue(ctx,point,position);
  if(issue)return fail(issue);
  if(fossilSites(before).some(p=>p.x===point.x&&p.z===point.z))return fail('occupied');
  next=[...current,point];
 }else{
  if(!isIslandHighlandTile(before,point))return fail('not-found');
  next=current.filter(p=>p.x!==point.x||p.z!==point.z);
  if(!islandHighlandReach(ctx,next).has(point.x+','+point.z))return fail('would-block');
 }
 if(!preservesIslandHighlandReach(ctx,next,position))return fail('would-block');
 if(!Number.isSafeInteger(before.energy)||before.energy<ISLAND_HIGHLAND_EDIT_ENERGY)return fail('need-energy');
 const {raisedTerrain:_,...paid}=spendIslandEnergy(before)!;
 const state=next.length?{...paid,raisedTerrain:canonicalIslandHighlands(next)}:paid;
 if(!wouldPreserveIslandOutdoorFixtures(state)||!wouldPreserveIslandHighlandRamp(state))return fail('would-block');
 return {code:action.kind==='raise'?'raised':'lowered',state};
}

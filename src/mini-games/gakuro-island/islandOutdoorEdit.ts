import {islandOutdoorContext,wouldPreserveIslandOutdoorFixtures,wouldPreserveIslandHighlandRamp,type IslandPoint,type IslandState} from './engine';
import {ENERGY_PER_ACTION,spendIslandEnergy} from './islandEnergy';
import {fossilSites} from './fossils';
import {isIslandSeasonalPickupTile} from './islandSeasonalPickups';
import {canonicalIslandOutdoorFixtures,isIslandOutdoorFixtureId,isIslandOutdoorPoint,islandOutdoorSiteIssue,
 MAX_ISLAND_OUTDOOR_FIXTURES,OUTDOOR_FIXTURE_COSTS,type IslandOutdoorFixtureId,type IslandOutdoorRotation,
 type OutdoorPlacementIssue} from './islandOutdoorTopology';

export const ISLAND_OUTDOOR_EDIT_ENERGY=ENERGY_PER_ACTION;
export type IslandOutdoorAction={kind:'place';point:IslandPoint;fixture:IslandOutdoorFixtureId}|{kind:'move';point:IslandPoint;destination:IslandPoint}|{kind:'rotate'|'remove'|'toggle-light';point:IslandPoint};
export type IslandOutdoorEditCode='placed'|'moved'|'rotated'|'removed'|'lit'|'unlit'|'not-lantern'|'away'|'too-far'|'not-found'|'limit'|'need-energy'|'need-material'|'invalid-layout'|OutdoorPlacementIssue;
export type IslandOutdoorEditResult={state:IslandState;code:IslandOutdoorEditCode};

/** Staged immutable candidate only; save first, then publish the candidate once. */
export function applyIslandOutdoorEdit(before:IslandState,action:IslandOutdoorAction):IslandOutdoorEditResult{
 const fail=(code:IslandOutdoorEditCode)=>({state:before,code});
 if(before.bambooExpedition.active)return fail('away');
 if(!action||!['place','move','rotate','remove','toggle-light'].includes(action.kind)||!isIslandOutdoorPoint(action.point))return fail('invalid-tile');
 const {point}=action;
 if(Math.abs(before.position.x-point.x)+Math.abs(before.position.z-point.z)!==1)return fail('too-far');
 if(!wouldPreserveIslandOutdoorFixtures(before))return fail('invalid-layout');
 const existing=before.outdoorFixtures??[];
 const index=existing.findIndex(p=>p.x===point.x&&p.z===point.z);
 let next=[...existing],code:IslandOutdoorEditCode,wood=0,stone=0;
 if(action.kind==='place'){
  if(!isIslandOutdoorFixtureId(action.fixture))return fail('invalid-tile');
  if(index>=0)return fail('occupied');
  if(existing.length>=MAX_ISLAND_OUTDOOR_FIXTURES)return fail('limit');
  const ctx=islandOutdoorContext(before);
  if(!ctx)return fail('invalid-layout');
  const issue=islandOutdoorSiteIssue(ctx,point,existing,before.position);
  if(issue)return fail(issue);
  if(fossilSites(before).some(p=>p.x===point.x&&p.z===point.z)||isIslandSeasonalPickupTile(before,point))return fail('occupied');
  ({wood,stone}=OUTDOOR_FIXTURE_COSTS[action.fixture]);
  if(!Number.isSafeInteger(before.inventory.wood)||!Number.isSafeInteger(before.inventory.stone)||before.inventory.wood<wood||before.inventory.stone<stone)return fail('need-material');
  next.push({...point,fixture:action.fixture,rotation:0});code='placed';
 }else{
  if(index<0)return fail('not-found');
  if(action.kind==='toggle-light'){
   const {lit,...fixture}=next[index];
   if(fixture.fixture!=='outdoor-lantern')return fail('not-lantern');
   next[index]=lit?fixture:{...fixture,lit:true};
   // Cosmetic control at arm's length only; not a new build, currency or light emitter.
   return {state:{...before,outdoorFixtures:canonicalIslandOutdoorFixtures(next)},code:lit?'unlit':'lit'};
  }
  if(action.kind==='move'){
   const destination=action.destination;
   if(!isIslandOutdoorPoint(destination)||point.x===destination.x&&point.z===destination.z)return fail('invalid-tile');
   if(Math.abs(before.position.x-destination.x)+Math.abs(before.position.z-destination.z)!==1)return fail('too-far');
   const ctx=islandOutdoorContext(before);
   if(!ctx)return fail('invalid-layout');
   const issue=islandOutdoorSiteIssue(ctx,destination,existing.filter((_,i)=>i!==index),before.position);
   if(issue)return fail(issue);
   if(fossilSites(before).some(p=>p.x===destination.x&&p.z===destination.z)||isIslandSeasonalPickupTile(before,destination))return fail('occupied');
   next[index]={...next[index],x:destination.x,z:destination.z};code='moved';
  }else if(action.kind==='rotate'){
   next[index]={...next[index],rotation:((next[index].rotation+1)%4) as IslandOutdoorRotation};code='rotated';
  }else {next.splice(index,1);code='removed';}
 }
 if(!Number.isSafeInteger(before.energy)||before.energy<ISLAND_OUTDOOR_EDIT_ENERGY)return fail('need-energy');
 const {outdoorFixtures:_,...paid}=spendIslandEnergy(before)!;
 const inventory=wood||stone?{...paid.inventory,wood:paid.inventory.wood-wood,stone:paid.inventory.stone-stone}:paid.inventory;
 const state={...paid,inventory,...(next.length?{outdoorFixtures:canonicalIslandOutdoorFixtures(next)}:{})};
 if(!wouldPreserveIslandHighlandRamp(state)||action.kind==='move'&&!wouldPreserveIslandOutdoorFixtures(state))return fail('would-block');
 return {code,state};
}

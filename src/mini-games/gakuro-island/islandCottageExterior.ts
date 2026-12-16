import {islandOutdoorContext,type IslandPoint,type IslandState} from './engine';
import {rampLandings} from './islandHighlandRamp';
import {islandOutdoorSiteIssue,type IslandOutdoorFixture} from './islandOutdoorTopology';
import {islandCottageSaveId} from './islandVisitCottageStore';
import type {LocalCottageMarker} from './islandVisitCottageProposal';

export const EMPTY_COTTAGE_EXTERIORS:readonly LocalCottageMarker[]=Object.freeze([]);
export const COTTAGE_ROOF_COLOR={cedar:'#a65d43',mint:'#337d65',navy:'#3b527a'} as const;
const key=({x,z}:IslandPoint)=>x+','+z;

export function exteriorTerrainParts(s:IslandState){
 return [s.seed,s.shopLayout,s.homeSite,s.customPaths,s.customBridges,s.customPonds,s.customChannel,s.outdoorFixtures,
  s.raisedTerrain,s.highlandRamp,s.facilityConstruction,s.lodgeConstruction,s.districtLayout,s.campusSite,s.parkSite,s.windHallSite,
  s.retailSite,s.cinemaSite,s.weatherLabSite,s.tailorSite,Boolean(s.bambooExpedition.active),Boolean(s.voyages?.active)] as const;
}

export function exteriorCottageAt(cottages:readonly LocalCottageMarker[],p:IslandPoint){
 return cottages.some(q=>q.x===p.x&&q.z===p.z);
}

/** A private presentation/occupancy overlay; never alter base save, fixtures, exports, or visit packets. */
export function safeIslandCottageExteriors(state:IslandState,markers:readonly LocalCottageMarker[]){
 if(!islandCottageSaveId(state)||!markers.length||state.bambooExpedition.active||state.voyages?.active)return EMPTY_COTTAGE_EXTERIORS;
 const ctx=islandOutdoorContext(state);
 if(!ctx)return EMPTY_COTTAGE_EXTERIORS;
 // Fossils follow the accepted cottage overlay, not the other way around.
 const occupied=new Set<string>();
 const ramp=state.highlandRamp,landings=ramp&&rampLandings(ramp);
 if(landings){occupied.add(key(landings.low));occupied.add(key(landings.high));}
 const safe:LocalCottageMarker[]=[];
 const fixtures:IslandOutdoorFixture[]=[...(state.outdoorFixtures??[])];
 for(const p of markers.slice(0,3)){
  if(occupied.has(key(p))||!Object.hasOwn(COTTAGE_ROOF_COLOR,p.style)||islandOutdoorSiteIssue(ctx,p,fixtures,state.position))continue;
  // This synthetic cell lives only in the local reachability calculation.
  fixtures.push({x:p.x,z:p.z,fixture:'low-fence',rotation:0});
  safe.push(p);
 }
 return safe.length?Object.freeze(safe):EMPTY_COTTAGE_EXTERIORS;
}

export function islandCottageExteriorEditAllowed(before:IslandState,after:IslandState,active:readonly LocalCottageMarker[]){
 if(!active.length||islandCottageSaveId(before)!==islandCottageSaveId(after))return true;
 const prev=exteriorTerrainParts(before),next=exteriorTerrainParts(after);
 if(prev.every((v,i)=>v===next[i]))return true;
 // A departure is not a terrain edit. Exterior is hidden while away.
 if(!before.bambooExpedition.active&&!before.voyages?.active&&(after.bambooExpedition.active||after.voyages?.active))return true;
 return safeIslandCottageExteriors(after,active).length===active.length;
}

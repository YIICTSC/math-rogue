import {getIslandForState,islandFacilityDoor,type IslandPoint,type IslandState} from './engine';
import {districtRoutes} from './islandDistrictActions';
import {CONSTRUCTIBLE_FACILITIES,facilityTier,STARTER_FACILITY} from './islandFacilityConstructionData';
import {facilityAchievement,FACILITY_MILESTONES} from './islandFacilityConstructionActions';
import {islandCheckup} from './islandCheckupStats';
import {CARE_IDS,type CareArea} from './islandCareData';
import {islandPaths} from './islandPaths';

const key=({x,z}:IslandPoint)=>`${x},${z}`;
const neighborKeys=({x,z}:IslandPoint)=>[`${x+1},${z}`,`${x-1},${z}`,`${x},${z+1}`,`${x},${z-1}`];
const positive=(r:Readonly<Record<string,number>>)=>Object.values(r).filter(n=>n>0).length;

/** Read-only snapshot. Finishing (or undoing) a landscape feature does not affect construction eligibility. */
export function islandLifeGuide(s:IslandState){
 const world=getIslandForState(s), info=islandCheckup(s), progress=facilityAchievement(s);
 const route=districtRoutes(s,true);
 const optional=CONSTRUCTIBLE_FACILITIES.map(id=>({id,door:islandFacilityDoor(world,id)}));
 const entries=[islandFacilityDoor(world,STARTER_FACILITY),...optional.map(row=>row.door)].filter((p):p is IslandPoint=>!!p);
 const entrances=entries.filter(p=>route.reachable.has(key(p))).length;
 const openPaths=new Set(islandPaths(s).filter(p=>route.reachable.has(key(p))).map(key));
 // Ignore isolated ornaments (and paths hidden by terrain or an obstacle).
 const decoratedPaths=(s.outdoorFixtures??[]).filter(f=>neighborKeys(f).some(k=>openPaths.has(k))).length;
 const counts:Record<CareArea,number>={
  nature:positive(s.gathered)+positive(s.fishLog)+positive(s.insectLog)+positive(s.seaLog),
  neighbor:info.neighbors,
  services:entries.length,
  routes:info.bridges+info.ramps+info.stairs,
  landscape:info.ponds+info.channelTiles+info.highlands+decoratedPaths,
  cleanup:info.parkCleanupDays,
  museum:info.donations,
  garden:info.planted+(info.greenhousePlanted??0)+Object.keys(s.orchard?.trees??{}).length,
  travel:(s.lodgeStayHistory?.length??(s.lodgeStay?1:0))+(s.resortAlbum?.cards.length??0)+(s.campJournal?.seasons.length??0),
  learning:(s.campusLedger?.stamps.length??0)+(s.skyLedger?.recorded.length??0)+(s.spaceLog?.seen.length??0),
  style:info.furnishings+info.outdoorFixtures,
 };
 return {progress,ready:optional.filter(({id,door})=>!door&&facilityTier(id)<=progress.stage).length,
  next:FACILITY_MILESTONES[progress.stage+1]??null,entrances,entries:entries.length,decoratedPaths,
  counts,areas:CARE_IDS};
}

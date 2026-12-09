import {CROP_IDS} from './farmCatalog';
import {GEOLOGY_IDS} from './museumGeologyData';
import {GREENHOUSE_BEDS} from './islandGreenhouseData';
import {islandFarmSoil,getIslandForState,type IslandState} from './engine';
import {islandPaths} from './islandPaths';
import {FISH_IDS} from './fishCatalog';
import {INSECT_IDS} from './insectCatalog';
import {SEA_IDS} from './seaCatalog';
import {FOSSIL_IDS} from './fossilCatalog';
import {RESIDENT_IDS} from './friendshipCatalog';

const countDonations=<T extends string>(ids:readonly T[],known:Partial<Record<T,true>>)=>
  ids.filter(id=>known[id]===true).length;

export function islandCheckup(state: IslandState) {
  const paths=islandPaths(state);
  const plots=islandFarmSoil(getIslandForState(state));
  const donations=countDonations(FISH_IDS,state.fishDonations)+countDonations(INSECT_IDS,state.insectDonations)
    +countDonations(SEA_IDS,state.seaDonations)+countDonations(FOSSIL_IDS,state.fossilDonations)
    +GEOLOGY_IDS.filter(id=>state.geology?.specimens[id]==='displayed').length
    +countDonations(CROP_IDS,state.plantDonations??{});
  // Count only player-built structures; generated terrain is not an achievement.
  const bridges=state.customBridges.length;
  const ponds=state.customPonds?.length??0;
  const waterfalls=state.customWaterfall?1:0;
  const channelTiles=state.customChannel?.length??0;
  const highlands=state.raisedTerrain?.length??0;
  const stairs=state.highlandRamp?.style==='stairs'?1:0;
  const ramps=state.highlandRamp&&!stairs?1:0;
  const landscapeProgress={
    connections:bridges+ramps+stairs>0,
    shapedTerrain:ponds+highlands+channelTiles>0,
    designedSpace:paths.length>0&&(state.outdoorFixtures?.length??0)>0,
  };
  return {
    parkCleanupDays:state.parkLedger?.finishedDays??0,
    bridges,ponds,channelTiles,waterfalls,highlands,ramps,stairs,landscapeProgress,
    paths:paths.length,
    pathStyles:new Set(paths.map(path=>path.style)).size,
    neighbors:RESIDENT_IDS.filter(id=>(state.friendships[id]?.points??0)>0).length,
    neighborTotal:RESIDENT_IDS.length,
    donations,
    donationTotal:FISH_IDS.length+INSECT_IDS.length+SEA_IDS.length+FOSSIL_IDS.length+GEOLOGY_IDS.length+CROP_IDS.length,
    planted:plots.filter(plot=>Object.hasOwn(state.farmPlants,plot.id)).length,
    plotTotal:plots.length,
    greenhousePlanted:state.greenhouse?GREENHOUSE_BEDS.filter(b=>Object.hasOwn(state.greenhouse!.plants,b.id)).length:null,
    greenhouseTotal:state.greenhouse?GREENHOUSE_BEDS.length:0,
    furnishings:state.homeFurnishings.length,
    outdoorFixtures:state.outdoorFixtures?.length??0,
    outdoorFixtureTypes:new Set(state.outdoorFixtures?.map(item=>item.fixture)).size,
  };
}

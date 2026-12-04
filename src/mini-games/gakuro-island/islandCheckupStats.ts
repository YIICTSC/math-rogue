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
    +countDonations(SEA_IDS,state.seaDonations)+countDonations(FOSSIL_IDS,state.fossilDonations);
  return {
    paths:paths.length,
    pathStyles:new Set(paths.map(path=>path.style)).size,
    neighbors:RESIDENT_IDS.filter(id=>(state.friendships[id]?.points??0)>0).length,
    neighborTotal:RESIDENT_IDS.length,
    donations,
    donationTotal:FISH_IDS.length+INSECT_IDS.length+SEA_IDS.length+FOSSIL_IDS.length,
    planted:plots.filter(plot=>Object.hasOwn(state.farmPlants,plot.id)).length,
    plotTotal:plots.length,
    furnishings:state.homeFurnishings.length,
    outdoorFixtures:state.outdoorFixtures?.length??0,
    outdoorFixtureTypes:new Set(state.outdoorFixtures?.map(item=>item.fixture)).size,
  };
}

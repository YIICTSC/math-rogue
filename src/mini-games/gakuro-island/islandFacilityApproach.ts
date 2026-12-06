import {getIslandForState,islandFacilityAt,type IslandFacilityId,type IslandState} from './engine';
/** Use the actual outside tile, never a preview map or a remote district button. */
export function atIslandFacility(state:IslandState,id:IslandFacilityId){
 return !state.bambooExpedition.active&&islandFacilityAt(getIslandForState(state),state.position)===id;
}

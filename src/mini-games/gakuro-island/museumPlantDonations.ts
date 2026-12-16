import type {IslandState} from './engine';
import {CROP_CATALOG,CROP_IDS,type CropId} from './farmCatalog';
import {atIslandFacility} from './islandFacilityApproach';

export type MuseumPlantDonationResult=
  | {state:IslandState;code:'donated';specimen:CropId}
  | {state:IslandState;code:'need-museum'|'unknown-specimen'|'already-donated'|'no-item'};

export function museumPlantExhibits(state:IslandState){
  return CROP_IDS.map(id=>({id,donated:state.plantDonations?.[id]===true}));
}

/** Prepare a seed donation for the museum. The UI must commit the charged save before displaying success. */
export function prepareMuseumPlantDonation(state:IslandState,id:unknown):MuseumPlantDonationResult{
  if(!atIslandFacility(state,'facility-museum'))return {state,code:'need-museum'};
  if(typeof id!=='string'||!Object.hasOwn(CROP_CATALOG,id))return {state,code:'unknown-specimen'};
  const specimen=id as CropId;
  if(state.plantDonations?.[specimen]===true)return {state,code:'already-donated'};
  const seed=CROP_CATALOG[specimen].seedItem,count=state.inventory[seed];
  if(!Number.isSafeInteger(count)||count<1)return {state,code:'no-item'};
  return {code:'donated',specimen,state:{...state,inventory:{...state.inventory,[seed]:count-1},
    plantDonations:{...state.plantDonations,[specimen]:true}}};
}

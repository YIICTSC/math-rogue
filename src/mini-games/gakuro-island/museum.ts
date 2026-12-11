import {atIslandFacility} from './islandFacilityApproach';
import {normalizeSeaStarObservation} from './museumObservationCard';
import {canWalk,getIslandForState,type IslandState} from './engine';
import {FISH_IDS} from './fishCatalog';
import {INSECT_IDS} from './insectCatalog';
import {SEA_IDS} from './seaCatalog';
import {FOSSIL_CATALOG,FOSSIL_IDS,type FossilId} from './fossilCatalog';

export type MuseumExhibit={id:FossilId;donated:boolean};
export type DonationResult=
  | {state:IslandState;code:'donated';fossil:FossilId}
  | {state:IslandState;code:'need-hall'|'unknown-fossil'|'already-donated'|'no-item';fossil?:never};

export function museumExhibits(state:IslandState):MuseumExhibit[] {
  return FOSSIL_IDS.map(id=>({id,donated:state.fossilDonations[id]===true}));
}

function atMuseum(state:IslandState) {
  if(atIslandFacility(state,'facility-museum'))return true;
  const world=getIslandForState(state),hall=world.entities.find(entity=>entity.id==='hall');
  return !!hall&&canWalk(world,state.position)&&Math.abs(state.position.x-hall.x)+Math.abs(state.position.z-hall.z)<=1;
}

/** Educational observation, not a quiz: every listed view is valid and nothing is charged. */
export function recordSeaStarObservation(state:IslandState,choice:unknown):IslandState {
  const observation=normalizeSeaStarObservation(choice,state.seaDonations.seaStar===true);
  if(!observation||state.museumSeaStarObservation||!atMuseum(state))return state;
  return {...state,museumSeaStarObservation:observation};
}

export function donateFossil(state:IslandState,id:string):DonationResult {
  if(!atMuseum(state))return {state,code:'need-hall'};
  if(!Object.hasOwn(FOSSIL_CATALOG,id))return {state,code:'unknown-fossil'};
  const fossil=id as FossilId;
  if(state.fossilDonations[fossil]===true)return {state,code:'already-donated'};
  if(!Number.isInteger(state.inventory[fossil])||state.inventory[fossil]<1)return {state,code:'no-item'};
  return {state:{...state,inventory:{...state.inventory,[fossil]:state.inventory[fossil]-1},
    fossilDonations:{...state.fossilDonations,[fossil]:true}},code:'donated',fossil};
}

const SPECIMEN_IDS={fish:FISH_IDS,insect:INSECT_IDS,sea:SEA_IDS} as const;
const DONATION_KEYS={fish:'fishDonations',insect:'insectDonations',sea:'seaDonations'} as const;
export type MuseumHabitat=keyof typeof SPECIMEN_IDS;
export type MuseumSpecimen<H extends MuseumHabitat=MuseumHabitat>=(typeof SPECIMEN_IDS)[H][number];
export type MuseumHabitatExhibit<H extends MuseumHabitat=MuseumHabitat>={id:MuseumSpecimen<H>;donated:boolean};
export type HabitatDonationResult<H extends MuseumHabitat=MuseumHabitat>=
  | {state:IslandState;code:'donated';specimen:MuseumSpecimen<H>}
  | {state:IslandState;code:'need-hall'|'unknown-specimen'|'already-donated'|'no-item';specimen?:never};

export function museumHabitatExhibits<H extends MuseumHabitat>(state:IslandState,habitat:H):MuseumHabitatExhibit<H>[] {
  if(!Object.hasOwn(SPECIMEN_IDS,habitat))return [];
  const ids:readonly MuseumSpecimen<H>[]=SPECIMEN_IDS[habitat];
  const donations:Partial<Record<MuseumSpecimen,true>>=state[DONATION_KEYS[habitat]];
  return ids.map(id=>({id,donated:donations[id]===true}));
}

export function donateHabitatSpecimen<H extends MuseumHabitat>(state:IslandState,habitat:H,id:string):HabitatDonationResult<H> {
  if(!atMuseum(state))return {state,code:'need-hall'};
  if(!Object.hasOwn(SPECIMEN_IDS,habitat))return {state,code:'unknown-specimen'};
  const ids:readonly MuseumSpecimen<H>[]=SPECIMEN_IDS[habitat];
  const specimen=ids.find(candidate=>candidate===id);
  if(specimen===undefined)return {state,code:'unknown-specimen'};
  const key=DONATION_KEYS[habitat],donations:Partial<Record<MuseumSpecimen,true>>=state[key];
  if(donations[specimen]===true)return {state,code:'already-donated'};
  if(!Number.isInteger(state.inventory[specimen])||state.inventory[specimen]<1)return {state,code:'no-item'};
  return {state:{...state,inventory:{...state.inventory,[specimen]:state.inventory[specimen]-1},
    [key]:{...donations,[specimen]:true}},code:'donated',specimen};
}

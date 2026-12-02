import {canWalk,getIsland,type IslandState} from './engine';
import {FOSSIL_CATALOG,FOSSIL_IDS,type FossilId} from './fossilCatalog';

export type MuseumExhibit={id:FossilId;donated:boolean};
export type DonationResult=
  | {state:IslandState;code:'donated';fossil:FossilId}
  | {state:IslandState;code:'need-hall'|'unknown-fossil'|'already-donated'|'no-item';fossil?:never};

export function museumExhibits(state:IslandState):MuseumExhibit[] {
  return FOSSIL_IDS.map(id=>({id,donated:state.fossilDonations[id]===true}));
}

export function donateFossil(state:IslandState,id:string):DonationResult {
  const world=getIsland(state.seed),hall=world.entities.find(entity=>entity.id==='hall');
  if(!hall||!canWalk(world,state.position)||Math.abs(state.position.x-hall.x)+Math.abs(state.position.z-hall.z)>1)
    return {state,code:'need-hall'};
  if(!Object.hasOwn(FOSSIL_CATALOG,id))return {state,code:'unknown-fossil'};
  const fossil=id as FossilId;
  if(state.fossilDonations[fossil]===true)return {state,code:'already-donated'};
  if(!Number.isInteger(state.inventory[fossil])||state.inventory[fossil]<1)return {state,code:'no-item'};
  return {state:{...state,inventory:{...state.inventory,[fossil]:state.inventory[fossil]-1},
    fossilDonations:{...state.fossilDonations,[fossil]:true}},code:'donated',fossil};
}

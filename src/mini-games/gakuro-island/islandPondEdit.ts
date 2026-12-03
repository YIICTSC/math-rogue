import {wouldPreserveIslandHighlands,wouldPreserveIslandOutdoorFixtures,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {ENERGY_PER_ACTION,spendIslandEnergy} from './islandEnergy';
import {editIslandPond,type IslandPondFailure} from './islandPondTopology';

export const ISLAND_POND_EDIT_ENERGY=ENERGY_PER_ACTION;
export type IslandPondEditAction='dig'|'fill';
export type PaidIslandPondResult=
  |{code:IslandPondFailure|'need-energy';state:IslandState}
  |{code:'dug'|'filled';state:IslandState;world:IslandWorld};

/**
 * Return a staged candidate only. Persist it against the original state and
 * publish it to the UI only on success; don't charge a second action energy.
 */
export function applyIslandPondEdit(before:IslandState,point:IslandPoint,action:IslandPondEditAction,
  reserved?:readonly IslandPoint[]):PaidIslandPondResult {
  const result=editIslandPond(before,before.customPonds??[],point,action,reserved);
  if(!('world' in result))return {code:result.code,state:before};
  if(!Number.isSafeInteger(before.energy)||before.energy<ISLAND_POND_EDIT_ENERGY)return {code:'need-energy',state:before};
  const paid=spendIslandEnergy(before)!;
  if(result.ponds.length){
    const state={...paid,customPonds:result.ponds};
    if(!wouldPreserveIslandOutdoorFixtures(state)||!wouldPreserveIslandHighlands(state))return {code:'would-block',state:before};
    return {code:result.code,state,world:result.world};
  }
  const {customPonds:_,...state}=paid;
  return {code:result.code,state,world:result.world};
}

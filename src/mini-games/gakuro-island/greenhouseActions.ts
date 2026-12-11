import {atIslandFacility} from './islandFacilityApproach';
import {canWalk,getConditions,getIslandForState,type IslandPoint,type IslandState} from './engine';
import {changeFarmBed,farmStage,type BedAction} from './farmBed';
import {GREENHOUSE_BEDS,GREENHOUSE_COST,greenhouseNearby,type GreenhouseBedId} from './islandGreenhouseData';
import type {FarmPlot} from './farm';

export function isAtGreenhouseEntrance(state:IslandState){
 if(atIslandFacility(state,'facility-greenhouse'))return true;
 const world=getIslandForState(state);
 return !state.bambooExpedition.active&&canWalk(world,state.position)&&world.entities.some(e=>e.id==='hall'&&
  Math.abs(e.x-state.position.x)+Math.abs(e.z-state.position.z)===1);
}
export function buildIslandGreenhouse(state:IslandState){
 if(!isAtGreenhouseEntrance(state))return {state,code:'need-hall' as const};
 if(state.greenhouse)return {state,code:'greenhouse-exists' as const};
 const cost=GREENHOUSE_COST,day=getConditions(state).day;
 if(day<state.farmDay||day>100_000)return {state,code:'clock-rollback' as const};
 if(state.coins<cost.coins||state.inventory.wood<cost.wood||state.inventory.stone<cost.stone)return {state,code:'greenhouse-materials' as const};
 return {code:'greenhouse-built' as const,state:{...state,coins:state.coins-cost.coins,
  inventory:{...state.inventory,wood:state.inventory.wood-cost.wood,stone:state.inventory.stone-cost.stone},
  greenhouse:{version:1 as const,day,plants:{},watered:{}}}};
}
export function greenhousePlots(state:IslandState):FarmPlot[]{
 const ledger=state.greenhouse,day=getConditions(state).day;
 if(!ledger)return [];
 return GREENHOUSE_BEDS.map(b=>{
  const crop=ledger.plants[b.id],wet=ledger.watered[b.id]===day;
  return {...b,crop:crop?.crop,stage:crop?farmStage(crop):'empty',waterings:crop?.waterings??0,wet,wateredToday:wet};
 });
}
export function useGreenhouseBed(state:IslandState,inside:IslandPoint,id:GreenhouseBedId,action:BedAction){
 if(!isAtGreenhouseEntrance(state))return {state,code:'need-hall' as const};
 const ledger=state.greenhouse;
 if(!ledger||!greenhouseNearby(inside).some(b=>b.id===id))return {state,code:'too-far' as const};
 const now=getConditions(state).day;
 if(now>100_000)return {state,code:'clock-rollback' as const};
 const result=changeFarmBed(ledger,state.inventory,id,now,Math.max(ledger.day,state.farmDay),action);
 if(!('ledger' in result))return {state,code:result.code};
 return {code:result.code,state:{...state,inventory:result.inventory,greenhouse:{version:1 as const,...result.ledger}}};
}

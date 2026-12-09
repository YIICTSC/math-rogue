import {getConditions,type IslandState} from './engine';
import {waterCrop} from './farm';
import {ENERGY_PER_ACTION} from './islandEnergy';

export type FarmRobotBlock='ifDry'|'water';
type Result={code:'ready';token:string;energy:number;state:IslandState}|{code:'not-programmed'|'no-energy'|'unavailable'|'stale'};
export function previewFarmRobot(state:IslandState,id:string,program:readonly FarmRobotBlock[]):Result{
 if(program.length!==2||program[0]!=='ifDry'||program[1]!=='water')return {code:'not-programmed'};
 if(!Number.isSafeInteger(state.energy)||state.energy<ENERGY_PER_ACTION)return {code:'no-energy'};
 const next=waterCrop(state,id);
 if(next.code!=='watered')return {code:'unavailable'};
 const plot=state.farmPlants[id];
 const token=JSON.stringify([state.mode,state.seed,state.createdAt,state.position.x,state.position.z,id,
  getConditions(state).day,state.energy,state.inventory.wateringCan,plot.crop,plot.plantedDay,plot.waterings,plot.lastWaterDay]);
 return {code:'ready',token,energy:ENERGY_PER_ACTION,state:{...next.state,energy:state.energy-ENERGY_PER_ACTION}};
}
export function confirmFarmRobot(state:IslandState,id:string,program:readonly FarmRobotBlock[],token:string):Result{
 const next=previewFarmRobot(state,id,program);
 return next.code==='ready'&&next.token===token?next:{code:'stale'};
}

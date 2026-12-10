import {getTile,getConditions,type IslandConditions,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {farmPlots} from './farm';

const taxi=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const compassLeg=(start:IslandPoint,target:IslandPoint)=>{
 const dx=target.x-start.x,dz=target.z-start.z;
 return {dx,dz,steps:taxi(start,target)};
};
export const surveyBetween=(start:IslandPoint,end:IslandPoint)=>{
 const width=Math.abs(start.x-end.x)+1,depth=Math.abs(start.z-end.z)+1;
 return {width,depth,area:width*depth,span:Math.hypot(start.x-end.x,start.z-end.z)};
};
export const minutesToMidnight=({hour,minute}:IslandConditions)=>1440-(hour*60+minute);
export function probeShore(world:IslandWorld,position:IslandPoint,ponds:readonly IslandPoint[]=[]){
 const nearby=world.tiles.filter(t=>(t.terrain==='sea'||t.terrain==='river')&&taxi(position,t)<=3)
  .sort((a,b)=>taxi(a,position)-taxi(b,position)||a.z-b.z||a.x-b.x);
 const local=getTile(world,position.x,position.z);
 return {bridge:local?.terrain==='bridge',targets:nearby.map(t=>({position:t,steps:taxi(position,t),water:ponds.some(p=>p.x===t.x&&p.z===t.z)?'pond' as const:t.terrain==='sea'?'sea' as const:'river' as const}))};
}
export function nextWeatherReading(state:IslandState){
 const now=getConditions(state);
 const horizon=240-((now.hour%4)*60+now.minute);
 return {horizon,next:getConditions({...state,clockMinutes:state.clockMinutes+horizon})};
}
export function probeSoil(state:IslandState){
 return farmPlots(state).filter(plot=>taxi(state.position,plot)<=1);
}

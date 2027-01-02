import { MAX_LIGHT,type Adventure } from './state';
import { beaconCoverage } from './dungeonBeacon';
import { fieldFloor, terrainAt, pathsFrom, pathTo } from './frontierWorld';
import { circuitEffects } from './ruinSystems';
import { ruinCondition } from './ruinConditions';
import { ENTRY_CELL, floorKey, neighbor, type Feature } from './world';

export const ITINERARY_STEPS=12;
export type ItineraryLightPolicy='lit'|'oil';
/** The same cost is used by normal walking, itinerary forecasts and reserve checks. */
export function stepLightCost(s:Adventure,cell:number,threat:number){
 return lightCostForecast(s)(cell,threat);
}
function lightCostForecast(s:Adventure){
 const base=1+ruinCondition(s.location,s.delve!.floor).light+(circuitEffects(s).light??0);
 const coverage=new Set(beaconCoverage(s)),scout=s.character.calling==='scout';
 return (cell:number,threat:number)=>scout&&threat%2!==0?0:Math.max(0,base-Number(coverage.has(cell)));
}
/** The reserve is deliberately capped at one flask per leg. Never spend it before needed. */
export function litStep(s:Adventure,cell:number,threat:number,light:number,oil:number,cost=stepLightCost(s,cell,threat)){
 const refill=light<=cost&&oil>0&&light<14;
 const charged=refill?Math.min(MAX_LIGHT,light+12):light;
 return {allowed:charged>cost,refill,light:Math.max(0,charged-cost)};
}
export function litLeg(s:Adventure,path:number[],policy:ItineraryLightPolicy,cost=lightCostForecast(s)){
 let light=s.delve!.light,oil=policy==='oil'?Math.min(1,s.goods.lantern):0,used=0,steps=0;
 for(const [i,cell] of path.slice(0,ITINERARY_STEPS).entries()){
  const threat=s.delve!.threat+i+1,next=litStep(s,cell,threat,light,oil,cost(cell,threat));
  if(!next.allowed)break;
  if(next.refill){oil--;used++;}
  light=next.light;steps++;
 }
 return {steps,light,used};
}
const guarded=(f:Feature|undefined)=>f!==undefined&&['guardian','pack','trap','runes','stairs'].includes(f);
export function itineraryGoals(s:Adventure){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.hp<=0||s.fallenAt!==null)return [];
 const r=s.floors[floorKey(s.location,d.floor)];
 if(!r?.layoutVersion)return [];
 const floor=fieldFloor(s),seen=new Set(r.seen),cleared=new Set(r.cleared);
 const blocked=(cell:number)=>guarded(floor.features[cell])&&!cleared.has(cell);
 const dry=(cell:number)=>floor.open.has(cell)&&seen.has(cell)&&terrainAt(s,cell,d.floor,floor)==='floor';
 const paths=pathsFrom(d.cell,(next,from)=>dry(next)&&(!blocked(next))&&(!blocked(from)||(from===d.cell&&next===d.previous)));
 const goals=[ENTRY_CELL,...r.seen.filter(cell=>cell!==ENTRY_CELL&&floor.features[cell]&&(!cleared.has(cell)||floor.features[cell]==='stairs'))];
 if(r.supplyCache&&seen.has(r.supplyCache.cell))goals.push(r.supplyCache.cell);
 for(const mark of r.waymarks??[])if(seen.has(mark.cell))goals.push(mark.cell);

 const cost=lightCostForecast(s);
 return [...new Set(goals)].map(goal=>{
  const feature=floor.features[goal];
  const approach=guarded(feature)&&goal!==d.cell;
  const ends=approach?[0,1,2,3].map(dir=>neighbor(goal,dir)):[goal];
  const endpoint=ends.filter(cell=>paths.has(cell)).sort((a,b)=>paths.get(a)!.steps-paths.get(b)!.steps||a-b)[0];
  const path=endpoint===undefined?[]:pathTo(paths,d.cell,endpoint);
  let light=d.light;
  for(const [i,cell] of path.slice(0,ITINERARY_STEPS).entries()){
   light=Math.max(0,light-cost(cell,d.threat+i+1));
  }
  return {goal,feature,supply:r.supplyCache?.cell===goal,waymark:r.waymarks?.find(mark=>mark.cell===goal)?.kind,endpoint,approach,path,light,lit:litLeg(s,path,'lit',cost),oil:litLeg(s,path,'oil',cost),reachable:endpoint!==undefined};
 }).sort((a,b)=>Number(b.reachable)-Number(a.reachable)||Number(a.goal!==ENTRY_CELL)-Number(b.goal!==ENTRY_CELL)||a.path.length-b.path.length||a.goal-b.goal);
}
export function itineraryPath(s:Adventure,goal:number){
 if(!Number.isSafeInteger(goal))return [];
 return itineraryGoals(s).find(q=>q.goal===goal)?.path.slice(0,ITINERARY_STEPS)??[];
}

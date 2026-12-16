import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {PARK_FACILITY,PARK_HOURS,PARK_LITTER,isParkLitter,parkCount,parseParkLedger,type ParkLitter} from './islandParkData';

export const PARK_ENTRY={x:4,z:5},PARK_STATION={x:4,z:1};
export const PARK_SCATTER=[
 [{x:1,z:3},{x:4,z:4},{x:7,z:3}],
 [{x:2,z:4},{x:5,z:2},{x:7,z:4}],
 [{x:1,z:4},{x:3,z:2},{x:6,z:3}],
] as const satisfies readonly (readonly IslandPoint[])[];
export const PARK_POND=[{x:1,z:1},{x:1,z:2},{x:2,z:1}] as const;
const key=(p:IslandPoint)=>p.x+','+p.z;
export const parkWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<9&&p.z>=0&&p.z<6&&
 key(p)!==key(PARK_STATION)&&!PARK_POND.some(t=>key(p)===key(t));
export function nearParkSite(p:IslandPoint,q:IslandPoint){
 if(!freePositionAllowed(p,parkWalkable))return false;
 const here=movementCell(p);return Math.abs(here.x-q.x)+Math.abs(here.z-q.z)<=1;
}
export function parkPlan(s:IslandState){
 const {day,hour}=getConditions(s),past=s.parkLedger;
 const pattern=(Math.max(1,day)-1)%PARK_SCATTER.length,spots=PARK_SCATTER[pattern];
 return {day,pattern,open:hour>=PARK_HOURS[0]&&hour<PARK_HOURS[1],
  blocked:!parkCount(day,1)||Boolean(past&&past.day>day),
  spots:PARK_LITTER.map((id,i)=>({id,...spots[i]})),
  picked:past?.day===day?past.picked:[],sorted:past?.day===day?past.sorted:[],finishedDays:past?.finishedDays??0};
}
export type ParkAction={kind:'pick';item:ParkLitter}|{kind:'sort';item:ParkLitter;bin:ParkLitter};
export type ParkCode='picked'|'sorted'|'finished'|'closed'|'far'|'already'|'wrong'|'missing'|'clock'|'stale'|'save-failed'|'unavailable';
export function applyParkAction(s:IslandState,p:IslandPoint,a:ParkAction):{code:ParkCode;next?:IslandState}{
 if(!isParkLitter(a.item)||!atIslandFacility(s,PARK_FACILITY)||s.parkLedger&&!parseParkLedger(s.parkLedger))return {code:'unavailable'};
 const v=parkPlan(s);
 if(v.blocked)return {code:'clock'};
 if(!v.open)return {code:'closed'};
 if(a.kind==='pick'){
  if(!nearParkSite(p,v.spots.find(t=>t.id===a.item)!))return {code:'far'};
  if(v.picked.includes(a.item))return {code:'already'};
  const picked=PARK_LITTER.filter(id=>id===a.item||v.picked.includes(id));
  return {code:'picked',next:{...s,parkLedger:{version:1,day:v.day,picked,sorted:v.sorted,finishedDays:v.finishedDays}}};
 }
 if(a.kind!=='sort'||!isParkLitter(a.bin))return {code:'unavailable'};
 if(!nearParkSite(p,PARK_STATION))return {code:'far'};
 if(v.sorted.includes(a.item))return {code:'already'};
 if(!v.picked.includes(a.item))return {code:'missing'};
 if(a.bin!==a.item)return {code:'wrong'};
 const sorted=PARK_LITTER.filter(id=>id===a.item||v.sorted.includes(id)),complete=sorted.length===PARK_LITTER.length;
 return {code:complete?'finished':'sorted',next:{...s,parkLedger:{version:1,day:v.day,picked:v.picked,sorted,finishedDays:v.finishedDays+(complete?1:0)}}};
}

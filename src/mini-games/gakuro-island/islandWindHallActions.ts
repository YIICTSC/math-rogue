import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {WIND_HALL,WIND_HALL_HOURS,WIND_PROGRAMS,WIND_PROGRAM_IDS,isWindProgram,parseWindHallLedger,type WindNote,type WindProgram} from './islandWindHallData';
export const WIND_STAGE={x:4,z:1},WIND_ENTRY={x:4,z:5};
export const WIND_BENCHES=[{x:2,z:2},{x:6,z:2},{x:2,z:3},{x:6,z:3}];
export const windWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<9&&p.z>=0&&p.z<6&&
 !(p.x===WIND_STAGE.x&&p.z===WIND_STAGE.z)&&!WIND_BENCHES.some(b=>b.x===p.x&&b.z===p.z);
export function atWindStage(p:IslandPoint){
 const here=movementCell(p);return freePositionAllowed(p,windWalkable)&&Math.abs(here.x-WIND_STAGE.x)+Math.abs(here.z-WIND_STAGE.z)===1;
}
export function windHallOpen(s:IslandState){
 const {hour}=getConditions(s);return hour>=WIND_HALL_HOURS[0]&&hour<WIND_HALL_HOURS[1];
}
export type WindHallCode='recorded'|'replay'|'sequence'|'closed'|'unavailable'|'far'|'stale'|'save-failed';
export function finishWindProgram(s:IslandState,p:IslandPoint,id:WindProgram,notes:readonly WindNote[]):{code:WindHallCode;next?:IslandState}{
 if(!isWindProgram(id)||!atIslandFacility(s,WIND_HALL)||s.windHall&&!parseWindHallLedger(s.windHall))return {code:'unavailable'};
 if(!windHallOpen(s))return {code:'closed'};
 if(!atWindStage(p))return {code:'far'};
 const expected=WIND_PROGRAMS[id].notes;
 if(notes.length!==expected.length||notes.some((n,i)=>n!==expected[i]))return {code:'sequence'};
 const prior=s.windHall?.programs??[];
 if(prior.includes(id))return {code:'replay'};
 return {code:'recorded',next:{...s,windHall:{version:1,programs:WIND_PROGRAM_IDS.filter(p=>p===id||prior.includes(p))}}};
}

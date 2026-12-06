import {getConditions,type IslandState,type IslandPoint} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';
import {LAB,LAB_STATIONS,parseWeatherLabLog,type LabReading,type LabStation} from './islandWeatherLabData';

export const LAB_ENTRY={x:3,z:5};
export const labWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<=6&&p.z>=2&&p.z<=5;
export function nearLabStation(p:IslandPoint):LabStation|undefined{
 if(!freePositionAllowed(p,labWalkable))return;
 const cell=movementCell(p);
 return LAB_STATIONS.find(s=>s.x===cell.x&&s.z===cell.z)?.id;
}
export const labOpen=(s:IslandState)=>{const h=getConditions(s).hour;return h>=9&&h<18;};
export function liveLabSample(s:IslandState):LabReading{
 const {day,hour,weather}=getConditions(s),block=Math.floor(hour/4);
 // Synthetic instrument readings for the island, not a report from a real weather station.
 let seed=0;
 for(const ch of s.seed)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
 return {day,block,weather,wind:(seed+day+block*3)%4,rain:weather==='rain'?1+(seed+day*3+block)%9:0};
}
export const labSampleKey=(r:LabReading)=>[r.day,r.block,r.weather,r.wind,r.rain].join(':');
export type LabAnswers=Partial<Record<LabStation,string|number>>;
export type LabResult='read'|'recorded'|'repeat'|'wrong'|'need-all'|'closed'|'far'|'unavailable'|'stale'|'save-failed';
export function verifyLabReading(s:IslandState,p:IslandPoint,station:LabStation,snapshot:string,value:string|number):LabResult{
 if(!atIslandFacility(s,LAB))return 'unavailable';
 if(!labOpen(s))return 'closed';
 const current=liveLabSample(s);
 if(labSampleKey(current)!==snapshot)return 'stale';
 if(nearLabStation(p)!==station)return 'far';
 const correct=station==='sky'?current.weather:station==='wind'?current.wind:current.rain;
 return value===correct?'read':'wrong';
}
export function checkLabReport(s:IslandState,p:IslandPoint,snapshot:string,answers:LabAnswers):{code:LabResult;next?:IslandState}{
 if(!atIslandFacility(s,LAB)||s.weatherLabLog&&!parseWeatherLabLog(s.weatherLabLog))return {code:'unavailable'};
 if(!labOpen(s))return {code:'closed'};
 const sample=liveLabSample(s);
 if(labSampleKey(sample)!==snapshot)return {code:'stale'};
 if(!nearLabStation(p))return {code:'far'};
 if(answers.sky!==sample.weather||answers.wind!==sample.wind||answers.rain!==sample.rain)return {code:'need-all'};
 const old=s.weatherLabLog?.readings??[];
 if(old.some(r=>r.day===sample.day))return {code:'repeat'};
 if(old.at(-1)&&old.at(-1)!.day>sample.day)return {code:'stale'};
 return {code:'recorded',next:{...s,weatherLabLog:{version:1,readings:[...old,sample].slice(-8)}}};
}

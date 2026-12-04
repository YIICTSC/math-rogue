import type {IslandState} from './engine';
import {islandCheckup} from './islandCheckupStats';
import {orchardEntrance} from './orchardActions';
import {CONSULTATION_GOALS,isConsultationGoal,parseConsultation,type ConsultationGoal} from './islandConsultationData';

export function consultationMetrics(state:IslandState){
 const c=islandCheckup(state);
 return {
  connections:[c.bridges+c.ramps,c.paths],
  growing:[c.planted+(c.greenhousePlanted??0)+Object.keys(state.orchard?.trees??{}).length,
   Object.keys(state.flowerGarden?.plants??{}).length],
  welcome:[c.neighbors,Number(Boolean(state.lodgeStay))+Number(Boolean(state.cafe?.receipts.length))],
  museum:[c.donations,c.pathStyles+c.outdoorFixtureTypes],
 } as const;
}
export const CONSULTATION_TARGETS={connections:[1,3],growing:[2,1],welcome:[2,1],museum:[3,2]} as const;
export const consultationEligible=(s:IslandState,id:ConsultationGoal)=>consultationMetrics(s)[id].every((n,i)=>n>=CONSULTATION_TARGETS[id][i]);
export type ConsultationCode='stamped'|'already'|'incomplete'|'unavailable'|'stale'|'save-failed';
export function recordConsultation(s:IslandState,id:ConsultationGoal):{code:ConsultationCode;next?:IslandState}{
 if(!isConsultationGoal(id)||!orchardEntrance(s)||s.consultation&&!parseConsultation(s.consultation))return {code:'unavailable'};
 if(s.consultation?.stamps.includes(id))return {code:'already'};
 if(!consultationEligible(s,id))return {code:'incomplete'};
 const stamps=CONSULTATION_GOALS.filter(t=>t===id||s.consultation?.stamps.includes(t));
 return {code:'stamped',next:{...s,consultation:{version:1,stamps}}};
}

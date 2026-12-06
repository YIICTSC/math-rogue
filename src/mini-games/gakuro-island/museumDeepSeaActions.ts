import {atIslandFacility} from './islandFacilityApproach';
import type {IslandState} from './engine';
import {orchardEntrance} from './orchardActions';
import {DEEP_SEA_IDS,DEEP_SEA_STOPS,isDeepSeaStop,parseDeepSeaLog,type DeepSeaStop} from './museumDeepSeaData';
export type DeepSeaObservation=Readonly<{zone:DeepSeaStop;depth:number;lamp:boolean}>;
export type DeepSeaCode='recorded'|'already'|'light'|'unavailable'|'stale'|'save-failed';
export function recordDeepSeaObservation(s:IslandState,a:DeepSeaObservation):{code:DeepSeaCode;next?:IslandState}{
 if((!orchardEntrance(s)&&!atIslandFacility(s,'facility-museum'))||!isDeepSeaStop(a.zone)||typeof a.lamp!=='boolean'||!Number.isSafeInteger(a.depth)||
    a.depth!==DEEP_SEA_STOPS[a.zone].depth||s.deepSeaLog&&!parseDeepSeaLog(s.deepSeaLog))return {code:'unavailable'};
 if(s.deepSeaLog?.observed.includes(a.zone))return {code:'already'};
 if(a.lamp!==DEEP_SEA_STOPS[a.zone].lamp)return {code:'light'};
 const observed=DEEP_SEA_IDS.filter(id=>id===a.zone||s.deepSeaLog?.observed.includes(id));
 return {code:'recorded',next:{...s,deepSeaLog:{version:1,observed}}};
}

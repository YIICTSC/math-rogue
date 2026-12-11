import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {FAIR_HOURS,FAIR_PATTERNS,FAIR_SITE,readFairAlbum,type FairToken} from './islandFairData';
export type FairResult='ready'|'recorded'|'wrong-pattern'|'too-far'|'closed'|'stale'|'unavailable'|'duplicate'|'save-failed';
export function fairRound(s:IslandState){
 const {season,day,hour}=getConditions(s);
 return {season,pattern:FAIR_PATTERNS[season],open:hour>=FAIR_HOURS[0]&&hour<FAIR_HOURS[1],key:JSON.stringify([s.mode,s.seed,s.createdAt,day,season])};
}
export function checkFair(s:IslandState,p:IslandPoint,key:string,pattern:readonly FairToken[],station:0|1|2):{code:FairResult;next?:IslandState}{
 if(!atIslandFacility(s,FAIR_SITE))return {code:'unavailable'};
 const r=fairRound(s);
 if(!r.open)return {code:'closed'};
 if(key!==r.key)return {code:'stale'};
 if(!atRetailStand(p,station))return {code:'too-far'};
 if(station!==0&&(pattern.length!==r.pattern.length||r.pattern.some((token,i)=>pattern[i]!==token)))return {code:'wrong-pattern'};
 if(station!==2)return {code:'ready'};
 if(s.fairAlbum?.badges.includes(r.season))return {code:'duplicate'};
 return {code:'recorded',next:{...s,fairAlbum:readFairAlbum({version:1,badges:[...(s.fairAlbum?.badges??[]),r.season]})}};
}

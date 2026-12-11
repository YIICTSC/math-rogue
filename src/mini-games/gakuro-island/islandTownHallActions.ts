import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {TOWN_HOURS,TOWN_IDEA_IDS,TOWN_SITE,readTownJournal,type TownIdea} from './islandTownHallData';
export type TownResult='recorded'|'unchanged'|'too-far'|'closed'|'stale'|'unavailable'|'save-failed';
export function townRound(s:IslandState){
 const {season,hour,day}=getConditions(s);
 return {season,key:[s.mode,s.seed,s.createdAt,day,season].join(':'),open:hour>=TOWN_HOURS[0]&&hour<TOWN_HOURS[1]};
}
export function saveTownIdea(s:IslandState,p:IslandPoint,key:string,idea:TownIdea|undefined):{code:TownResult;next?:IslandState}{
 if(!atIslandFacility(s,TOWN_SITE))return {code:'unavailable'};
 const today=townRound(s);
 if(!today.open)return {code:'closed'};
 if(key!==today.key)return {code:'stale'};
 if(!atRetailStand(p,2))return {code:'too-far'};
 if(idea!==undefined&&!TOWN_IDEA_IDS.includes(idea))return {code:'unavailable'};
 const plans={...s.townJournal?.plans};
 if(plans[today.season]===idea)return {code:'unchanged'};
 if(idea)plans[today.season]=idea;else delete plans[today.season];
 const townJournal=readTownJournal({version:1,plans,outings:s.townJournal?.outings});
 return {code:'recorded',next:{...s,townJournal}};
}

import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {CAMP_SITE,CAMP_STEPS,CAMP_HOURS,CAMP_WATCH,readCampJournal,type CampStep} from './islandCampData';

export type CampAnswers=Readonly<Partial<Record<CampStep,string>>>;
export type CampResult='prepared'|'not-yet'|'wrong'|'too-far'|'closed'|'stale'|'already'|'recorded'|'unavailable'|'save-failed';

export const campRound=(s:IslandState)=>{
 const {day,hour,season}=getConditions(s);
 return {season,day,key:s.mode+':'+s.seed+':'+s.createdAt+':'+day+':'+season,open:hour>=CAMP_HOURS[0]&&hour<CAMP_HOURS[1]};
};
const answer=(step:CampStep,season:ReturnType<typeof campRound>['season'])=>
 step==='tent'?'flat':step==='light'?'lantern':String(CAMP_WATCH[season].count);

function access(s:IslandState,p:IslandPoint,tag:string,index:number):CampResult|undefined{
 if(!atIslandFacility(s,CAMP_SITE))return 'unavailable';
 const r=campRound(s);
 if(!r.open)return 'closed';
 if(tag!==r.key)return 'stale';
 if(!atRetailStand(p,index))return 'too-far';
}
export function checkCampStep(s:IslandState,p:IslandPoint,tag:string,step:CampStep,value:string,draft:CampAnswers):CampResult{
 const index=CAMP_STEPS.indexOf(step);
 if(index<0)return 'unavailable';
 const issue=access(s,p,tag,index);if(issue)return issue;
 const {season}=campRound(s);
 if(CAMP_STEPS.slice(0,index).some(name=>draft[name]!==answer(name,season)))return 'not-yet';
 return value===answer(step,season)?'prepared':'wrong';
}
export function finishCamp(s:IslandState,p:IslandPoint,tag:string,choices:CampAnswers):{code:CampResult;next?:IslandState}{
 const issue=access(s,p,tag,2);if(issue)return {code:issue};
 const {season}=campRound(s);
 if(CAMP_STEPS.some(step=>choices[step]!==answer(step,season)))return {code:'not-yet'};
 if(s.campJournal?.seasons.includes(season))return {code:'already'};
 const campJournal=readCampJournal({version:1,seasons:[...(s.campJournal?.seasons??[]),season]});
 return campJournal?{code:'recorded',next:{...s,campJournal}}:{code:'stale'};
}

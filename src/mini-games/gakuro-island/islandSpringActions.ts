import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {SPRING_SITE,SPRING_STEPS,SPRING_HOURS,SPRING_POSTCARDS,readSpringJournal,type SpringStep} from './islandSpringData';

export type SpringAnswers=Readonly<Partial<Record<SpringStep,string>>>;
export type SpringResult='prepared'|'not-yet'|'wrong'|'too-far'|'closed'|'stale'|'already'|'recorded'|'unavailable'|'save-failed';
export const springRound=(s:IslandState)=>{
 const {day,hour,season}=getConditions(s);
 return {season,day,key:s.mode+':'+s.seed+':'+s.createdAt+':'+day+':'+season,open:hour>=SPRING_HOURS[0]&&hour<SPRING_HOURS[1]};
};
const answer=(step:SpringStep,season:ReturnType<typeof springRound>['season'])=>{
 const model=SPRING_POSTCARDS[season];
 return step==='wash'?'rinse':step==='blend'?model.warm+':'+model.cool:season;
};
function access(s:IslandState,p:IslandPoint,tag:string,index:number):SpringResult|undefined{
 if(!atIslandFacility(s,SPRING_SITE))return 'unavailable';
 const r=springRound(s);
 if(!r.open)return 'closed';
 if(tag!==r.key)return 'stale';
 if(!atRetailStand(p,index))return 'too-far';
}
export function checkSpringStep(s:IslandState,p:IslandPoint,tag:string,step:SpringStep,value:string,draft:SpringAnswers):SpringResult{
 const index=SPRING_STEPS.indexOf(step);
 if(index<0)return 'unavailable';
 const issue=access(s,p,tag,index);if(issue)return issue;
 const {season}=springRound(s);
 if(SPRING_STEPS.slice(0,index).some(s=>draft[s]!==answer(s,season)))return 'not-yet';
 return value===answer(step,season)?'prepared':'wrong';
}
export function finishSpring(s:IslandState,p:IslandPoint,tag:string,choices:SpringAnswers):{code:SpringResult;next?:IslandState}{
 const issue=access(s,p,tag,2);if(issue)return {code:issue};
 const {season}=springRound(s);
 if(SPRING_STEPS.some(step=>choices[step]!==answer(step,season)))return {code:'not-yet'};
 if(s.springJournal?.seasons.includes(season))return {code:'already'};
 const springJournal=readSpringJournal({version:1,seasons:[...(s.springJournal?.seasons??[]),season]});
 return springJournal?{code:'recorded',next:{...s,springJournal}}:{code:'stale'};
}

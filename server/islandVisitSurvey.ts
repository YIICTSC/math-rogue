import {emptySurvey,foundInsect,readSurveyCommand,readSurveyState,surveyCompleted,SURVEY_ROUTES,type Find,type SurveyResult,type SurveySpot,type SurveyState} from '../src/mini-games/gakuro-island/islandSharedSurvey';

// Only discovered clues or findings are sent to spectators. A new route changes the habitat clues.
const routes:readonly (readonly (Find|null)[])[]=[
 ['butterfly',null,'beetle','shell'],
 ['ladybug','grasshopper','fossil',null],
 [null,'dragonfly','firefly','bottle'],
];
const clue=(answer:Find|null):SurveySpot=>answer===null?'empty':foundInsect(answer)?'wings':'shine';

export function readStoredSurvey(input:unknown):SurveyState|null{
 const state=readSurveyState(input);
 return state&&state.spots.every((spot,i)=>spot==='unknown'||spot===clue(routes[state.route][i])||spot===routes[state.route][i])
  ?state:null;
}

export function applySurveyCommand(s:SurveyState,input:unknown):{state:SurveyState;result:SurveyResult}{
 const d=readSurveyCommand(input);
 if(!d)return {state:s,result:'invalid'};
 if(s.ops.includes(d.id))return {state:s,result:'duplicate'};
 if(s.rev!==d.rev)return {state:s,result:'stale'};
 if(d.action==='next'){
  if(!surveyCompleted(s)||s.route===SURVEY_ROUTES-1)return {state:s,result:'invalid'};
  const next=readStoredSurvey({...emptySurvey(s.route+1),ops:[...s.ops,d.id]});
  return next?{state:next,result:'accepted'}:{state:s,result:'invalid'};
 }
 const current=s.spots[d.spot],answer=routes[s.route][d.spot],spots=[...s.spots];
 if(d.action==='inspect'){
  if(current!=='unknown')return {state:s,result:'invalid'};
  spots[d.spot]=clue(answer);
 }else{
  if(!answer||(current!=='wings'&&current!=='shine'))return {state:s,result:'invalid'};
  if((d.action==='net')!==foundInsect(answer))return {state:s,result:'wrong-tool'};
  spots[d.spot]=answer;
 }
 const next=readStoredSurvey({rev:s.rev+1,route:s.route,spots,ops:[...s.ops,d.id]});
 return next?{state:next,result:'accepted'}:{state:s,result:'invalid'};
}

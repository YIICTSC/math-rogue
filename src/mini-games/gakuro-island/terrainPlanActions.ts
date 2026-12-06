import {createIslandOutdoorHistory,editIslandOutdoor,redoIslandOutdoor,undoIslandOutdoor} from './islandOutdoorHistory';
import type {IslandOutdoorFixtureId} from './islandOutdoorTopology';
import {wouldPreserveIslandHighlands,wouldPreserveIslandOutdoorFixtures,type IslandPoint,type IslandState} from './engine';
import {createChannelHistory,recordChannelEdit,replayChannelEdit,wouldPreserveIslandChannel} from './islandChannel';
import {createIslandHighlandHistory,editIslandHighlands,redoIslandHighland,undoIslandHighland} from './islandHighlandHistory';
import {createIslandPathHistory,editIslandPathPlan,redoIslandPath,undoIslandPath} from './islandPathHistory';
import {createIslandPondHistory,recordIslandPondEdit,replayIslandPondEdit} from './islandPondEdit';
import {wouldPreserveIslandPonds} from './islandPondTopology';
import {guardIslandLodgeGeometryEdit} from './islandLodgeRuntimeSafety';
import {districtLayoutIssue} from './islandDistrictActions';
import type {PathStyle} from './islandPathCatalog';

export const TERRAIN_PLAN_LIMIT=8;
export type TerrainPlanOp=
 |{kind:'path';point:IslandPoint;style:PathStyle|null}
 |{kind:'pond';point:IslandPoint;mode:'dig'|'fill'}
 |{kind:'highland';point:IslandPoint;mode:'raise'|'lower'}
 |{kind:'channel';cells:readonly IslandPoint[];mode:'dig'|'fill'}
 |{kind:'outdoor';point:IslandPoint;mode:'place';fixture:IslandOutdoorFixtureId}
 |{kind:'outdoor';point:IslandPoint;mode:'rotate'|'remove'};
type Step=
 |{kind:'path';history:ReturnType<typeof createIslandPathHistory>}
 |{kind:'pond';history:ReturnType<typeof createIslandPondHistory>}
 |{kind:'highland';history:ReturnType<typeof createIslandHighlandHistory>}
 |{kind:'channel';history:ReturnType<typeof createChannelHistory>}
 |{kind:'outdoor';history:ReturnType<typeof createIslandOutdoorHistory>};
type Owner=Pick<IslandState,'seed'|'mode'|'createdAt'>;
type Entry=Readonly<{steps:readonly Step[]}>;
export type TerrainPlanHistory=Readonly<{owner?:Owner;past:readonly Entry[];future:readonly Entry[]}>;
export type TerrainPlanResult={state:IslandState;history:TerrainPlanHistory;code:string;failedStep?:number};
export const createTerrainPlanHistory=():TerrainPlanHistory=>({past:[],future:[]});
const owns=(s:IslandState,h:TerrainPlanHistory)=>!h.owner||s.seed===h.owner.seed&&s.mode===h.owner.mode&&s.createdAt===h.owner.createdAt;
const safe=(before:IslandState,after:IslandState)=>
 wouldPreserveIslandOutdoorFixtures(after)&&wouldPreserveIslandPonds(after)&&wouldPreserveIslandHighlands(after)&&
 wouldPreserveIslandChannel(after)&&guardIslandLodgeGeometryEdit(before,null,after,null).code==='ready';

function stage(s:IslandState,op:TerrainPlanOp){
 switch(op.kind){
  case 'outdoor':{const r=editIslandOutdoor(s,createIslandOutdoorHistory(),op.mode==='place'?{kind:op.mode,point:op.point,fixture:op.fixture}:{kind:op.mode,point:op.point});return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'path':{const r=editIslandPathPlan(s,createIslandPathHistory(),[{position:op.point,style:op.style}]);return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'pond':{const r=recordIslandPondEdit(s,createIslandPondHistory(),op.point,op.mode);return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'highland':{const r=editIslandHighlands(s,createIslandHighlandHistory(),[op.point],op.mode);return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'channel':{const r=recordChannelEdit(s,createChannelHistory(),op.cells,op.mode);return {...r,step:{kind:op.kind,history:r.history} as Step};}
 }
}
function restage(s:IslandState,step:Step,direction:'undo'|'redo'){
 switch(step.kind){
  case 'outdoor':{const r=(direction==='undo'?undoIslandOutdoor:redoIslandOutdoor)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'path':{const r=(direction==='undo'?undoIslandPath:redoIslandPath)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'pond':{const r=replayIslandPondEdit(s,step.history,direction);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'highland':{const r=(direction==='undo'?undoIslandHighland:redoIslandHighland)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'channel':{const r=replayChannelEdit(s,step.history,direction);return {...r,step:{kind:step.kind,history:r.history} as Step};}
 }
}
/** The caller may publish these two values only after one save against the original state. */
export function stageTerrainPlan(state:IslandState,history:TerrainPlanHistory,ops:readonly TerrainPlanOp[]):TerrainPlanResult {
 const fail=(code:string,failedStep?:number)=>({state,history,code,failedStep});
 if(!owns(state,history))return fail('history-conflict');
 if(state.bambooExpedition.active)return fail('away');
 if(!Number.isSafeInteger(state.energy)||!ops.length||ops.length>TERRAIN_PLAN_LIMIT)return fail('invalid-plan');
 const points=ops.flatMap(op=>op.kind==='channel'?[...op.cells]:[op.point]);
 if(points.length>TERRAIN_PLAN_LIMIT||points.some(({x,z})=>!Number.isSafeInteger(x)||!Number.isSafeInteger(z))||
  new Set(points.map(({x,z})=>x+','+z)).size!==points.length)return fail('invalid-plan');
 let candidate=state;
 const steps:Step[]=[];
 for(const [i,op] of ops.entries()){
  const r=stage(candidate,op);
  if(r.state===candidate)return fail(r.code,i);
  if(!safe(candidate,r.state))return fail('would-block',i);
  candidate=r.state;steps.push(r.step);
 }
 if(!districtLayoutIssue(state)&&districtLayoutIssue(candidate))return fail('would-block');
 const owner=history.owner??{seed:state.seed,mode:state.mode,createdAt:state.createdAt};
 return {state:candidate,history:{owner,past:[...history.past,{steps}].slice(-20),future:[]},code:'ready'};
}
export function replayTerrainPlan(state:IslandState,history:TerrainPlanHistory,direction:'undo'|'redo'):TerrainPlanResult {
 const fail=(code:string)=>({state,history,code});
 if(!owns(state,history))return fail('history-conflict');
 if(state.bambooExpedition.active)return fail('away');
 const undo=direction==='undo',entry=(undo?history.past:history.future).at(-1);
 if(!entry)return fail('no-history');
 let candidate=state;
 const steps:Step[]=[];
 for(const step of undo?[...entry.steps].reverse():entry.steps){
  const r=restage(candidate,step,direction);
  if(r.state===candidate)return fail(r.code);
  if(!safe(candidate,r.state))return fail('would-block');
  candidate=r.state;
  if(undo)steps.unshift(r.step);else steps.push(r.step);
 }
 if(!districtLayoutIssue(state)&&districtLayoutIssue(candidate))return fail('would-block');
 return {state:candidate,history:undo?{...history,past:history.past.slice(0,-1),future:[...history.future,{steps}]}:
  {...history,past:[...history.past,{steps}],future:history.future.slice(0,-1)},code:undo?'undone':'redone'};
}

import {createIslandOutdoorHistory,editIslandOutdoor,redoIslandOutdoor,undoIslandOutdoor} from './islandOutdoorHistory';
import type {IslandOutdoorFixtureId} from './islandOutdoorTopology';
import {wouldPreserveIslandHighlands,wouldPreserveIslandOutdoorFixtures,type IslandPoint,type IslandState} from './engine';
import {createChannelHistory,recordChannelEdit,recordWaterfallEdit,replayChannelEdit,wouldPreserveIslandChannel,type WaterfallAction} from './islandChannel';
import {createIslandHighlandHistory,editIslandHighlands,redoIslandHighland,undoIslandHighland} from './islandHighlandHistory';
import {createIslandPathHistory,editIslandPathPlan,redoIslandPath,undoIslandPath} from './islandPathHistory';
import {createIslandPondHistory,recordIslandPondEdit,replayIslandPondEdit} from './islandPondEdit';
import {wouldPreserveIslandPonds} from './islandPondTopology';
import {guardIslandLodgeGeometryEdit} from './islandLodgeRuntimeSafety';
import {districtLayoutIssue} from './islandDistrictActions';
import {createHighlandAccessHistory,recordHighlandAccess,replayHighlandAccess} from './islandHighlandRampEdit';
import {spanFromEndpoints} from './islandBridgeTopology';
import {createIslandBridgeHistory,editIslandBridge,redoIslandBridge,undoIslandBridge} from './islandBridgeHistory';
import type {PathStyle} from './islandPathCatalog';

export const TERRAIN_PLAN_LIMIT=8;
export type TerrainPlanOp=
 |{kind:'path';point:IslandPoint;style:PathStyle|null;design?:string}
 |{kind:'pond';point:IslandPoint;mode:'dig'|'fill'}
 |{kind:'highland';point:IslandPoint;mode:'raise'|'lower'}
 |{kind:'channel';cells:readonly IslandPoint[];mode:'dig'|'fill'}
 |{kind:'bridge';mode:'bridge-place'|'bridge-remove';start:IslandPoint;end:IslandPoint}
 |{kind:'waterfall';point:IslandPoint;mode:WaterfallAction}
 |{kind:'access';point:IslandPoint;mode:'slope'|'stairs';uphill:{dx:number;dz:number}}
 |{kind:'access';point:IslandPoint;mode:'unaccess'}
 |{kind:'outdoor';point:IslandPoint;mode:'place';fixture:IslandOutdoorFixtureId}
 |{kind:'outdoor';point:IslandPoint;mode:'rotate'|'remove'};
type Step=
 |{kind:'path';history:ReturnType<typeof createIslandPathHistory>}
 |{kind:'pond';history:ReturnType<typeof createIslandPondHistory>}
 |{kind:'highland';history:ReturnType<typeof createIslandHighlandHistory>}
 |{kind:'channel';history:ReturnType<typeof createChannelHistory>}
 |{kind:'access';history:ReturnType<typeof createHighlandAccessHistory>}
 |{kind:'bridge';history:ReturnType<typeof createIslandBridgeHistory>}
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

export function terrainPlanOpPoints(op:TerrainPlanOp):readonly IslandPoint[]{
 if(op.kind==='channel')return op.cells;
 if(op.kind==='bridge'){
  const span=spanFromEndpoints(op.start,op.end);
  return span?[span.start,...span.water,span.end]:[];
 }
 return [op.point];
}

function stage(s:IslandState,op:TerrainPlanOp){
 switch(op.kind){
  case 'outdoor':{const r=editIslandOutdoor(s,createIslandOutdoorHistory(),op.mode==='place'?{kind:op.mode,point:op.point,fixture:op.fixture}:{kind:op.mode,point:op.point});return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'path':{const r=editIslandPathPlan(s,createIslandPathHistory(),[{position:op.point,style:op.style,design:op.design}]);return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'pond':{const r=recordIslandPondEdit(s,createIslandPondHistory(),op.point,op.mode);return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'highland':{const r=editIslandHighlands(s,createIslandHighlandHistory(),[op.point],op.mode);return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'bridge':{
   const span=spanFromEndpoints(op.start,op.end),h=createIslandBridgeHistory();
   if(!span)return {state:s,code:'invalid-span',step:{kind:'bridge',history:h} as Step};
   const r=editIslandBridge(s,h,op.mode==='bridge-place'?{kind:'place',start:op.start,end:op.end}:{kind:'remove',id:span.id});
   return {...r,step:{kind:op.kind,history:r.history} as Step};
  }
  case 'waterfall':{const r=recordWaterfallEdit(s,createChannelHistory(),op.point,op.mode);return {...r,step:{kind:'channel',history:r.history} as Step};}
  case 'access':{const r=recordHighlandAccess(s,createHighlandAccessHistory(),op.mode==='unaccess'?
   {kind:'remove',point:op.point}:{kind:'place',point:op.point,uphill:op.uphill,style:op.mode==='stairs'?'stairs':undefined});
   return {...r,step:{kind:op.kind,history:r.history} as Step};}
  case 'channel':{const r=recordChannelEdit(s,createChannelHistory(),op.cells,op.mode);return {...r,step:{kind:op.kind,history:r.history} as Step};}
 }
}
function restage(s:IslandState,step:Step,direction:'undo'|'redo'){
 switch(step.kind){
  case 'outdoor':{const r=(direction==='undo'?undoIslandOutdoor:redoIslandOutdoor)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'path':{const r=(direction==='undo'?undoIslandPath:redoIslandPath)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'pond':{const r=replayIslandPondEdit(s,step.history,direction);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'highland':{const r=(direction==='undo'?undoIslandHighland:redoIslandHighland)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'bridge':{const r=(direction==='undo'?undoIslandBridge:redoIslandBridge)(s,step.history);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'access':{const r=replayHighlandAccess(s,step.history,direction);return {...r,step:{kind:step.kind,history:r.history} as Step};}
  case 'channel':{const r=replayChannelEdit(s,step.history,direction);return {...r,step:{kind:step.kind,history:r.history} as Step};}
 }
}
/** The caller may publish these two values only after one save against the original state. */
export function stageTerrainPlan(state:IslandState,history:TerrainPlanHistory,ops:readonly TerrainPlanOp[]):TerrainPlanResult {
 const fail=(code:string,failedStep?:number)=>({state,history,code,failedStep});
 if(!owns(state,history))return fail('history-conflict');
 if(state.bambooExpedition.active)return fail('away');
 if(!Number.isSafeInteger(state.energy)||!ops.length||ops.length>TERRAIN_PLAN_LIMIT)return fail('invalid-plan');
 const pointKey=({x,z}:IslandPoint)=>x+','+z;
 const ground=new Map<string,TerrainPlanOp['kind']>();
 const overlays=new Set<string>();
 for(const op of ops){
  const points=terrainPlanOpPoints(op);
  if(!points.length)return fail(op.kind==='bridge'?'invalid-span':'invalid-plan');
  for(const p of points){
   if(!p||!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.z))return fail('invalid-plan');
   const k=pointKey(p);
   if(op.kind==='waterfall'){if(overlays.size)return fail('invalid-plan');overlays.add(k);}
   else{if(ground.has(k))return fail('invalid-plan');ground.set(k,op.kind);}
  }
 }
 // A waterfall is the one layer allowed to share a tile with a channel.
 // Spatial overlap with every unrelated terrain operation is still rejected.
 if(new Set([...ground.keys(),...overlays]).size>TERRAIN_PLAN_LIMIT||
  [...overlays].some(k=>ground.has(k)&&ground.get(k)!=='channel'))return fail('invalid-plan');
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

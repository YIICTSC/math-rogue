import {findPathInlay,MAX_PATH_INLAY_DESIGNS,replacePathInlay,withPathInlays} from './islandPathInlays';
import {hasConsultationPath} from './islandConsultationData';
import {isIslandChannelTile} from './islandChannel';
import type {IslandPoint,IslandState} from './engine';
import {ENERGY_PER_ACTION} from './islandEnergy';
import {isIslandPondTile} from './islandPondTopology';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {islandPathTargetIssue,placeIslandPath,removeIslandPath,PATH_STYLES,type IslandPath,type PathCode} from './islandPaths';

export const ISLAND_PATH_HISTORY_LIMIT=20;
export const ISLAND_PATH_BATCH_LIMIT=9;
const INVENTORY_LIMIT=999;
type Identity=Pick<IslandState,'seed'|'mode'|'createdAt'>;
interface PathEdit {
  readonly path:Readonly<IslandPath>;
  readonly kind:'placed'|'removed';
}
type PathEntry=Readonly<{edits:readonly PathEdit[];square:boolean}>;
export interface IslandPathHistory {
  readonly owner:Identity|null;
  readonly past:readonly PathEntry[];
  readonly future:readonly PathEntry[];
}
export type PathHistoryCode=PathCode|'undone'|'redone'|'no-history'|'history-conflict'|'material-full'|'energy-full'|'invalid-batch';
export interface PathHistoryResult {state:IslandState;history:IslandPathHistory;code:PathHistoryCode;path?:IslandPath;count?:number}

export const createIslandPathHistory=():IslandPathHistory=>({owner:null,past:[],future:[]});
export const canUndoIslandPath=(history:IslandPathHistory)=>history.past.length>0;
export const canRedoIslandPath=(history:IslandPathHistory)=>history.future.length>0;
const ownerMatches=(state:IslandState,owner:Identity|null)=>
  owner===null||(state.seed===owner.seed&&state.mode===owner.mode&&state.createdAt===owner.createdAt);
function reject(state:IslandState,history:IslandPathHistory,code:PathHistoryCode,path?:IslandPath):PathHistoryResult {
  return {state,history,code,path};
}
const protectedTile=(state:IslandState,p:IslandPoint)=>
  isIslandPondTile(state,p)||isIslandChannelTile(state,p)||isIslandOutdoorOccupied(state,p)||isIslandHighlandTile(state,p);

export function editIslandPath(state:IslandState,history:IslandPathHistory,position:IslandPoint,style:string|null,design?:string):PathHistoryResult {
  return editIslandPathPlan(state,history,[{position,style,design}],false);
}

// Stage the whole selection in memory and commit once in the caller. No failed
// selection returns an intermediate state or partially consumes resources.
export function editIslandPathBatch(state:IslandState,history:IslandPathHistory,positions:readonly IslandPoint[],style:string|null,design?:string):PathHistoryResult {
  return editIslandPathPlan(state,history,positions.map(position=>({position,style,design})));
}
type PathPlan=readonly Readonly<{position:IslandPoint;style:string|null;design?:string}>[];
export function editIslandPathPlan(state:IslandState,history:IslandPathHistory,plan:PathPlan,square=true):PathHistoryResult {
  if(!ownerMatches(state,history.owner))return reject(state,history,'history-conflict');
  if(!plan.length||plan.length>ISLAND_PATH_BATCH_LIMIT||
     new Set(plan.map(({position:p})=>`${p.x},${p.z}`)).size!==plan.length||
     plan.some(({style})=>(style===null)!==(plan[0].style===null)))return reject(state,history,'invalid-batch');
  let candidate=state;
  const edits:PathEdit[]=[];
  for(const {position,style,design} of plan){
    if(style===null&&design!==undefined)return reject(state,history,'invalid-design');
    if(protectedTile(candidate,position))return reject(state,history,'occupied');
    const result=style===null?removeIslandPath(candidate,position,square):placeIslandPath(candidate,position,style,square,design);
    if((result.code!=='placed'&&result.code!=='removed')||!result.path)return reject(state,history,result.code,result.path);
    edits.push({kind:result.code,path:Object.freeze({...result.path})});
    candidate=result.state;
  }
  const owner=history.owner??{seed:state.seed,createdAt:state.createdAt,mode:state.mode};
  return {state:candidate,history:{owner,past:[...history.past,Object.freeze({edits:Object.freeze(edits),square})].slice(-ISLAND_PATH_HISTORY_LIMIT),future:[]},
    code:edits[0].kind,path:edits[0].path,count:edits.length};
}

function replay(state:IslandState,history:IslandPathHistory,undo:boolean):PathHistoryResult {
  if(!ownerMatches(state,history.owner))return reject(state,history,'history-conflict');
  const entry=(undo?history.past:history.future).at(-1);
  if(!entry)return reject(state,history,'no-history');
  // Apply recorded deltas to local copies. Reject the entire group if a current
  // point is blocked, stale, out of reach or cannot be charged/refunded.
  let energy=state.energy,inventory=state.inventory,inlays=state.pathInlays;
  const customPaths={...state.customPaths};
  for(const {path,kind} of entry.edits){
    const issue=islandPathTargetIssue(state,path,entry.square);
    if(issue)return reject(state,history,issue,path);
    if(protectedTile(state,path))return reject(state,history,'occupied',path);
    const putting=undo?kind==='removed':kind==='placed';
    if(putting&&!hasConsultationPath(state.consultation,path.style))return reject(state,history,'locked-style',path);
    const expected=putting?undefined:path.style;
    if(customPaths[path.id]!==expected||findPathInlay(inlays,path.id)!==(putting?undefined:path.design))return reject(state,history,'history-conflict',path);
    if(putting&&path.design&&(inlays?.length??0)>=MAX_PATH_INLAY_DESIGNS&&!inlays?.some(entry=>entry.pixels===path.design))return reject(state,history,'design-limit',path);
    energy+=undo?ENERGY_PER_ACTION:-ENERGY_PER_ACTION;
    if(energy<0)return reject(state,history,'need-energy',path);
    if(!Number.isSafeInteger(energy))return reject(state,history,'energy-full',path);
    const {material}=PATH_STYLES[path.style];
    if(kind==='placed'&&material){
      const amount=inventory[material]+(undo?1:-1);
      if(amount<0)return reject(state,history,'no-material',path);
      if(amount>INVENTORY_LIMIT)return reject(state,history,'material-full',path);
      inventory={...inventory,[material]:amount};
    }
    if(putting)customPaths[path.id]=path.style;
    else delete customPaths[path.id];
    inlays=replacePathInlay(inlays,path.id,putting?path.design:undefined);
  }
  const next:IslandPathHistory=undo
    ?{owner:history.owner,past:history.past.slice(0,-1),future:[...history.future,entry]}
    :{owner:history.owner,past:[...history.past,entry],future:history.future.slice(0,-1)};
  return {state:withPathInlays({...state,energy,inventory,customPaths},inlays),history:next,code:undo?'undone':'redone',path:entry.edits[0].path,count:entry.edits.length};
}
export const undoIslandPath=(state:IslandState,history:IslandPathHistory)=>replay(state,history,true);
export const redoIslandPath=(state:IslandState,history:IslandPathHistory)=>replay(state,history,false);

import {canWalk,getIslandForState,getTile,islandFacilityDoor,type IslandPoint,type IslandState} from './engine';
import {getIslandTraversal} from './islandBridgeTopology';
import {isIslandChannelTile} from './islandChannel';
import {canStepOnIslandSurface,isIslandHighlandRampAccess} from './islandHighlandRamp';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {isIslandPondTile} from './islandPondTopology';
import {inspectIslandLodgeConstruction,lodgeConstructionEditIssue,lodgeConstructionZone} from './islandLodgeConstruction';
import {orchardEntrance} from './orchardActions';
import {DISTRICT_REVISION_MAX,ISLAND_DISTRICT_LOTS,ISLAND_BASE_FACILITY_IDS,ISLAND_FACILITY_IDS,ISLAND_LEGACY_FACILITY_IDS,isDistrictLot,parseDistrictLayout,type DistrictDestination,type IslandFacilityId} from './islandDistrictLayout';

const key=({x,z}:IslandPoint)=>x+','+z;
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const around=({x,z}:IslandPoint)=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const terrainBlocked=(s:IslandState,p:IslandPoint)=>isIslandPondTile(s,p)||isIslandChannelTile(s,p)||isIslandOutdoorOccupied(s,p);
type Route={walk:(p:IslandPoint)=>boolean;reachable:ReadonlySet<string>;pathTo:(p:IslandPoint)=>IslandPoint[]};
export function districtRoutes(s:IslandState,includeLodge=false):Route{
 const world=getIslandTraversal(s);
 const lodge=includeLodge?inspectIslandLodgeConstruction(s):undefined;
 const solid=new Set(world.entities.filter(e=>e.kind!=='flower'&&e.kind!=='dock').map(key));
 const walk=(p:IslandPoint)=>{
  const tile=getTile(world,p.x,p.z);
  return !!tile&&tile.terrain!=='sea'&&tile.terrain!=='river'&&!solid.has(key(p))&&
   !terrainBlocked(s,p)&&!(lodge&&lodgeConstructionZone(lodge,p)==='footprint');
 };
 const reachable=new Set<string>(),previous=new Map<string,IslandPoint>();
 if(walk(world.spawn)){
  const q=[world.spawn];reachable.add(key(world.spawn));
  for(let i=0;i<q.length;i++)for(const p of around(q[i])){
   const k=key(p);
   if(!reachable.has(k)&&canStepOnIslandSurface(s,q[i],p,walk)){reachable.add(k);previous.set(k,q[i]);q.push(p);}
  }
 }
 const pathTo=(p:IslandPoint)=>{
  const points:IslandPoint[]=[];
  if(!reachable.has(key(p)))return points;
  for(let n:IslandPoint|undefined=p;n;n=previous.get(key(n)))points.push(n);
  return points.reverse();
 };
 return {walk,reachable,pathTo};
}
type PlacementIssue='occupied'|'disconnected'|'would-block'|'unavailable';
/** Geometry validation of a committed or potential layout, also used by the v1 decoder.
 * No writes, removal of player edits, or fallback teleport.
 */
export function districtLayoutIssue(s:IslandState,after?:Route):PlacementIssue|null{
 const world=getIslandForState(s);
 if(world.civicCauseway?.at(-1)?.z===undefined)return 'unavailable';
 const ids=ISLAND_FACILITY_IDS.filter(id=>s.facilityConstruction?
   s.facilityConstruction.lots[id]!==undefined||s.facilityConstruction.retained?.includes(id)||world.entities.some(f=>f.id===id):
   ISLAND_BASE_FACILITY_IDS.some(base=>base===id)||s.districtLayout?.sites[id]||world.entities.some(f=>f.id===id));
 const buildings=ids.map(id=>world.entities.find(e=>e.kind==='facility'&&e.id===id));
 const doors=ids.map(id=>islandFacilityDoor(world,id));
 if(buildings.some(p=>!p)||doors.some(p=>!p))return 'unavailable';
 const body=new Set(buildings.map(p=>key(p!))),front=new Set(doors.map(p=>key(p!)));
 if(body.size!==ids.length||front.size!==ids.length||[...front].some(k=>body.has(k)))return 'occupied';
 for(let i=0;i<ids.length;i++){
  const p=buildings[i]!,door=doors[i]!,tile=getTile(world,p.x,p.z),floor=getTile(world,door.x,door.z);
  if(!tile||!floor||!['plaza','path'].includes(tile.terrain)||!['plaza','path'].includes(floor.terrain)||
   world.entities.some(e=>e!==p&&(same(e,p)||same(e,door)))||
   terrainBlocked(s,p)||terrainBlocked(s,door)||isIslandHighlandTile(s,p)||isIslandHighlandTile(s,door)||
   isIslandHighlandRampAccess(s,p)||isIslandHighlandRampAccess(s,door)||s.customPaths[key(p)])return 'occupied';
 }
 const route=after??districtRoutes(s);
 if(!route.walk(s.position)||doors.some(p=>!route.reachable.has(key(p!))))return 'disconnected';
 return null;
}

export type DistrictStep=Readonly<{id:IslandFacilityId;from:DistrictDestination;to:DistrictDestination}>;
export type DistrictMoveChoice=Readonly<{kind:'move'|'undo'|'redo';step:DistrictStep;revision:number;owner:string}>;
export type DistrictHistory=Readonly<{past:readonly DistrictStep[];future:readonly DistrictStep[]}>;
export type DistrictCode='moved'|'undone'|'redone'|'stale'|'save-failed'|PlacementIssue;
export const newDistrictHistory=():DistrictHistory=>({past:[],future:[]});
export const districtDestination=(s:IslandState,id:IslandFacilityId):DistrictDestination=>s.districtLayout?.sites[id]??'original';
const owner=(s:IslandState)=>s.mode+':'+s.createdAt+':'+s.seed;
const revision=(s:IslandState)=>s.districtLayout?.revision??0;
const sameStep=(a:DistrictStep|undefined,b:DistrictStep)=>a?.id===b.id&&a.from===b.from&&a.to===b.to;
const destination=(v:DistrictDestination)=>v==='original'||isDistrictLot(v);
export const districtChoice=(s:IslandState,kind:DistrictMoveChoice['kind'],step:DistrictStep):DistrictMoveChoice=>
 ({kind,step,owner:owner(s),revision:revision(s)});
export function availableDistrictLots(s:IslandState,id:IslandFacilityId){
 const used=new Set(Object.entries(s.districtLayout?.sites??{}).filter(([other])=>other!==id).map(([,lot])=>lot));
 return (['original',...ISLAND_DISTRICT_LOTS] as const).filter(lot=>lot!==districtDestination(s,id)&&(lot==='original'||!used.has(lot)));
}
export const canOpenDistrict=(s:IslandState)=>(!s.facilityConstruction||s.facilityConstruction.legacy===true)&&orchardEntrance(s)&&ISLAND_BASE_FACILITY_IDS.every(id=>!!islandFacilityDoor(getIslandForState(s),id));
export function prepareDistrictMove(s:IslandState,h:DistrictHistory,c:DistrictMoveChoice):
 {code:'moved'|'undone'|'redone';next:IslandState;history:DistrictHistory;oldDoor:IslandPoint;newDoor:IslandPoint;route:readonly IslandPoint[]}|
 {code:PlacementIssue|'stale'}{
 if(!canOpenDistrict(s)||revision(s)>=DISTRICT_REVISION_MAX)return {code:'unavailable'};
 const {step:a,kind}=c;
 if(c.owner!==owner(s)||c.revision!==revision(s)||!ISLAND_LEGACY_FACILITY_IDS.some(id=>id===a.id)||
  s.facilityConstruction?.lots[a.id]!==undefined||!destination(a.from)||!destination(a.to)||!['move','undo','redo'].includes(kind)||a.from===a.to)return {code:'stale'};
 if(kind==='undo'&&!sameStep(h.past.at(-1),a)||kind==='redo'&&!sameStep(h.future.at(-1),a))return {code:'stale'};
 const from=kind==='undo'?a.to:a.from,to=kind==='undo'?a.from:a.to;
 if(districtDestination(s,a.id)!==from)return {code:'stale'};
 const sites={...s.districtLayout?.sites};
 if(to==='original')delete sites[a.id];else sites[a.id]=to;
 const districtLayout=parseDistrictLayout({version:1,revision:revision(s)+1,sites});
 if(!districtLayout)return {code:'occupied'};
 const next={...s,districtLayout};
 const current=getIslandForState(s),proposed=getIslandForState(next);
 const oldDoor=islandFacilityDoor(current,a.id),newDoor=islandFacilityDoor(proposed,a.id);
 if(!oldDoor||!newDoor)return {code:'unavailable'};
 // A relocation is never allowed to move, hide, or disconnect another building.
 if(current.entities.some(e=>e.kind==='facility'&&e.id!==a.id&&!proposed.entities.some(f=>f.id===e.id&&same(e,f))))return {code:'occupied'};
 const newBody={x:newDoor.x,z:newDoor.z-1};
 if(same(s.position,newBody)||!canWalk(current,newBody)||lodgeConstructionEditIssue(s,next))return {code:'occupied'};
 const after=districtRoutes(next,true),issue=districtLayoutIssue(next,after);
 if(issue)return {code:issue};
 const before=districtRoutes(s,true);
 if(!before.reachable.has(key(s.position))||!after.reachable.has(key(s.position))||
   [...before.reachable].some(p=>p!==key(newBody)&&!after.reachable.has(p)))return {code:'would-block'};
 const history=kind==='undo'?{past:h.past.slice(0,-1),future:[...h.future,a]}:
  {past:[...h.past,a].slice(-12),future:kind==='redo'?h.future.slice(0,-1):[]};
 return {code:kind==='move'?'moved':kind==='undo'?'undone':'redone',next,history,oldDoor,newDoor,route:after.pathTo(newDoor)};
}

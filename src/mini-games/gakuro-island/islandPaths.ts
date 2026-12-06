import {hasConsultationPath} from './islandConsultationData';
import {isIslandChannelTile} from './islandChannel';
import {getIslandTraversal} from './islandBridgeTopology';
import {canWalk,getIslandForState,islandPathTileIssue,type IslandPoint,type IslandState} from './engine';
import {ENERGY_PER_ACTION,spendIslandEnergy} from './islandEnergy';
import {PATH_STYLES,isPathStyle,type PathStyle} from './islandPathCatalog';
export {PATH_STYLES,PATH_STYLE_IDS,type PathStyle} from './islandPathCatalog';

export interface IslandPath extends IslandPoint {id:string;style:PathStyle}
export type PathCode='placeable'|'removable'|'placed'|'removed'|'unknown-style'|'locked-style'|'too-far'|'invalid-tile'|'occupied'|
  'already-paved'|'no-path'|'no-material'|'need-energy';
export interface PathPreview {code:PathCode;path?:IslandPath}
export interface PathResult extends PathPreview {state:IslandState}
const idOf=(p:IslandPoint)=>p.x+','+p.z;

export function islandPaths(state:IslandState):IslandPath[] {
  const world=getIslandForState(state);
  return world.tiles.flatMap(({x,z})=>{
    const id=idOf({x,z}),style=state.customPaths[id];
    return style?[{x,z,id,style}]:[];
  });
}
// Preview is pure and re-evaluated on confirmation; moving or spending between
// preview and confirmation cannot bypass any requirement.
export function islandPathTargetIssue(state:IslandState,position:IslandPoint,square=false):'too-far'|'invalid-tile'|'occupied'|null {
  const world=getIslandForState(state);
  const dx=Math.abs(position.x-state.position.x),dz=Math.abs(position.z-state.position.z);
 if(!Number.isInteger(position.x)||!Number.isInteger(position.z)||
    !canWalk(getIslandTraversal(state),state.position)||(square?Math.max(dx,dz):dx+dz)>1)
    return 'too-far';
  if(isIslandChannelTile(state,position))return 'occupied';
  if(state.customBridges.some(({start,end})=>idOf(start)===idOf(position)||idOf(end)===idOf(position)))return 'occupied';
  return islandPathTileIssue(world,position);
}
export function previewIslandPath(state:IslandState,position:IslandPoint,style:string|null,square=false):PathPreview {
  if(style!==null&&!isPathStyle(style))return {code:'unknown-style'};
  if(style!==null&&!hasConsultationPath(state.consultation,style))return {code:'locked-style'};
  const issue=islandPathTargetIssue(state,position,square),id=idOf(position);
  if(issue)return {code:issue};
  const existing=state.customPaths[id];
  if(style===null){
    if(!existing)return {code:'no-path'};
    const path={...position,id,style:existing};
    return {code:state.energy<ENERGY_PER_ACTION?'need-energy':'removable',path};
  }
  const nextStyle=style as PathStyle,path={...position,id,style:nextStyle};
  if(existing)return {code:'already-paved',path:{...path,style:existing}};
  const {material}=PATH_STYLES[nextStyle];
  if(material&&state.inventory[material]<1)return {code:'no-material',path};
  if(state.energy<ENERGY_PER_ACTION)return {code:'need-energy',path};
  return {code:'placeable',path};
}
export function placeIslandPath(state:IslandState,position:IslandPoint,style:string,square=false):PathResult {
  const preview=previewIslandPath(state,position,style,square);
  if(preview.code!=='placeable'||!preview.path)return {state,...preview};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy'};
  const path=preview.path,{material}=PATH_STYLES[path.style];
  return {state:{...paid,inventory:material?{...state.inventory,[material]:state.inventory[material]-1}:state.inventory,
    customPaths:{...state.customPaths,[path.id]:path.style}},code:'placed',path};
}
export function removeIslandPath(state:IslandState,position:IslandPoint,square=false):PathResult {
  const preview=previewIslandPath(state,position,null,square);
  if(preview.code!=='removable'||!preview.path)return {state,...preview};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy'};
  const path=preview.path,customPaths={...state.customPaths};
  delete customPaths[path.id];
  return {state:{...paid,customPaths},code:'removed',path};
}

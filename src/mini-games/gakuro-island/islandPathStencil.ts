import {findPathInlay,validPathInlay} from './islandPathInlays';
import type {IslandPoint,IslandState} from './engine';
import {isPathStyle,type PathStyle} from './islandPathCatalog';
import {editIslandPathPlan,type IslandPathHistory} from './islandPathHistory';

type Offset=-1|0|1;
export type IslandPathStencil=readonly Readonly<{dx:Offset;dz:Offset;style:PathStyle;design?:string}>[];
const isOffset=(n:unknown):n is Offset=>n===-1||n===0||n===1;
export const pathPointKey=({x,z}:IslandPoint)=>x+','+z;

export function islandPathRange(anchor:IslandPoint,first:IslandPoint,last:IslandPoint):IslandPoint[]{
  if(![first,last].every(p=>isOffset(p.x-anchor.x)&&isOffset(p.z-anchor.z)))return [];
  const cells:IslandPoint[]=[];
  for(let z=Math.min(first.z,last.z);z<=Math.max(first.z,last.z);z++)
    for(let x=Math.min(first.x,last.x);x<=Math.max(first.x,last.x);x++)cells.push({x,z});
  return cells;
}

/** Copy only the tiles actually paved. Empty cells never erase a destination. */
export function copyIslandPathRange(state:IslandState,first:IslandPoint,last:IslandPoint):IslandPathStencil{
  return Object.freeze(islandPathRange(state.position,first,last).flatMap(p=>{
    const style=state.customPaths[pathPointKey(p)],dx=p.x-state.position.x,dz=p.z-state.position.z;
    const design=findPathInlay(state.pathInlays,pathPointKey(p));
    return isPathStyle(style)&&isOffset(dx)&&isOffset(dz)?[Object.freeze({dx,dz,style,...(design?{design}:{})})]:[];
  }));
}

export function pasteIslandPathStencil(state:IslandState,history:IslandPathHistory,stencil:IslandPathStencil){
  if(stencil.length>9||stencil.some(t=>!isOffset(t.dx)||!isOffset(t.dz)||!isPathStyle(t.style)||(t.design!==undefined&&!validPathInlay(t.design))))
    return editIslandPathPlan(state,history,[]);
  return editIslandPathPlan(state,history,stencil.map(({dx,dz,style,design})=>({position:{x:state.position.x+dx,z:state.position.z+dz},style,design})));
}

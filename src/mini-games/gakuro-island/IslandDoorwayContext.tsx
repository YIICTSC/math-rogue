import {createContext,useContext,useRef} from 'react';
import {crossesIslandDoor} from './islandDoorway';
import type {IslandPoint} from './engine';
export const IslandDoorwayContext=createContext<(()=>void)|null>(null);

/** A room's south threshold is shared between its 3D view and its 2D fallback. */
export function useIslandIndoorDoor(point:IslandPoint,returnToParent?:()=>void){
 const outer=useContext(IslandDoorwayContext);
 const latest=useRef({point,exit:returnToParent??outer});latest.current={point,exit:returnToParent??outer};
 const leave=useRef((from:IslandPoint,dx:number,dz:number)=>{
  const target=latest.current;
  if(!target.exit||!crossesIslandDoor(from,{x:from.x+dx,z:from.z+dz},target.point,1))return false;
  target.exit();return true;
 });
 return leave.current;
}

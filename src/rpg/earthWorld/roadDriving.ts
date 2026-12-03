import type {World} from '../engine';
import {bodyClear,floorAt,voxelWorldReady,voxelWater} from '../voxel';
import {placedWater} from '../placedFluids';
import {machineCarts} from '../machinery';
import {earthColumn} from './atlasRuntime';
import {earthCrossingTraffic} from './atlasScenery';
import {earthRoadCell,earthRoadNeighbor,type RoadCell} from './roadConnectivity';

export type RoadDrivePoint={x:number;y:number;z:number};
export type RoadDriveResult={ok:true;point:RoadDrivePoint}|{ok:false;reason:'invalid'|'road'|'obstacle'|'crossing'};

/** Prototype one-cell road motion. A 1 m game footprint is intentionally conservative
 * in speed, but not a full-size vehicle collision model. No save/action changes here. */
export function earthRoadDriveStep(w:World,from:RoadDrivePoint,dx:number,dz:number):RoadDriveResult{
 if(!w.earthProject||w.dimensionId||![from.x,from.y,from.z,dx,dz].every(Number.isFinite)||
   !Number.isSafeInteger(dx)||!Number.isSafeInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1||
   !Number.isSafeInteger(from.x-.5)||!Number.isSafeInteger(from.z-.5))return {ok:false,reason:'invalid'};
 const lookup=(x:number,z:number)=>voxelWorldReady(w,x,z)?earthColumn(w,x,z):undefined;
 const start=earthRoadCell(Math.floor(from.x),Math.floor(from.z),lookup);
 if(!start||Math.abs(start.y-from.y)>.001)return {ok:false,reason:'road'};
 const next=earthRoadNeighbor(start,dx,dz,lookup);
 if(!next)return {ok:false,reason:'road'};
 const carts=machineCarts(w);
 if(carts.some(cart=>cart.x===next.x&&cart.z===next.z&&Math.abs(cart.y-next.y)<1)||
   !start.crossingAxis&&next.crossingAxis&&earthCrossingTraffic(next.x+.5,next.y,next.z+.5,lookup,carts))
   return {ok:false,reason:'crossing'};
 if(!roadCellClear(w,start)||!roadCellClear(w,next))return {ok:false,reason:'obstacle'};
 // For a grade transition, check both columns at the higher body level as well.
 const high=Math.max(start.y,next.y);
 if(!bodyClear(w,start.x,start.z,high,high+2)||!bodyClear(w,next.x,next.z,high,high+2))
   return {ok:false,reason:'obstacle'};
 return {ok:true,point:{x:next.x+.5,y:next.y,z:next.z+.5}};
}

/** Use authoritative floor and fluid queries for both parking and motion. */
function roadCellClear(w:World,cell:RoadCell){
 const water=voxelWater(w,cell.x,cell.z,cell.y);
 const placed=placedWater(w,cell.x,cell.z,cell.y);
 return (!water||water.surface<=cell.y)&&(!placed||placed.surface<=cell.y)&&
   floorAt(w,cell.x,cell.z,cell.y,cell.y)===cell.y&&bodyClear(w,cell.x,cell.z,cell.y,cell.y+2);
}

/** A parking/boarding point cannot occupy an inferred railway crossing. */
export function earthRoadParkingPoint(w:World,point:RoadDrivePoint):RoadDrivePoint|undefined{
 if(!w.earthProject||w.dimensionId||![point.x,point.y,point.z].every(Number.isFinite)||
    !voxelWorldReady(w,point.x,point.z))return undefined;
 const lookup=(x:number,z:number)=>voxelWorldReady(w,x,z)?earthColumn(w,x,z):undefined;
 const cell=earthRoadCell(Math.floor(point.x),Math.floor(point.z),lookup);
 if(!cell||cell.crossingAxis||Math.abs(cell.y-point.y)>.25||!roadCellClear(w,cell))return undefined;
 if(machineCarts(w).some(c=>c.x===cell.x&&c.z===cell.z&&Math.abs(c.y-cell.y)<1))return undefined;
 return {x:cell.x+.5,y:cell.y,z:cell.z+.5};
}

/** Sweep-sized 3D travel. Cardinal road checks remain authoritative, including
 * grade, traffic and loaded terrain. A simultaneous corner crossing must be
 * clear along both cardinal routes; it may not cut across a blocked corner. */
export function earthRoadDriveSlice(w:World,from:RoadDrivePoint,dx:number,dz:number):RoadDriveResult{
 if(!w.earthProject||w.dimensionId||![from.x,from.y,from.z,dx,dz].every(Number.isFinite)||
  Math.hypot(dx,dz)>.15)return {ok:false,reason:'invalid'};
 const x=Math.floor(from.x),z=Math.floor(from.z),nextX=from.x+dx,nextZ=from.z+dz;
 const ix=Math.floor(nextX)-x,iz=Math.floor(nextZ)-z;
 const centered={x:x+.5,y:from.y,z:z+.5};
 const fail=(reason:'road'|'obstacle'):RoadDriveResult=>({ok:false,reason});
 if(!ix&&!iz){
  const lookup=(cx:number,cz:number)=>voxelWorldReady(w,cx,cz)?earthColumn(w,cx,cz):undefined;
  const c=earthRoadCell(x,z,lookup);
  if(!c||Math.abs(c.y-from.y)>.001)return fail('road');
  if(!roadCellClear(w,c))return fail('obstacle');
  return {ok:true,point:{x:nextX,y:from.y,z:nextZ}};
 }
 const first=earthRoadDriveStep(w,centered,ix,ix?0:iz);
 if(!first.ok)return first;
 if(!ix||!iz)return {ok:true,point:{x:nextX,y:first.point.y,z:nextZ}};
 const cross=earthRoadDriveStep(w,centered,0,iz);
 if(!cross.ok)return cross;
 const a=earthRoadDriveStep(w,first.point,0,iz);
 if(!a.ok)return a;
 const b=earthRoadDriveStep(w,cross.point,ix,0);
 if(!b.ok)return b;
 if(a.point.y!==b.point.y)return fail('road');
 return {ok:true,point:{x:nextX,y:a.point.y,z:nextZ}};
}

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

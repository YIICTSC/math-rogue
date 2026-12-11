import type {World} from '../engine';
import {earthLoaded} from './atlasRuntime';
import {bodyClear,floorAt,voxelWorldReady,voxelWater} from '../voxel';
import {EARTH_BUGGY_DIMENSIONS,EARTH_COUPE_DIMENSIONS} from './roadVehicleDimensions';

export type RoadCarPart={x:number;y:number;z:number;width:number;height:number;depth:number;color:string};
const part=(x:number,y:number,z:number,width:number,height:number,depth:number,color:string):RoadCarPart=>({x,y,z,width,height,depth,color});

/** The 2D map uses a one-cell icon, separate from the true-scale 3D mesh.
 * The front points north (-Z). */
export function earthRoadCarParts():RoadCarPart[]{
 const red='#ebeeef',dark='#27343c',glass='#85bdce',trim='#c8d0d1';
 const parts=[
  part(0,.18,0,.72,.16,.90,dark),
  part(0,.33,0,.78,.24,.94,red),
  part(0,.52,.04,.64,.23,.55,glass),
  part(0,.66,.04,.68,.06,.58,red),
  part(0,.46,-.34,.70,.08,.22,red),
  part(0,.26,-.475,.74,.08,.04,trim),
  part(0,.26,.475,.74,.08,.04,trim),
  part(0,.53,-.24,.06,.24,.04,red),
  part(0,.53,.32,.06,.24,.04,red),
 ];
 for(const x of [-.38,.38]){
  for(const z of [-.29,.29]){
   parts.push(part(x,.13,z,.20,.26,.23,dark));
   parts.push(part(Math.sign(x)*.485,.13,z,.025,.11,.11,trim));
  }
  parts.push(part(x*.72,.37,-.478,.16,.085,.035,'#fff1b4'));
  parts.push(part(x*.72,.37,.478,.16,.085,.035,'#8d2229'));
  parts.push(part(x*.88,.53,.04,.04,.24,.055,red));
 }
 return parts;
}

/** Same placement for both renderers. No phantom cars on unloaded/other maps. */
export function visibleRoadCar(w:World){
 const car=w.roadVehicle;
 return car&&w.earthProject?.id===car.projectId&&!w.dimensionId&&
 [car.x,car.y,car.z].every(Number.isFinite)&&[0,1,2,3].includes(car.heading)&&
 earthLoaded(w,car.x,car.z)?car:undefined;
}
export function roadCarHidesRider(w:World,id:string){
 const car=visibleRoadCar(w);return !!car&&car.riderId===id;
}
export function roadCarAngle(heading:number){return heading*Math.PI/2;}

/** A parked owner stands outside the larger visible body when the old
 * one-cell boarding anchor overlaps it. Never move, save or retarget input. */
export function roadCarParkedStand(w:World,id:string,point:{x:number;y:number;z:number}){
 const car=visibleRoadCar(w);
 if(!car||car.ownerId!==id||car.riderId||Math.abs(car.y-point.y)>.24||
   Math.floor(car.x)!==Math.floor(point.x)||Math.floor(car.z)!==Math.floor(point.z))return undefined;
 const yaw=roadCarAngle(car.yaw??car.heading),forward={x:Math.sin(yaw),z:-Math.cos(yaw)},right={x:Math.cos(yaw),z:Math.sin(yaw)};
 const dimensions=car.kind==='buggy'?EARTH_BUGGY_DIMENSIONS:EARTH_COUPE_DIMENSIONS;
 const side=dimensions.width/2+.41,end=dimensions.length/2+.41;
 for(const [axis,delta] of [[right,-side],[right,side],[forward,-end],[forward,end]] as const){
  const x=car.x+axis.x*delta,z=car.z+axis.z*delta,ix=Math.floor(x),iz=Math.floor(z);
  if(!voxelWorldReady(w,x,z)||floorAt(w,ix,iz,car.y,car.y)!==car.y||
    !bodyClear(w,ix,iz,car.y,car.y+1.8)||(voxelWater(w,ix,iz,car.y)?.surface??-Infinity)>car.y)continue;
  return {x,y:car.y,z};
 }
 return undefined;
}

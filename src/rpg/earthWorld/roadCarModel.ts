import type {World} from '../engine';
import {earthLoaded} from './atlasRuntime';

export type RoadCarPart={x:number;y:number;z:number;width:number;height:number;depth:number;color:string};
const part=(x:number,y:number,z:number,width:number,height:number,depth:number,color:string):RoadCarPart=>({x,y,z,width,height,depth,color});

/** Original compact voxel car, front = north (-Z). Fits the current one-cell
 * driving footprint; intentionally not a full-sized real-world automobile. */
export function earthRoadCarParts():RoadCarPart[]{
 const red='#d05243',dark='#27343c',glass='#85bdce',trim='#c8d0d1';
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

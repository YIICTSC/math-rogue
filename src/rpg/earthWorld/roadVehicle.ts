import type {Adventurer,World} from '../engine';
import {ridingCart} from '../machinery';
import {traveling} from '../transport';
import {playerHeight,voxelWorldContains,worldMinY,worldMaxY} from '../voxel';
import {earthRoadDriveStep,earthRoadParkingPoint,type RoadDrivePoint} from './roadDriving';

/** Single-player creative prototype. Kept outside the production World/save schema
 * until the local-room controller, UI and migration are wired together. */
export type RoadVehicleState=RoadDrivePoint&{
 projectId:string;ownerId:string;riderId?:string;heading:0|1|2|3;lastStep:number;
};
export const ROAD_VEHICLE_STEP_MS=125;
const eligible=(w:World,p:Adventurer)=>!!w.earthProject&&w.creative===true&&!w.dimensionId&&
 w.started&&!w.ended&&w.gameMode==='COOP'&&w.hostId===p.id&&Object.keys(w.players).length===1&&
 w.players[p.id]===p&&!p.spectator&&!p.nativeScene&&!p.life?.indoors&&!p.life?.work&&
 !p.creativeFlight&&!p.realm&&!p.position3D?.swimming&&!traveling(w,p)&&!ridingCart(w,p.id);
const playerPoint=(w:World,p:Adventurer):RoadDrivePoint=>({x:p.position3D?.x??p.x+.5,y:playerHeight(w,p),z:p.position3D?.z??p.y+.5});
const at=(w:World,p:Adventurer,car:RoadVehicleState)=>{
 const point=playerPoint(w,p);
 return Math.floor(point.x)===Math.floor(car.x)&&Math.floor(point.z)===Math.floor(car.z)&&Math.abs(point.y-car.y)<=.25;
};
const owned=(w:World,p:Adventurer,car:RoadVehicleState)=>eligible(w,p)&&car.ownerId===p.id&&car.projectId===w.earthProject?.id;
function position(p:Adventurer,point:RoadDrivePoint,surface2D:boolean){
 p.x=Math.floor(point.x);p.y=Math.floor(point.z);
 p.position3D={x:point.x,y:point.y,z:point.z,surface2D,layered2D:surface2D};
}

/** Caller owns one state per local project; spawning does not alter the inventory. */
export function createRoadVehicle(w:World,p:Adventurer,now:number):RoadVehicleState|undefined{
 if(!eligible(w,p)||!Number.isFinite(now)||now<0)return undefined;
 const point=earthRoadParkingPoint(w,playerPoint(w,p));
 if(!point)return undefined;
 return {...point,projectId:w.earthProject!.id,ownerId:p.id,heading:0,lastStep:now};
}
export function boardRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,now:number):boolean{
 if(!owned(w,p,car)||car.riderId||!Number.isFinite(now)||now<car.lastStep||!at(w,p,car)||!earthRoadParkingPoint(w,car))return false;
 car.riderId=p.id;car.lastStep=now;
 position(p,car,p.position3D?.surface2D??true);w.revision++;return true;
}
export function steerRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,dx:number,dz:number,surface2D:boolean,now:number):boolean{
 if(!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now)||now-car.lastStep<ROAD_VEHICLE_STEP_MS)return false;
 const result=earthRoadDriveStep(w,car,dx,dz);
 if(!result.ok)return false;
 Object.assign(car,result.point,{heading:dx===1?1:dx===-1?3:dz===1?2:0,lastStep:now});
 position(p,result.point,surface2D);p.lastMove=now;p.moveCount++;w.revision++;return true;
}
/** Prototype exits onto the same clear road cell; never onto rails or unsafe terrain. */
export function exitRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,now:number):boolean{
 if(!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now)||now<car.lastStep)return false;
 const point=earthRoadParkingPoint(w,car);
 if(!point)return false;
 delete car.riderId;car.lastStep=now;position(p,point,p.position3D?.surface2D??true);w.revision++;return true;
}

/** Validate an optional saved prototype state without loading terrain or moving a player.
 * A rider is retained only when the existing saved player is on the same cell. */
export function restoreRoadVehicle(w:World,p:Adventurer,raw:unknown,now:number):RoadVehicleState|undefined{
 if(!raw||typeof raw!=='object'||!eligible(w,p)||!Number.isFinite(now)||now<0)return undefined;
 const c=raw as Partial<RoadVehicleState>;
 if(c.projectId!==w.earthProject?.id||c.ownerId!==p.id||typeof c.x!=='number'||typeof c.y!=='number'||typeof c.z!=='number'||
 !Number.isSafeInteger(c.x-.5)||!Number.isSafeInteger(c.z-.5)||!Number.isSafeInteger(c.y)||
 !voxelWorldContains(w,c.x,c.z)||c.y<worldMinY(w)||c.y>worldMaxY(w)||c.heading===undefined||![0,1,2,3].includes(c.heading))return undefined;
 const restored:RoadVehicleState={projectId:c.projectId!,ownerId:p.id,x:c.x,y:c.y,z:c.z,heading:c.heading,lastStep:now};
 if(c.riderId===p.id&&at(w,p,restored))restored.riderId=p.id;
 return restored;
}

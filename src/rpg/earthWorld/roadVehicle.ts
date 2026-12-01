import type {Action,Adventurer,World} from '../engine';
import {ridingCart} from '../machinery';
import {traveling} from '../transport';
import {playerHeight,voxelWorldContains,worldMinY,worldMaxY} from '../voxel';
import {earthRoadDriveStep,earthRoadParkingPoint,type RoadDrivePoint} from './roadDriving';

/** One local solo creative Earth vehicle; never accepted as an online action. */
export type RoadVehicleState=RoadDrivePoint&{
 projectId:string;ownerId:string;riderId?:string;heading:0|1|2|3;lastStep:number;
};
export const ROAD_VEHICLE_STEP_MS=125;
const eligible=(w:World,p:Adventurer)=>!!w.earthProject&&w.creative===true&&!w.dimensionId&&
 w.started&&!w.ended&&!w.codeLabClassroom&&w.gameMode==='COOP'&&w.hostId===p.id&&Object.keys(w.players).length===1&&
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

export type RoadVehicleCommand='place'|'board'|'exit'|'stow'|'abort';
export function localRoadVehicleCommand(w:World,p:Adventurer,command:RoadVehicleCommand,now:number):boolean{
 if(!eligible(w,p))return false;
 const c=w.roadVehicle;
 if(command==='place'){
   if(c)return false;
   const created=createRoadVehicle(w,p,now);
   if(!created)return false;
   w.roadVehicle=created;w.revision++;return true;
 }
 if(!c||!owned(w,p,c))return false;
 if(command==='board')return boardRoadVehicle(w,p,c,now);
 if(command==='exit')return exitRoadVehicle(w,p,c,now);
 // Emergency release leaves the player's position untouched; no terrain edit or teleport.
 if(command==='stow'&&!c.riderId||command==='abort'&&c.riderId===p.id){
   delete w.roadVehicle;w.revision++;return true;
 }
 return false;
}
export function canPlaceLocalRoadVehicle(w:World,p:Adventurer){return !w.roadVehicle&&!!createRoadVehicle(w,p,0);}
export function canBoardLocalRoadVehicle(w:World,p:Adventurer){
 const c=w.roadVehicle;return !!c&&owned(w,p,c)&&!c.riderId&&at(w,p,c)&&!!earthRoadParkingPoint(w,c);
}
/** Consume movement and incompatible actions while aboard. */
export function routeLocalRoadVehicleAction(w:World,p:Adventurer,a:Action,now:number):boolean{
 const c=w.roadVehicle;if(!c||c.riderId!==p.id)return false;
 if(a.type==='move'||a.type==='voxel-move'){
   const continuous=a.type==='voxel-move',dx=a.dx,dz=a.dy;
   if(!Number.isFinite(dx)||!Number.isFinite(dz))return true;
   if(continuous){
     const len=Math.hypot(dx,dz);
     if(len<=.45&&len>=.04&&Math.abs(Math.abs(dx)-Math.abs(dz))>1e-5){
       const x=Math.abs(dx)>Math.abs(dz)?Math.sign(dx):0;
       steerRoadVehicle(w,p,c,x,x?0:Math.sign(dz),false,now);
     }
   }else steerRoadVehicle(w,p,c,dx,dz,true,now);
   return true;
 }
 if(a.type==='voxel-snap'){
   if(p.position3D){p.position3D.surface2D=true;p.position3D.layered2D=true;w.revision++;}
   return true;
 }
 return !['native-profile','native-learning','hero-set','social-memory'].includes(a.type);
}
export function reconcileLocalRoadVehicle(w:World,p:Adventurer|undefined){
 const c=w.roadVehicle;
 if(!c||!c.riderId)return;
 if(!p||!owned(w,p,c)||c.riderId!==p.id||!at(w,p,c)){delete c.riderId;w.revision++;}
}

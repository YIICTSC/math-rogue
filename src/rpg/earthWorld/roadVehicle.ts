import type {Action,Adventurer,World} from '../engine';
import {ridingCart} from '../machinery';
import {traveling} from '../transport';
import {playerHeight,voxelWorldContains,worldMinY,worldMaxY} from '../voxel';
import {BUGGY_MAX_FORWARD_SPEED,MOTORWAY_MAX_FORWARD_SPEED,ROAD_MAX_FORWARD_SPEED,ROAD_METRES_PER_SECOND_TO_KMH,roadVehiclePhysics,roadVehicleSubsteps,roadYawDifference,wrapRoadYaw} from './roadVehiclePhysics';
import {earthRoadDriveSlice,earthRoadDriveStep,earthRoadIsMappedDeck,earthRoadIsMotorway,earthRoadParkingPoint,type RoadDrivePoint,type RoadVehicleKind} from './roadDriving';

/** One local solo creative Earth vehicle; never accepted as an online action. */
export type RoadVehicleState=RoadDrivePoint&{
 kind?:RoadVehicleKind; projectId:string;ownerId:string;riderId?:string;heading:0|1|2|3;lastStep:number;/** Optional continuous 3D visual yaw (quarter turns). */ yaw?:number;
};
export const ROAD_VEHICLE_STEP_MS=125;
export const ROAD_VEHICLE_INPUT_MS=40;
type Heading=RoadVehicleState['heading'];
type RoadMotion={speed:number;at:number};
type RoadTransition={from:RoadDrivePoint;yaw:number;at:number;duration:number};
const motion=new WeakMap<RoadVehicleState,RoadMotion>();
const dockBrakes=new WeakSet<RoadVehicleState>();
const transitions=new WeakMap<RoadVehicleState,RoadTransition>();
type SpeedDisplay={
 value:number;timer?:ReturnType<typeof setTimeout>;listeners:Set<()=>void>;
 read:()=>number;subscribe:(listener:()=>void)=>()=>void;
};
const speedDisplays=new WeakMap<RoadVehicleState,SpeedDisplay>();
function speedDisplayStore(car:RoadVehicleState){
 let store=speedDisplays.get(car);
 if(!store){
   const value:SpeedDisplay={value:0,listeners:new Set(),read:()=>value.value,subscribe:listener=>{
     value.listeners.add(listener);return ()=>{value.listeners.delete(listener);};
   }};
   store=value;speedDisplays.set(car,value);
 }
 return store;
}
export function roadVehicleSpeedDisplay(car:RoadVehicleState):Pick<SpeedDisplay,'read'|'subscribe'>{return speedDisplayStore(car);}
function showRoadSpeed(car:RoadVehicleState,speed:number,discrete=false){
 const display=speedDisplayStore(car);
 if(display.timer!==undefined){clearTimeout(display.timer);display.timer=undefined;}
 const value=speed===0?0:Math.sign(speed)*Math.max(1,Math.round(Math.abs(speed)*ROAD_METRES_PER_SECOND_TO_KMH));
 if(display.value!==value){display.value=value;for(const update of display.listeners)update();}
 // Cardinal 2D moves are discrete; do not leave their last step's pace on-screen.
 if(discrete&&value!==0)display.timer=setTimeout(()=>showRoadSpeed(car,0),180);
}
const DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
const cardinal=(n:number)=>wrapRoadYaw(Math.round(n)) as Heading;
const yawOf=(car:RoadVehicleState)=>car.yaw??car.heading;
export const roadVehicleKind=(car:RoadVehicleState):RoadVehicleKind=>car.kind??'road';
export const roadVehicleForwardLimit=(w:World,point:RoadDrivePoint,kind:RoadVehicleKind)=>kind==='buggy'&&!earthRoadIsMappedDeck(w,point)?BUGGY_MAX_FORWARD_SPEED:
 earthRoadIsMotorway(w,point)?MOTORWAY_MAX_FORWARD_SPEED:ROAD_MAX_FORWARD_SPEED;
export function stopRoadVehicleDrive(car:RoadVehicleState|undefined) {
 if(car){dockBrakes.delete(car);motion.delete(car);showRoadSpeed(car,0);}
}
export function copyRoadVehiclePresentation(from:RoadVehicleState|undefined,to:RoadVehicleState|undefined) {
 if(!from||!to)return;
 // The local HUD uses the live read-only signal; no speed enters save/room snapshots.
 speedDisplays.set(to,speedDisplayStore(from));
 const previous=transitions.get(from);
 if(previous)transitions.set(to,previous);
}
export function roadVehiclePose(car:RoadVehicleState,now=Date.now(),reducedMotion=false) {
 const yaw=yawOf(car),previous=transitions.get(car);
 if(!previous||reducedMotion)return {x:car.x,y:car.y,z:car.z,heading:yaw};
 const t=Math.max(0,Math.min(1,(now-previous.at)/previous.duration));
 const blend=(key:keyof RoadDrivePoint)=>previous.from[key]+(car[key]-previous.from[key])*t;
 return {x:blend('x'),y:blend('y'),z:blend('z'),heading:wrapRoadYaw(previous.yaw+roadYawDifference(previous.yaw,yaw)*t)};
}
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
export function createRoadVehicle(w:World,p:Adventurer,now:number,kind:RoadVehicleKind='road'):RoadVehicleState|undefined{
 if(!eligible(w,p)||!Number.isFinite(now)||now<0)return undefined;
 const point=earthRoadParkingPoint(w,playerPoint(w,p),kind);
 if(!point)return undefined;
 // Start along the road, not across its width. Prefer the longest clear
 // straight segment in the loaded area; ties have a stable direction.
 const order:Heading[]=[0,1,3,2];
 let longest=0,heading:Heading=0;
 for(const h of order){
   const [dx,dz]=DIRECTIONS[h];
   let cursor=point,steps=0;
   while(steps<8){const next=earthRoadDriveStep(w,cursor,dx,dz,kind);if(!next.ok)break;cursor=next.point;steps++;}
   if(steps>longest){longest=steps;heading=h;}
 }
 return {...point,...(kind==='buggy'?{kind}:{}),projectId:w.earthProject!.id,ownerId:p.id,heading,lastStep:now};
}
export function boardRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,now:number):boolean{
 if(!owned(w,p,car)||car.riderId||!Number.isFinite(now)||now<car.lastStep||!at(w,p,car)||!earthRoadParkingPoint(w,car,roadVehicleKind(car)))return false;
 stopRoadVehicleDrive(car);transitions.delete(car);car.riderId=p.id;car.lastStep=now;
 position(p,car,p.position3D?.surface2D??true);w.revision++;return true;
}
export function steerRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,dx:number,dz:number,surface2D:boolean,now:number):boolean{
 if(!owned(w,p,car)||car.riderId!==p.id||dockBrakes.has(car)||!at(w,p,car)||!Number.isFinite(now)||now-car.lastStep<ROAD_VEHICLE_STEP_MS)return false;
 const result=earthRoadDriveStep(w,{x:Math.floor(car.x)+.5,y:car.y,z:Math.floor(car.z)+.5},dx,dz,roadVehicleKind(car));
 if(!result.ok)return false;
 // Cardinal buggy pace uses the validated cell step, not an extra fractional 3D-to-2D snap.
 const distance=roadVehicleKind(car)==='buggy'?1:Math.hypot(result.point.x-car.x,result.point.z-car.z);
 const elapsed=now-car.lastStep;
 motion.delete(car);transitions.delete(car);delete car.yaw;
 showRoadSpeed(car,distance*1000/elapsed,true);
 return applyRoadStep(w,p,car,result.point,dx===1?1:dx===-1?3:dz===1?2:0,surface2D,now);
}
function applyRoadStep(w:World,p:Adventurer,car:RoadVehicleState,point:RoadDrivePoint,heading:Heading,surface2D:boolean,now:number) {
 const enteredTile=Math.floor(point.x)!==p.x||Math.floor(point.z)!==p.y;
 Object.assign(car,point,{heading,lastStep:now});
 position(p,point,surface2D);p.lastMove=now;
 if(enteredTile)p.moveCount++;
 w.revision++;return true;
}

/** 3D local drive with bounded substeps. Legacy 2D remains a cardinal command. */
export function tickRoadVehicleDrive(w:World,p:Adventurer,throttle:number,steer:number,brake:boolean,now:number,surface2D=false):boolean {
 const car=w.roadVehicle;
 if(!car||!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now)||now<car.lastStep||dockBrakes.has(car))return false;
 let state=motion.get(car);
 if(!state||now<state.at||now-state.at>180){
   if(brake||!Number.isFinite(throttle)||!throttle){stopRoadVehicleDrive(car);return false;}
   state={speed:0,at:now-ROAD_VEHICLE_INPUT_MS};motion.set(car,state);
 }
 const dt=Math.min(.08,Math.max(0,(now-state.at)/1000));
 state.at=now;
 const from={x:car.x,y:car.y,z:car.z},yaw=yawOf(car);
 let point=from,angle=yaw;
 const kind=roadVehicleKind(car);
 let limit=roadVehicleForwardLimit(w,point,kind);
 // A buggy can enter a paved fast deck during this frame; budget for the same swept maximum.
 const substeps=roadVehicleSubsteps(dt,state.speed,MOTORWAY_MAX_FORWARD_SPEED);
 for(let i=0;i<substeps;i++){
   const next=roadVehiclePhysics(Math.min(state.speed,limit),angle,throttle,steer,brake,dt/substeps,kind==='buggy',limit);
   if(!next.dx&&!next.dz){state.speed=next.speed;continue;}
   const slice=earthRoadDriveSlice(w,point,next.dx,next.dz,kind);
   if(!slice.ok){
     state.speed=0;
     // At a curb the vehicle can realign slowly instead of becoming wedged
     // against a one-metre road edge. No motion is permitted through it.
     if(!brake&&Number.isFinite(steer)&&Number.isFinite(throttle)&&throttle)
       angle=wrapRoadYaw(angle+Math.max(-1,Math.min(1,steer))*Math.sign(throttle)*dt*.76);
     break;
   }
   const movedDeck=Math.floor(point.x)!==Math.floor(slice.point.x)||Math.floor(point.z)!==Math.floor(slice.point.z)||point.y!==slice.point.y;
   point=slice.point;angle=next.yaw;
   // Apply the receiving deck's cap before the next swept step or HUD update.
   if(movedDeck)limit=roadVehicleForwardLimit(w,point,kind);
   state.speed=Math.min(next.speed,limit);
 }
 showRoadSpeed(car,state.speed);
 if(point===from&&angle===yaw)return false;
 // When a tick bends sharply at an exact grid boundary, interpolate yaw
 // but not via an unchecked shortcut across the corner of two cells.
 const crossedX=Math.floor(from.x)!==Math.floor(point.x),crossedZ=Math.floor(from.z)!==Math.floor(point.z);
 transitions.set(car,{from:crossedX&&crossedZ?point:from,yaw,at:now,duration:Math.max(1,Math.min(65,dt*1000))});
 car.yaw=angle;
 return applyRoadStep(w,p,car,point,cardinal(angle),surface2D,now);
}
/** Prototype exits onto the same clear road cell; never onto rails or unsafe terrain. */
export function exitRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,now:number):boolean{
 if(!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now)||now<car.lastStep)return false;
 const point=earthRoadParkingPoint(w,car,roadVehicleKind(car));
 if(!point)return false;
 stopRoadVehicleDrive(car);transitions.delete(car);delete car.riderId;Object.assign(car,point,{lastStep:now});position(p,point,p.position3D?.surface2D??true);w.revision++;return true;
}

/** Validate an optional saved prototype state without loading terrain or moving a player.
 * A rider is retained only when the existing saved player is on the same cell. */
export function restoreRoadVehicle(w:World,p:Adventurer,raw:unknown,now:number):RoadVehicleState|undefined{
 if(!raw||typeof raw!=='object'||!eligible(w,p)||!Number.isFinite(now)||now<0)return undefined;
 const c=raw as Partial<RoadVehicleState>;
 if(c.kind!==undefined&&c.kind!=='road'&&c.kind!=='buggy'||c.projectId!==w.earthProject?.id||c.ownerId!==p.id||typeof c.x!=='number'||typeof c.y!=='number'||typeof c.z!=='number'||
 ![c.x,c.y,c.z].every(Number.isFinite)||!Number.isSafeInteger(c.y)||
 c.yaw!==undefined&&(!Number.isFinite(c.yaw)||c.yaw<0||c.yaw>=4||cardinal(c.yaw)!==c.heading)||
 c.yaw===undefined&&(!Number.isSafeInteger(c.x-.5)||!Number.isSafeInteger(c.z-.5))||
 !voxelWorldContains(w,c.x,c.z)||c.y<worldMinY(w)||c.y>worldMaxY(w)||c.heading===undefined||![0,1,2,3].includes(c.heading))return undefined;
 const restored:RoadVehicleState={...(c.kind==='buggy'?{kind:c.kind}:{}),projectId:c.projectId!,ownerId:p.id,x:c.x,y:c.y,z:c.z,heading:c.heading,lastStep:now,...(c.yaw===undefined?{}:{yaw:c.yaw})};
 if(c.riderId===p.id&&at(w,p,restored))restored.riderId=p.id;
 return restored;
}

export type RoadVehicleCommand='place'|'place-buggy'|'board'|'exit'|'stow'|'abort'|'brake-hold'|'brake-release';
export function localRoadVehicleCommand(w:World,p:Adventurer,command:RoadVehicleCommand,now:number):boolean{
 if(!eligible(w,p))return false;
 const c=w.roadVehicle;
 if(command==='place'||command==='place-buggy'){
   if(c)return false;
   const created=createRoadVehicle(w,p,now,command==='place-buggy'?'buggy':'road');
   if(!created)return false;
   w.roadVehicle=created;w.revision++;return true;
 }
 if(!c||!owned(w,p,c))return false;
 if(command==='brake-hold'||command==='brake-release'){
   if(roadVehicleKind(c)!=='buggy'||c.riderId!==p.id||!at(w,p,c))return false;
   if(command==='brake-hold'){
     dockBrakes.add(c);motion.delete(c);showRoadSpeed(c,0);
   }else dockBrakes.delete(c);
   return true;
 }
 if(command==='board')return boardRoadVehicle(w,p,c,now);
 if(command==='exit')return exitRoadVehicle(w,p,c,now);
 // Emergency release leaves the player's position untouched; no terrain edit or teleport.
 if(command==='stow'&&!c.riderId||command==='abort'&&c.riderId===p.id){
   stopRoadVehicleDrive(c);transitions.delete(c);delete w.roadVehicle;w.revision++;return true;
 }
 return false;
}
export function canPlaceLocalRoadVehicle(w:World,p:Adventurer,kind:RoadVehicleKind='road'){return !w.roadVehicle&&eligible(w,p)&&!!earthRoadParkingPoint(w,playerPoint(w,p),kind);}
export function canBoardLocalRoadVehicle(w:World,p:Adventurer){
 const c=w.roadVehicle;return !!c&&owned(w,p,c)&&!c.riderId&&at(w,p,c)&&!!earthRoadParkingPoint(w,c,roadVehicleKind(c));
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
 if(!p||!owned(w,p,c)||c.riderId!==p.id||!at(w,p,c)){stopRoadVehicleDrive(c);transitions.delete(c);delete c.riderId;w.revision++;}
}

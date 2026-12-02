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
export const ROAD_VEHICLE_INPUT_MS=25;
const FORWARD_SPEED=8, REVERSE_SPEED=3.8, ACCELERATION=18, COAST_DECELERATION=12, BRAKE_DECELERATION=24;
const DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
type Heading=RoadVehicleState['heading'];
type Axis=-1|0|1;
type RoadMotion={speed:number;distance:number;at:number};
type RoadTransition={from:RoadDrivePoint;heading:Heading;at:number;duration:number};
const motion=new WeakMap<RoadVehicleState,RoadMotion>();
const transitions=new WeakMap<RoadVehicleState,RoadTransition>();
const cardinal=(n:number)=>((n%4+4)%4) as Heading;
export function stopRoadVehicleDrive(car:RoadVehicleState|undefined) {
 if(car)motion.delete(car);
}
export function copyRoadVehiclePresentation(from:RoadVehicleState|undefined,to:RoadVehicleState|undefined) {
 if(!from||!to)return;
 const previous=transitions.get(from);
 if(previous)transitions.set(to,previous);
}
export function roadVehiclePose(car:RoadVehicleState,now=Date.now(),reducedMotion=false) {
 const previous=transitions.get(car);
 if(!previous||reducedMotion)return car;
 const t=Math.max(0,Math.min(1,(now-previous.at)/previous.duration));
 const blend=(key:keyof RoadDrivePoint)=>previous.from[key]+(car[key]-previous.from[key])*t;
 const sweep=((car.heading-previous.heading+6)%4)-2;
 return {x:blend('x'),y:blend('y'),z:blend('z'),heading:previous.heading+sweep*t};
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
export function createRoadVehicle(w:World,p:Adventurer,now:number):RoadVehicleState|undefined{
 if(!eligible(w,p)||!Number.isFinite(now)||now<0)return undefined;
 const point=earthRoadParkingPoint(w,playerPoint(w,p));
 if(!point)return undefined;
 // Start along the road, not across its width. Prefer the longest clear
 // straight segment in the loaded area; ties have a stable direction.
 const order:Heading[]=[0,1,3,2];
 let longest=0,heading:Heading=0;
 for(const h of order){
   const [dx,dz]=DIRECTIONS[h];
   let cursor=point,steps=0;
   while(steps<8){const next=earthRoadDriveStep(w,cursor,dx,dz);if(!next.ok)break;cursor=next.point;steps++;}
   if(steps>longest){longest=steps;heading=h;}
 }
 return {...point,projectId:w.earthProject!.id,ownerId:p.id,heading,lastStep:now};
}
export function boardRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,now:number):boolean{
 if(!owned(w,p,car)||car.riderId||!Number.isFinite(now)||now<car.lastStep||!at(w,p,car)||!earthRoadParkingPoint(w,car))return false;
 stopRoadVehicleDrive(car);transitions.delete(car);car.riderId=p.id;car.lastStep=now;
 position(p,car,p.position3D?.surface2D??true);w.revision++;return true;
}
export function steerRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,dx:number,dz:number,surface2D:boolean,now:number):boolean{
 if(!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now)||now-car.lastStep<ROAD_VEHICLE_STEP_MS)return false;
 const result=earthRoadDriveStep(w,car,dx,dz);
 if(!result.ok)return false;
 stopRoadVehicleDrive(car);transitions.delete(car);
 return applyRoadStep(w,p,car,result.point,dx===1?1:dx===-1?3:dz===1?2:0,surface2D,now);
}
function applyRoadStep(w:World,p:Adventurer,car:RoadVehicleState,point:RoadDrivePoint,heading:Heading,surface2D:boolean,now:number) {
 Object.assign(car,point,{heading,lastStep:now});
 position(p,point,surface2D);p.lastMove=now;p.moveCount++;w.revision++;return true;
}

/** Drive one local tick, accumulating metres, but authorizing every road cell
 * with the same grade, crossing, obstacle and loaded-terrain checks as before. */
export function tickRoadVehicleDrive(w:World,p:Adventurer,throttle:Axis,steer:Axis,brake:boolean,now:number):boolean {
 const car=w.roadVehicle;
 if(!car||!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now))return false;
 if(brake){stopRoadVehicleDrive(car);return false;}
 let state=motion.get(car);
 if(!state||now<state.at||now-state.at>180){
   if(!throttle){stopRoadVehicleDrive(car);return false;}
   state={speed:0,distance:0,at:now-ROAD_VEHICLE_INPUT_MS};
   motion.set(car,state);
 }
 const dt=Math.min(.075,Math.max(0,(now-state.at)/1000));
 state.at=now;
 const target=throttle<0?-REVERSE_SPEED:throttle>0?FORWARD_SPEED:0;
 const reversing=target*state.speed<0;
 const rate=reversing?BRAKE_DECELERATION:target===0?COAST_DECELERATION:ACCELERATION;
 const goal=reversing?0:target;
 const before=state.speed;
 state.speed+=Math.sign(goal-before)*Math.min(Math.abs(goal-before),rate*dt);
 if(before!==0&&state.speed===0){state.distance=0;if(!target)stopRoadVehicleDrive(car);return false;}
 if(!state.speed)return false;
 state.distance=Math.min(1.25,state.distance+(Math.abs(before)+Math.abs(state.speed))*.5*dt);
 if(state.distance<1||now-car.lastStep<ROAD_VEHICLE_STEP_MS)return false;
 const direction=state.speed>0?1:-1;
 const straight=cardinal(car.heading+(direction<0?2:0));
 const turn=cardinal(straight+steer*direction);
 const step=(h:Heading)=>earthRoadDriveStep(w,car,DIRECTIONS[h][0],DIRECTIONS[h][1]);
 let travel=straight,result=step(straight);
 if(steer){
   const candidate=step(turn);
   if(candidate.ok){travel=turn;result=candidate;}
 }
 if(result.ok===false&&!steer&&direction>0&&result.reason==='road'){
   // On a bend with just one way forward keep rolling; an intersection
   // or a blocked crossing needs the driver's explicit steering choice.
   const alternatives=[cardinal(straight-1),cardinal(straight+1)].flatMap(h=>{
     const candidate=step(h);return candidate.ok?[{h,candidate}]:[];
   });
   if(alternatives.length===1){travel=alternatives[0].h;result=alternatives[0].candidate;}
 }
 if(!result.ok){stopRoadVehicleDrive(car);return false;}
 state.distance-=1;
 const heading=cardinal(travel+(direction<0?2:0));
 transitions.set(car,{from:{x:car.x,y:car.y,z:car.z},heading:car.heading,at:now,
   duration:Math.min(330,Math.max(ROAD_VEHICLE_STEP_MS,1000/Math.abs(state.speed)))});
 return applyRoadStep(w,p,car,result.point,heading,false,now);
}
/** Prototype exits onto the same clear road cell; never onto rails or unsafe terrain. */
export function exitRoadVehicle(w:World,p:Adventurer,car:RoadVehicleState,now:number):boolean{
 if(!owned(w,p,car)||car.riderId!==p.id||!at(w,p,car)||!Number.isFinite(now)||now<car.lastStep)return false;
 const point=earthRoadParkingPoint(w,car);
 if(!point)return false;
 stopRoadVehicleDrive(car);transitions.delete(car);delete car.riderId;car.lastStep=now;position(p,point,p.position3D?.surface2D??true);w.revision++;return true;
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
export function canPlaceLocalRoadVehicle(w:World,p:Adventurer){return !w.roadVehicle&&eligible(w,p)&&!!earthRoadParkingPoint(w,playerPoint(w,p));}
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
 if(!p||!owned(w,p,c)||c.riderId!==p.id||!at(w,p,c)){stopRoadVehicleDrive(c);transitions.delete(c);delete c.riderId;w.revision++;}
}

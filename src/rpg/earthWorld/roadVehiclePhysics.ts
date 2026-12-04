/** Road car angle in quarter turns: 0 north, 1 east, 2 south, 3 west. */
export const wrapRoadYaw=(yaw:number)=>((yaw%4)+4)%4;
export const roadYawDifference=(from:number,to:number)=>wrapRoadYaw(to-from+2)-2;
const axis=(n:number)=>Number.isFinite(n)?Math.min(1,Math.max(-1,n)):0;
const toward=(value:number,goal:number,step:number)=>value+Math.sign(goal-value)*Math.min(Math.abs(goal-value),step);
export const MAX_ROAD_SUBSTEP=1/120;

export const ROAD_MAX_FORWARD_SPEED=13.5; // metres per second (48.6 km/h)
export const BUGGY_MAX_FORWARD_SPEED=8;
export const ROAD_METRES_PER_SECOND_TO_KMH=3.6;

export function roadVehiclePhysics(speed:number,yaw:number,throttle:number,steer:number,brake:boolean,dt:number,buggy=false){
 throttle=axis(throttle);steer=axis(steer);
 // Keep the old gentle response near the centre; reserve the extra pace for deliberate acceleration.
 const extra=Math.pow(Math.max(0,(throttle-.55)/.45),2)*(ROAD_MAX_FORWARD_SPEED-8);
 const target=brake?0:throttle*(throttle<0?(buggy?3.3:3.8):BUGGY_MAX_FORWARD_SPEED)+(buggy?0:extra);
 const reversing=target*speed<0;
 const coast=8.2+Math.max(0,Math.abs(speed)-4)*3.3;
 const rate=brake?31:reversing?23:Math.abs(target)<Math.abs(speed)?coast:13;
 const next=toward(speed,reversing?0:target,rate*dt);
 const signed=(speed+next)*.5;
 const grip=Math.min(1,Math.abs(signed)/1.6);
 const turningRate=2.85/(1+Math.pow(Math.abs(signed)/4.5,2));
 const sweep=steer*Math.sign(signed)*grip*turningRate*dt;
 const mid=yaw*Math.PI/2+sweep*.5;
 const distance=signed*dt;
 return {speed:next,yaw:wrapRoadYaw(yaw+sweep*2/Math.PI),dx:Math.sin(mid)*distance,dz:-Math.cos(mid)*distance};
}

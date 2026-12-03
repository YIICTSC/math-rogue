/** Road car angle in quarter turns: 0 north, 1 east, 2 south, 3 west. */
export const wrapRoadYaw=(yaw:number)=>((yaw%4)+4)%4;
export const roadYawDifference=(from:number,to:number)=>wrapRoadYaw(to-from+2)-2;
const axis=(n:number)=>Number.isFinite(n)?Math.min(1,Math.max(-1,n)):0;
const toward=(value:number,goal:number,step:number)=>value+Math.sign(goal-value)*Math.min(Math.abs(goal-value),step);
export const MAX_ROAD_SUBSTEP=1/120;

export function roadVehiclePhysics(speed:number,yaw:number,throttle:number,steer:number,brake:boolean,dt:number){
 throttle=axis(throttle);steer=axis(steer);
 const target=brake?0:throttle*(throttle<0?3.8:8);
 const reversing=target*speed<0;
 const rate=brake?31:reversing?23:Math.abs(target)<Math.abs(speed)?8.2:13;
 const next=toward(speed,reversing?0:target,rate*dt);
 const signed=(speed+next)*.5;
 const grip=Math.min(1,Math.abs(signed)/1.6);
 const turningRate=2.85/(1+Math.pow(Math.abs(signed)/4.5,2));
 const sweep=steer*Math.sign(signed)*grip*turningRate*dt;
 const mid=yaw*Math.PI/2+sweep*.5;
 const distance=signed*dt;
 return {speed:next,yaw:wrapRoadYaw(yaw+sweep*2/Math.PI),dx:Math.sin(mid)*distance,dz:-Math.cos(mid)*distance};
}

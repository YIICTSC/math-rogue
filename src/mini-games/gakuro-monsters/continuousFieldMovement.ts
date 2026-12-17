type Point={x:number;y:number}
export type ManualFieldMotion=Point&{phase:number;dx:number;dy:number;moving:boolean;running:boolean}
export function fieldMotionPose(at:Point):ManualFieldMotion{
 return {...at,phase:0,dx:0,dy:-1,moving:false,running:false}
}
const radius=.15
const bodyFits=(x:number,y:number,free:(x:number,y:number)=>boolean)=>
 free(Math.round(x-radius),Math.round(y-radius))&&free(Math.round(x-radius),Math.round(y+radius))&&
 free(Math.round(x+radius),Math.round(y-radius))&&free(Math.round(x+radius),Math.round(y+radius))
// Fractional coordinates are presentation only. Meadow saves accepted integer
// cells once per cell, never one save per input frame.
export function advanceFieldMotion(from:ManualFieldMotion,axis:Point,ms:number,running:boolean,free:(x:number,y:number)=>boolean,
  permits?:(x:number,y:number,nx:number,ny:number)=>boolean):ManualFieldMotion{
 const len=Math.hypot(axis.x,axis.y)
 const time=Math.max(0,Math.min(48,ms))/1000
 if(!time)return from
 if(!len)return {...from,moving:false}
 const gain=(running?12.4:7.1)*time/Math.max(len,1)
 const stepX=axis.x*gain,stepY=axis.y*gain
 const slices=Math.max(1,Math.ceil(Math.hypot(stepX,stepY)/.075))
 let {x,y}=from
 for(let i=0;i<slices;i++){
  const nx=x+stepX/slices,ny=y+stepY/slices
  if(bodyFits(nx,ny,free)&&(!permits||permits(x,y,nx,ny))){x=nx;y=ny;continue}
  if(bodyFits(nx,y,free)&&(!permits||permits(x,y,nx,y)))x=nx
  if(bodyFits(x,ny,free)&&(!permits||permits(x,y,x,ny)))y=ny
 }
 const dx=x-from.x,dy=y-from.y,travel=Math.hypot(dx,dy)
 if(travel<.00001)return {...from,moving:false}
 // The feet follow legal displacement, but the torso follows the intended
 // direction. Alternating full and wall-slide steps must not jerk the torso.
 const facing=Math.atan2(axis.x,axis.y),previous=Math.atan2(from.dx,from.dy)
 const turn=Math.atan2(Math.sin(facing-previous),Math.cos(facing-previous))
 const heading=from.moving?previous+turn*-Math.expm1(-time/.052):facing
 return {x,y,dx:Math.sin(heading),dy:Math.cos(heading),phase:(from.phase+travel*.48)%1,running,moving:true}
}

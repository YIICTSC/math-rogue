import {cameraBoom,type CameraBox,type Point3} from '../adventureCamera';
import {blockAt,solid} from '../voxel';
import type {World} from '../engine';

const INITIAL={yaw:2.40,pitch:.62,distance:6.8};
const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x));
const TAU=Math.PI*2;
export const LAB_CAMERA_MIN=3.2,LAB_CAMERA_MAX=15;
export class LabPreviewOrbit{
 yaw=INITIAL.yaw;pitch=INITIAL.pitch;distance=INITIAL.distance;
 reset(){Object.assign(this,INITIAL);}
 orbit(dx:number,dy:number){
  const yaw=this.yaw+dx*.012;
  this.yaw=((yaw%TAU)+TAU)%TAU;
  this.pitch=clamp(this.pitch+dy*.009,.23,1.38);
 }
 zoom(factor:number){this.distance=clamp(this.distance*factor,LAB_CAMERA_MIN,LAB_CAMERA_MAX);}
 get key(){return this.yaw+':'+this.pitch+':'+this.distance;}
}
const offset=(yaw:number,pitch:number)=>({x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)});
const project=(base:Point3,dir:Point3,distance:number)=>({x:base.x+dir.x*distance,y:base.y+dir.y*distance,z:base.z+dir.z*distance});
function open(w:World,p:Point3,boxes:CameraBox[]){
 return !solid(blockAt(w,Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))) &&
  !boxes.some(b=>p.x+.22>b.min.x&&p.x-.22<b.max.x&&p.y+.22>b.min.y&&p.y-.22<b.max.y&&p.z+.22>b.min.z&&p.z-.22<b.max.z);
}

/** The preview must never collapse into the subject when the ray starts in a wall or a newly built block. */
export function frameLabPreview(w:World,subject:Point3,orbit:LabPreviewOrbit,boxes:CameraBox[]){
 const aim={...subject,y:subject.y+.72};
 const finish=(position:Point3)=>({position,aim});
 for(const lift of [.99,1.55,2.25]){
  const pivot={...subject,y:subject.y+lift};
  for(const [theta,phi] of [[0,0],[0,.38],[.78,.1],[-.78,.1],[1.57,.31],[-1.57,.31],[Math.PI,.45]]){
   const direction=offset(orbit.yaw+theta,Math.min(1.49,orbit.pitch+phi));
   const clear=cameraBoom(w,pivot,direction,orbit.distance,boxes);
   if(clear>=orbit.distance*.73&&clear>=LAB_CAMERA_MIN-.25)return finish(project(pivot,direction,clear));
  }
 }
 // A completely enclosed target can occlude itself, but the camera still remains
 // outside the model. Try bounded overhead eye positions instead of snapping into it.
 for(const height of [4,6,9,13,19,27]){
  const p={...subject,x:subject.x+.16,y:subject.y+height};
  if(open(w,p,boxes))return finish(p);
 }
 return finish({x:subject.x+.16,y:subject.y+30,z:subject.z+.18});
}

export function bindLabPreviewOrbit(canvas:HTMLCanvasElement,orbit:LabPreviewOrbit){
 const points=new Map<number,{x:number;y:number}>();
 const start=(e:PointerEvent)=>{
  if(e.button!==0||points.size>=2)return;
  e.preventDefault();e.stopPropagation();
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  canvas.setPointerCapture(e.pointerId);
 };
 const move=(e:PointerEvent)=>{
  const prev=points.get(e.pointerId);if(!prev)return;
  e.preventDefault();e.stopPropagation();
  const next={x:e.clientX,y:e.clientY};points.set(e.pointerId,next);
  if(points.size===1){orbit.orbit(next.x-prev.x,next.y-prev.y);return;}
  const other=[...points.entries()].find(([id])=>id!==e.pointerId)?.[1];
  if(!other)return;
  const a=Math.hypot(prev.x-other.x,prev.y-other.y),b=Math.hypot(next.x-other.x,next.y-other.y);
  if(a>8&&b>8)orbit.zoom(a/b);
 };
 const end=(e:PointerEvent)=>{if(points.delete(e.pointerId))e.stopPropagation();};
 const wheel=(e:WheelEvent)=>{
  e.preventDefault();e.stopPropagation();
  const units=e.deltaMode===1?16:e.deltaMode===2?180:1;
  orbit.zoom(Math.exp(clamp(e.deltaY*units,-400,400)*.0016));
 };
 const clear=()=>points.clear();
 canvas.style.touchAction='none';
 canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 canvas.addEventListener('wheel',wheel,{passive:false});window.addEventListener('blur',clear);
 return ()=>{
  for(const id of points.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  clear();canvas.style.touchAction='';
  canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointermove',move);
  canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);canvas.removeEventListener('lostpointercapture',end);
  canvas.removeEventListener('wheel',wheel);window.removeEventListener('blur',clear);
 };
}

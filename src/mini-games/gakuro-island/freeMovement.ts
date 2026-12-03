import type {IslandPoint} from './engine';

export const movementCell=({x,z}:IslandPoint):IslandPoint=>({x:Math.round(x),z:Math.round(z)});
export const sameMovementPoint=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;

export function limitMoveVector(x:number,z:number):IslandPoint{
 if(!Number.isFinite(x)||!Number.isFinite(z))return {x:0,z:0};
 const length=Math.max(1,Math.hypot(x,z));return {x:x/length,z:z/length};
}
export function stickMoveVector(x:number,z:number,deadZone=.18):IslandPoint{
 const vector=limitMoveVector(x,z),length=Math.hypot(vector.x,vector.z);
 if(length<=deadZone)return {x:0,z:0};
 const scale=(length-deadZone)/((1-deadZone)*length);
 return {x:vector.x*scale,z:vector.z*scale};
}

const RADIUS=.21;
export function freePositionAllowed(point:IslandPoint,access:(tile:IslandPoint)=>boolean){
 for(let z=Math.floor(point.z-RADIUS+.5);z<=Math.floor(point.z+RADIUS+.5);z++){
  for(let x=Math.floor(point.x-RADIUS+.5);x<=Math.floor(point.x+RADIUS+.5);x++){
   if(access({x,z}))continue;
   const distX=Math.max(0,Math.abs(point.x-x)-.5),distZ=Math.max(0,Math.abs(point.z-z)-.5);
   if(distX*distX+distZ*distZ<RADIUS*RADIUS)return false;
  }
 }
 return true;
}
/** Sweep small steps and slide along obstacles; grid remains authoritative for saves and interactions. */
export function sweepFreeMovement(start:IslandPoint,dx:number,dz:number,access:(tile:IslandPoint)=>boolean,edge?:(from:IslandPoint,to:IslandPoint)=>boolean):IslandPoint{
 if(!Number.isFinite(dx)||!Number.isFinite(dz)||!Number.isFinite(start.x)||!Number.isFinite(start.z)||(!dx&&!dz))return start;
 const distance=Math.hypot(dx,dz);if(distance>2)return start;
 const steps=Math.max(1,Math.ceil(distance/.1));
 const xStep=dx/steps,zStep=dz/steps;
 let point=start;
 for(let i=0;i<steps;i++){
   const both={x:point.x+xStep,z:point.z+zStep};
   const allowed=(candidate:IslandPoint)=>{
     if(!edge)return freePositionAllowed(candidate,access);
     const center=movementCell(candidate),origin=movementCell(point);
     const crosses=(a:IslandPoint,b:IslandPoint)=>{
       if(sameMovementPoint(a,b))return true;
       if(a.x===b.x||a.z===b.z)return edge(a,b);
       const x={x:b.x,z:a.z},z={x:a.x,z:b.z};
       return edge(a,x)&&edge(x,b)&&edge(a,z)&&edge(z,b);
     };
     return crosses(origin,center)&&freePositionAllowed(candidate,tile=>access(tile)&&crosses(center,tile));
   };
   if(allowed(both)){point=both;continue;}
   const xOnly={x:point.x+xStep,z:point.z},zOnly={x:point.x,z:point.z+zStep};
   if(xStep&&allowed(xOnly))point=xOnly;
   else if(zStep&&allowed(zOnly))point=zOnly;
 }
 return point;
}

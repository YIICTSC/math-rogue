import type {IslandPoint} from './engine';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {DeepSeaStop} from './museumDeepSeaData';

export const DEEP_ROOM_SIZE={width:11,height:6} as const;
export const DEEP_ROOM_ENTRY={x:5,z:5} as const;
export const DEEP_ROOM_WINDOWS=[
 {id:'sunlit',x:2,z:0,color:'#318a9b'},
 {id:'twilight',x:5,z:0,color:'#465283'},
 {id:'midnight',x:8,z:0,color:'#233556'},
] as const satisfies readonly (IslandPoint&{id:DeepSeaStop;color:string})[];
export const DEEP_ROOM_STEPS=[
 {key:'w',x:0,z:-1},{key:'a',x:-1,z:0},{key:'s',x:0,z:1},{key:'d',x:1,z:0},
] as const;
export const DEEP_ROOM_SPEED=3.2;

export function deepRoomWalkable({x,z}:IslandPoint){
 return Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<DEEP_ROOM_SIZE.width&&z>=0&&z<DEEP_ROOM_SIZE.height&&
  !DEEP_ROOM_WINDOWS.some(window=>window.x===x&&window.z===z);
}
export function nearDeepWindow(p:IslandPoint):DeepSeaStop|undefined{
 if(!deepRoomWalkable({x:Math.round(p.x),z:Math.round(p.z)}))return;
 return DEEP_ROOM_WINDOWS.find(w=>Math.abs(w.x-p.x)<=.74&&p.z>=.69&&p.z<=1.66)?.id;
}
export function moveInDeepRoom(p:IslandPoint,x:number,z:number,dt:number):IslandPoint{
 const vector=limitMoveVector(x,z),t=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt))*DEEP_ROOM_SPEED:0;
 return sweepFreeMovement(p,vector.x*t,vector.z*t,deepRoomWalkable);
}

import type {Garden} from './state';
import {owner,propFor} from './plot';

/** Nine safe subpositions. Only the sprite anchor changes: the grid footprint,
 * collision, depth order, roof enclosure, usage and inventory remain unchanged. */
export type FurnitureOffset = readonly [x:number,y:number];
export type FurnitureOffsets=Record<number,FurnitureOffset>;
export const CENTER: FurnitureOffset=[0,0];
const validPair=(v:unknown):v is FurnitureOffset=>Array.isArray(v)&&v.length===2&&[v[0],v[1]].every(n=>Number.isInteger(n)&&n>=-1&&n<=1);
export function furnitureOffset(home:Pick<Garden,'furnitureOffsets'>,anchor:number):FurnitureOffset{
 return home.furnitureOffsets?.[anchor]??CENTER;
}
export function validFurnitureOffsets(value:unknown,plot:Garden['plot']):value is Garden['furnitureOffsets']{
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([key,v])=>{
  const cell=Number(key);
  return Number.isInteger(cell)&&String(cell)===key&&cell>=0&&cell<(plot?.length??0)&&
   owner(plot,cell)===cell&&validPair(v)&&(v[0]!==0||v[1]!==0);
 });
}
export function removeFurnitureOffset(home:Garden,anchor:number){
 if(!home.furnitureOffsets||!Object.hasOwn(home.furnitureOffsets,anchor))return;
 const offsets={...home.furnitureOffsets};delete offsets[anchor];
 if(Object.keys(offsets).length)home.furnitureOffsets=offsets;else delete home.furnitureOffsets;
}
export function transferFurnitureOffset(home:Garden,from:number,to:number){
 if(from===to)return;
 const position=furnitureOffset(home,from);
 removeFurnitureOffset(home,from);
 if(position[0]||position[1])home.furnitureOffsets={...home.furnitureOffsets,[to]:position};
}
export function adjustFurnitureOffset(home:Garden,anchor:number,piece:number,x:number,y:number){
 if(!Number.isInteger(anchor)||owner(home.plot,anchor)!==anchor||home.plot?.[anchor]?.at(-1)!==piece||!propFor(piece)||
  !validPair([x,y])||!validFurnitureOffsets(home.furnitureOffsets,home.plot))return false;
 const old=furnitureOffset(home,anchor);
 if(old[0]===x&&old[1]===y)return false;
 if(x===0&&y===0)removeFurnitureOffset(home,anchor);
 else home.furnitureOffsets={...home.furnitureOffsets,[anchor]:[x,y]};
 return true;
}
// At most 8px horizontally and 4px vertically: strictly inside the 80×40
// quarter-view diamond, even at a diagonal. Nothing reaches another tile.
export const furniturePixelOffset=([x,y]:FurnitureOffset)=>[x*8,y*4] as const;

import {GOOD_IDS,type Good,type Goods} from './content';
import type {Garden} from './state';
import {canStand,canWalk,cellXY,edgeGeometry,propFor,roomKey,yardRooms,yardSide} from './plot';

export const PANTRY_PROPS=new Map([[10000032,12],[10000128,16],[10000160,12],[10000172,8]]);
export type PantryStock=Partial<Goods>;
export const pantryCount=(stock:PantryStock|undefined)=>GOOD_IDS.reduce((n,id)=>n+(stock?.[id]??0),0);
export function pantryCabinets(home:Garden){
 return (home.plot??[]).flatMap((stack,cell)=>{
  const prop=propFor(stack.at(-1)??-1),capacity=prop?PANTRY_PROPS.get(prop.id):undefined;
  return capacity!==undefined&&prop?[{cell,prop,capacity}]:[];
 });
}
export function pantryCapacity(home:Garden){
 const cabinets=pantryCabinets(home),side=yardSide(home.plot);
 if(!cabinets.length)return {capacity:0,roomBonus:0,count:pantryCount(home.pantry)};
 let roomBonus=0;
 for(const room of yardRooms(home)){
  if(home.roomSettings?.[roomKey(room)]?.purpose!=='storage'||room.roofHeight===null)continue;
  const entrances=room.boundary.flatMap(edge=>{
   if(home.walls?.[edge]?.kind!=='door')return [];
   const g=edgeGeometry(edge,side)!;const adjacent=[g.front,g.back];
   const inside=adjacent.find(c=>c!==null&&room.cells.includes(c));
   const outside=adjacent.find(c=>c===null||!room.cells.includes(c));
   return inside!==undefined&&inside!==null&&canStand(home.plot,inside,home.water)&&
   (outside===null||outside!==undefined&&canStand(home.plot,outside,home.water))?[inside]:[];
  });
  const reach=new Set(entrances),queue=[...entrances];
  for(let i=0;i<queue.length;i++)for(const cell of room.cells)if(!reach.has(cell)&&canWalk(home.plot,queue[i],cell,home.terrain,home.water,home.walls)){
   reach.add(cell);queue.push(cell);
  }
  // Storage rooms improve usable shelving, not merely their name.
  roomBonus+=cabinets.filter(({cell})=>room.cells.includes(cell)&&[...reach].some(n=>{
   const a=cellXY(n),b=cellXY(cell);return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
  })).length*4;
 }
 return {capacity:cabinets.reduce((n,c)=>n+c.capacity,0)+roomBonus,roomBonus,count:pantryCount(home.pantry)};
}
export function validPantryStock(value:unknown){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([key,n])=>GOOD_IDS.includes(key as Good)&&typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=980)&&pantryCount(value as PantryStock)<=980;
}

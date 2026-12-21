import assert from 'node:assert/strict';
import {Sunset,sunsetTravel} from './sunset-tesserae-box.mjs';
export const tesseraeKey='lab/pocket-sunset-tesserae-box';
export const tesseraeSave='learning-rogue:sunset-tesserae-box:v1';
export const tesseraeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function tesseraeDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-sunset-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual tesserae '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'tesserae '+k+'='+value);
 async function press(k,ms=45){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function aim(target){
  assert(Number.isInteger(target)&&target>=0&&target<36);
  const cursor=await n('cursor');assert(cursor>=0&&cursor<36);
  for(const n of sunsetTravel(cursor,target))await press(n);
  await want('cursor',target);
 }
 async function lift(target){await aim(target);await press(16);}
 async function solve(room=-1){
  const route=room<0?Sunset.short.route:Sunset.full[room].route;
  for(const p of route)await lift(p);
  await want('phase',1);
 }
 return {read,n,want,press,aim,lift,solve};
}

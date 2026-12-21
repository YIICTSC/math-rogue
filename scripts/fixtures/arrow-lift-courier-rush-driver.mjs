import assert from 'node:assert/strict';
import {Lift} from './arrow-lift-courier.mjs';
export const liftKey='lab/pocket-arrow-lift-courier';
export const liftSave='learning-rogue:arrow-lift-courier:v1';
export const liftKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function liftDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-lift-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual lift '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'lift '+k+'='+value);
 async function press(k,ms=40){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function solve(room=-1){
  const course=room<0?Lift.short:Lift.full[room];
  for(const k of course.route)await press(k);
  await want('phase',1);
 }
 return {read,n,want,press,solve};
}

import assert from 'node:assert/strict';
import {Postcard} from './automaton-postcard-slide.mjs';
export const postcardKey='lab/pocket-automaton-postcard-slide';
export const postcardSave='learning-rogue:automaton-postcard-slide:v1';
export const postcardKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function postcardDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-postcard-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual postcard '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'postcard '+k+'='+value);
 async function press(k,ms=45){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function solve(room=-1){
  const route=room<0?Postcard.short.route:Postcard.full[room].route;
  for(const k of route)await press(k);
  await want('phase',1);
 }
 return {read,n,want,press,solve};
}

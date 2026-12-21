import assert from 'node:assert/strict';
import {Glaze} from './glaze-stamp-guild.mjs';
export const glazeKey='lab/pocket-glaze-stamp-guild';
export const glazeSave='learning-rogue:glaze-stamp-guild:v1';
export const glazeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function glazeDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-glaze-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual glaze '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'glaze '+k+'='+value);
 async function press(k,ms=40){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function solve(room=-1){
  const course=room<0?Glaze.short:Glaze.full[room];
  for(const k of course.route)await press(k);
  await want('phase',1);
 }
 return {read,n,want,press,solve};
}

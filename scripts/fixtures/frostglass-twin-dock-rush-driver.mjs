import assert from 'node:assert/strict';
import {frostBoards,frostDirections} from './frostglass-boards.mjs';
export const frostSave='learning-rogue:frostglass-twin-dock:v1';
export const frostKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const frostShort=frostBoards[8].plan,frostFull=frostBoards[0].plan;
export function frostDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-frost-'+k);
 const n=async k=>{const v=await attr(k);assert.notEqual(v,null,'actual Frostglass field '+k);return +v;};
 const want=(k,x)=>reach(async()=>await attr(k)===String(x),'Frostglass '+k+'='+x);
 const press=async (k,ms=68)=>{const lift=await hold(k);try{await advance(ms);}finally{await lift();}await advance(72);};
 const cause={edge:0,wall:0,other:1,brake:2};
 const start=async (t,d)=>{
  if(await n('focus')!==t){await press(32);await want('focus',t);}
  const old=await n('used');await press(frostDirections[d]);await want('used',old+1);
 };
 async function drive(path){
  for(const [t,d,to,reason] of path){
   await start(t,d);await want('moving',0);await want(t?'b':'a',to);await want('cause',cause[reason]);
  }
 }
 return {attr,n,want,press,start,drive};
}

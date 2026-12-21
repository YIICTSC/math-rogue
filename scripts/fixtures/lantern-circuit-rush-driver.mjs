import assert from 'node:assert/strict';
import {lighthouseRoutes} from './lantern-circuit-routes.mjs';
export const lanternKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const lanternSave='learning-rogue:lantern-circuit-courier:v1';
export const lanternShort=lighthouseRoutes[8],lanternFull=lighthouseRoutes[0];
export function lanternDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-lantern-'+k);
 const n=async k=>{const x=await attr(k);assert.notEqual(x,null,'actual Lantern field '+k);return +x;};
 const want=(k,x)=>reach(async()=>await attr(k)===String(x),'Lantern '+k+'='+x);
 const press=async (k,ms=68)=>{const lift=await hold(k);try{await advance(ms);}finally{await lift();}await advance(76);};
 async function travel(k,node){
  await press([4,2,8][k]);await want('choice',k);await want('to'+k,node);
  const before=await n('moves');await press(16);await want('node',node);await want('moves',before+1);
 }
 async function run(route){
  for(const [k,node] of route){
   if(k!==32){await travel(k,node);continue;}
   await want('node',node);const before=await n('done'),energy=await n('energy'),fee=await n('fee'),beacon=await n('beacon');
   assert(fee>0&&beacon>=0&&(before&(1<<beacon))===0,'real unlit beacon');
   await press(32);await want('done',before|(1<<beacon));await want('energy',energy-fee);
  }
 }
 return {attr,n,want,press,run,travel};
}

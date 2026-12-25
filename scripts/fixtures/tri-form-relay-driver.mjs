import assert from 'node:assert/strict';
import {routes} from './tri-form-relay-routes.mjs';
export {routes};
export const triformKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const triformSave='learning-rogue:tri-form-relay:v1';
export function triformDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-triform-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'triform '+k+'='+v);
 async function tap(mask){
  const bits=[1,2,4,8,16,32,64].filter(k=>mask&k);
  if(tapControl){for(const k of bits)await tapControl(k);}
  else{
   const release=[];for(const k of bits)release.push(await hold(triformKeys[k]));
   for(const up of release.reverse())await up();
  }
 }
 async function press(mask){
  const live=await read('scene')==='field'&&await n('phase')===0&&await n('pause')===0,before=live?await n('ticks'):0;
  if(mask)await tap(mask);
  if(live&&mask<64)await want('ticks',before+1);
  else await advance(17);
 }
 async function route(path){for(const k of path)await press(k);}
 async function win(i=8){await route(routes[i].win);await want('phase',1);assert.equal(await n('collected'),await n('goal'));assert.equal(await n('gates'),await n('gateGoal'));}
 async function lose(){await route(routes[8].loss);await want('phase',2);await want('reason',1);}
 async function waitTicks(count){const target=await n('ticks')+count;while(await n('ticks')<target){await advance(150);assert.equal(await n('phase'),0);}await want('ticks',target);}
 return {read,n,want,press,route,win,lose,waitTicks,advance};
}

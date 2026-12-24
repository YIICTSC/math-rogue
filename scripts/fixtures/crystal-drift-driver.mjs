import assert from 'node:assert/strict';
import {routes} from './crystal-drift-routes.mjs';
export {routes};
export const driftKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const driftSave='learning-rogue:crystal-drift:v1';
export function driftDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-drift-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'drift '+k+'='+v);
 async function tap(mask){
  if(tapControl)await tapControl(mask);
  else{const release=await hold(driftKeys[mask]);await release();}
 }
 async function press(mask){
  const live=await read('scene')==='field'&&await n('phase')===0&&await n('pause')===0;
  const before=live?await n('ticks'):0;
  if(mask)await tap(mask);
  if(live&&mask<16)await want('ticks',before+1);
  else await advance(17);
 }
 async function route(path){for(const mask of path)await press(mask);}
 async function win(i=8){await route(routes[i].win);await want('phase',1);assert.equal(await n('collected'),await n('goal'));}
 async function lose(reason=1){await route(reason===2?routes[8].crawler:routes[8].crush);await want('phase',2);await want('reason',reason);}
 async function waitTicks(number){
  const target=await n('ticks')+number;
  // Keep exact clock phase; never run a later action from an approximate timer.
  while(await n('ticks')<target){await advance(220);if(await n('phase'))throw Error('Idle cave hazard changed phase');}
  await want('ticks',target);
 }
 return {read,n,want,press,route,win,lose,waitTicks,advance};
}

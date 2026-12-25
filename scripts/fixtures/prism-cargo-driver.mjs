import assert from 'node:assert/strict';
import {routes} from './prism-cargo-routes.mjs';
export {routes};
export const prismKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const prismSave='learning-rogue:prism-cargo-path:v1';
export function prismDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-prism-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'prism '+k+'='+v);
 async function press(mask){
  const live=await read('scene')==='field'&&await n('phase')===0&&await n('pause')===0;
  const before=live?await n('actions'):0;
  if(tapControl)await tapControl(mask);
  else{const release=await hold(prismKeys[mask]);try{await advance(17);}finally{await release();}}
  await advance(17);
  if(live&&mask<64)await want('actions',before+1);
 }
 async function route(path){for(const mask of path)await press(mask);}
 async function win(i=8){await route(routes[i].win);await want('phase',1);assert.equal(await n('bridges'),await n('goal'));}
 async function lose(){await route(routes[8].loss);await want('phase',2);await want('reason',1);}
 return {read,n,want,press,route,win,lose,advance};
}

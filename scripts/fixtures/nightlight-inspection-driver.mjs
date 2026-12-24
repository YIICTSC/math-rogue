import assert from 'node:assert/strict';
import {solveLights,masks} from './nightlight-solver.mjs';
export {solveLights,masks};
export const nightlightKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const nightlightSave='learning-rogue:nightlight-inspection:v1';
export function nightlightDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-nightlight-'+k);
 const n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'nightlight '+k+'='+v);
 async function press(mask){if(tapControl)await tapControl(mask);else {const release=await hold(nightlightKeys[mask]);try{await advance(34);}finally{await release();}}await advance(34);}
 async function go(cell){
  let pos=await n('cursor');
  while(pos%5>cell%5){await press(1);await want('cursor',--pos);}
  while(pos%5<cell%5){await press(2);await want('cursor',++pos);}
  while(Math.floor(pos/5)>Math.floor(cell/5)){await press(4);pos-=5;await want('cursor',pos);}
  while(Math.floor(pos/5)<Math.floor(cell/5)){await press(8);pos+=5;await want('cursor',pos);}
 }
 async function toggle(cell){await go(cell);const before=await n('board'),moves=await n('moves');await press(16);await want('board',before^masks[cell]);await want('moves',moves+1);}
 async function solution(){const s=solveLights(await n('board'));assert.ok(s);return Array.from({length:25},(_,i)=>i).filter(i=>s.mask&(1<<i));}
 async function partial(count=1){const cells=await solution();assert.ok(cells.length>count);for(let i=0;i<count;i++)await toggle(cells[i]);await want('phase',0);}
 async function win(){const cells=await solution();for(const cell of cells)await toggle(cell);await want('phase',1);await want('lit',0);}
 async function lose(){const rem=await n('remaining');for(let i=0;i<rem;i++)await press(16);await want('phase',2);await want('remaining',0);await want('reason',1);}
 return {read,n,want,press,go,toggle,solution,partial,win,lose,advance};
}

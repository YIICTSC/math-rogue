import assert from 'node:assert/strict';
import {boards} from './crate-terrace-workshop-levels.mjs';
export {boards};
export const terraceKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const terraceSave='learning-rogue:crate-terrace-workshop:v1';
const inverse=[[0,1,2,3],[2,3,1,0],[1,0,3,2],[3,2,0,1]];
export function terraceDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-terrace-'+k);
 const n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'terrace '+k+'='+v);
 async function press(mask){
  if(tapControl)await tapControl(mask);
  else{const release=await hold(terraceKeys[mask]);try{await advance(34);}finally{await release();}}
  await advance(34);
 }
 async function route(path,turnAt=[]){
  const release=await hold('x');
  try{for(let i=0;i<path.length;i++){
    if(turnAt.includes(i)){const old=await n('rotation');await press(16);await want('rotation',(old+1)%4);}
    const world=path[i],r=await n('rotation'),before=await n('moves');
    await press(1<<inverse[r][world]);await want('moves',before+1);
   }}finally{await release();}
 }
 async function win(i=8,rotate=true){await route(boards[i].win,rotate?[2,4]:[]);await want('phase',1);assert.equal(await n('matched'),boards[i].boxes.length);}
 async function lose(i=8){await route(boards[i].loss);await want('phase',2);await want('reason',1);}
 return {read,n,want,press,route,win,lose,advance};
}

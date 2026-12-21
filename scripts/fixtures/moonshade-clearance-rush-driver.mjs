import {moonshadeRoutes} from './moonshade-clearance-hall.mjs';
export {moonshadeRoutes};
export const moonshadeKey='yard/pocket-moonshade-clearance-hall';
export const moonshadeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const moonshadeSave='learning-rogue:moonshade-clearance-hall:v1';
export function moonshadeDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-hall-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
 const held=async(k,ms=55)=>{const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(43);};
 const press=k=>held(k);
 async function play(seq){for(const k of seq)await press(k);}
 async function route(i=8){await play(moonshadeRoutes[i].solution);await want('phase',1);await want('passes',3);await want('marks',i===8||i===0||i===1?3:7);}
 async function standBlocked(){
  await press(2);await want('event',5);await want('steps',0);await want('pos',10);
  await play([32,2]);await want('arch',1);await want('pos',11);await press(32);
  await want('event',4);await want('standno',1);await want('low',1);await want('passes',0);
 }
 async function afterDenied(){
  await play([2,2]);await want('pos',13);await want('passes',1);await press(16);await want('wrong',1);await want('marks',0);
  await play([32,16]);await want('marks',1);
  await play([2,32,2,2,2,32,16]);await want('marks',3);await want('passes',3);await want('phase',1);
 }
 return {read,n,want,press,held,play,route,standBlocked,afterDenied};
}

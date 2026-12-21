import assert from 'node:assert/strict';
import {maps,proofRoutes} from './cloud-notebook-maps.mjs';
export const skyKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const skySave='learning-rogue:cloud-notebook:v1';
export function skyDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-cloud-'+k);
 const n=async k=>{const x=await attr(k);assert.match(x??'',/^-?\d+$/,'Cloud live data '+k);return +x;};
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Cloud '+k+'='+v);
 async function press(key,ms=57){const lift=await hold(key);try{await advance(ms);}finally{await lift();}await advance(50);}
 async function travel(steps){for(const k of steps){const pos=await n('pos');await press(k);await want('pos',pos+({1:-1,2:1,4:-5,8:5})[k]);}}
 async function sketch(area,mark){await travel(proofRoutes[area][mark].go);await want('pos',maps[area].clouds[mark]);await press(16);await want('carry',1);}
 async function comeBack(area,mark){await travel(proofRoutes[area][mark].back);await want('pos',5);await want('carry',1);}
 async function file(area,mark,before){
  const former=await n('logged');await sketch(area,mark);await want('logged',former);
  await comeBack(area,mark);await want('logged',former);await before?.();
  await press(16);await want('logged',former+1);await want('carry',0);
 }
 return {n,want,press,travel,sketch,comeBack,file};
}

import assert from 'node:assert/strict';
import {atlas,inputs} from './fold-atlas-circuit.mjs';
export const foldAtlasKey='yard/pocket-fold-atlas-circuit';
export const foldAtlasSave='learning-rogue:fold-atlas-circuit:v1';
export const foldAtlasKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function foldAtlasDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-fold-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real Fold Atlas '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'Fold Atlas '+k+'='+v);
 async function press(k){const lift=await hold(k);try{await advance(48);}finally{await lift();}await advance(38);}
 async function held(k,ms){const lift=await hold(k);try{await advance(ms);}finally{await lift();}await advance(38);}
 async function walk(seq){for(const c of seq)await press(inputs[c]);}
 async function route(stage=8,confirm=true){
  const area=atlas[stage];await want('room',area.home);
  await walk(area.circuit);
  await want('room',area.home);await want('cross',area.edges.length);await want('phase',0);
  if(confirm){await press(16);await want('phase',1);}
 }
 return {read,n,want,press,held,walk,route};
}

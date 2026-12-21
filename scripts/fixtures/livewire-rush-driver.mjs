import assert from 'node:assert/strict';
import {rooms} from './livewire-lantern.mjs';
export const wireSave='learning-rogue:livewire-lantern:v1';
export const wireKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function wireDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-livewire-'+k);
 const n=async k=>{const a=await read(k);assert.notEqual(a,null,'live native fixture '+k);return +a;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'livewire '+k+'='+v);
 async function press(mask){const drop=await hold(mask);try{await advance(45);}finally{await drop();}}
 async function cell(direction,to,first=false){
  const drop=await hold(direction|(first?16:0));
  try{for(let i=0;i<50;i++){if(await n('cell')===to)return;await advance(17);}assert.fail('real in-flight light never reached '+to);}
  finally{await drop();}
 }
 async function drive(room,stopAt=rooms[room].route.length){
  for(const [i,[d,c]] of rooms[room].route.slice(0,stopAt).entries())await cell(d,c,i===0);
 }
 async function wrongOrder(){
  const route=[[4,21],[4,11],[4,1],[2,2],[2,3],[2,4],[2,5],[8,15]];
  for(const [i,[d,c]] of route.entries())await cell(d,c,i===0);
  await want('progress',0);
 }
 return {n,read,want,press,cell,drive,wrongOrder};
}

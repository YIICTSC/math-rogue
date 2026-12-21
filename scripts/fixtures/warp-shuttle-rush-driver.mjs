import assert from 'node:assert/strict';
import {rooms} from './warp-shuttle-sprint.mjs';
export const warpSave='learning-rogue:warp-shuttle-sprint:v1';
export const warpKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function warpDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-warp-'+k);
 const n=async k=>{const a=await read(k);assert.notEqual(a,null,'real loom '+k);return +a;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'warp '+k+'='+v);
 async function held(mask,ms){const drop=await hold(mask);try{await advance(ms);}finally{await drop();}await advance(17);}
 async function press(mask){await held(mask,52);}
 async function align(center,span){
  for(let j=0;j<4&&await n('span')!==span;j++)await press(32);
  await want('span',span);
  for(let j=0;j<10&&await n('x')!==center;j++)await press(center<await n('x')?1:2);
  await want('x',center);
 }
 async function frame(need){
  for(let i=0;i<3;i++){
   const before=await n('frame');if(before>=need)return;
   const left=need-before;await advance(Math.max(17,(left-1)*1000/30));
   for(let j=0;j<8&&await n('frame')<need&&await n('phase')===0;j++)await advance(17);
  }
  assert(await n('frame')>=need,'reaches the actual cloth row before the needle');
 }
 async function stitch(r,i){
  const [x,w]=rooms[r].hooks[i],rate=await n('rate');await align(x,w);await want('stable',1);
  await frame(rate-22);await held(16,390);
  await want('progress',i+1);assert.equal(await n('rate'),Math.max(38,rate-9),'next cloth actually speeds up');
 }
 async function wrongWidth(r,i){
  const [x,w]=rooms[r].hooks[i];await align(x,w%3+1);await want('stable',0);
  const before=await n('stock'),rate=await n('rate');
  await frame(rate-22);await held(16,680);await want('stock',before-1);
  assert.equal(await n('progress'),i);assert(await n('rate')>=rate);
 }
 async function drive(room){for(let i=0;i<rooms[room].hooks.length;i++)await stitch(room,i);await want('phase',1);}
 return {read,n,want,press,held,align,frame,stitch,wrongWidth,drive};
}

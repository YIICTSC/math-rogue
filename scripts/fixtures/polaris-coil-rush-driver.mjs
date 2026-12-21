import assert from 'node:assert/strict';
import {rooms} from './polaris-coil-ferry.mjs';
export const coilSave='learning-rogue:polaris-coil-ferry:v1';
export const coilKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function coilDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-coil-'+k);
 const n=async k=>{const a=await read(k);assert.notEqual(a,null,'real coil '+k);return +a;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'coil '+k+'='+v);
 async function held(mask,ms){const drop=await hold(mask);try{await advance(ms);}finally{await drop();}await advance(17);}
 async function press(mask){await held(mask,51);}
 async function position(axis,target){
  const speed=axis==='x'?2:1;
  for(let i=0;i<5;i++){
   const at=await n(axis),distance=target-at;if(Math.abs(distance)<=speed)return;
   await held(axis==='x'?(distance<0?1:2):(distance<0?4:8),Math.max(35,(Math.abs(distance)/speed-.4)*1000/30));
  }
  assert(Math.abs(await n(axis)-target)<=speed,'coil '+axis+' aim');
 }
 async function drivePair(r,i){
  await want('wave',i);await want('waiting',0);const [desired]=rooms[r][i];await want('target',desired);
  if(await n('polarity')!==desired)await press(32);
  const depth=await n('mouth')-48;
  await position('y',20+depth);
  const before=await n('glider0');
  const [l,rr]=[await n('left'),await n('right')];
  const goal=async()=>Math.max(Math.abs(await n('ghost0')-(desired?rr:l)),Math.abs(await n('ghost1')-(desired?l:rr)))<=5;
  const drop=await hold(16);
  try{for(let j=0;j<39&&!await goal();j++)await advance(33);assert(await goal(),'both independent coasting projections at the paired sockets');}
  finally{await drop();}
  assert.notEqual(await n('glider0'),before,'field physically changes x on held touch or key');
  await want('progress',i+1);await want('last',3);
 }
 async function wrongPolarity(r,i){
  await want('wave',i);await want('waiting',0);
  const [desired]=rooms[r][i],before=await n('stock');
  if(await n('polarity')===desired)await press(32);
  await held(16,620);await want('stock',before-1);await want('last',0);await want('progress',i);
 }
 async function singleDock(){
  await position('x',34);
  await held(16,615);await want('stock',1);await want('last',1);await want('progress',0);
 }
 async function drive(r){for(let i=0;i<rooms[r].length;i++)await drivePair(r,i);await want('phase',1);}
 return {read,n,want,held,press,position,drivePair,wrongPolarity,singleDock,drive};
}
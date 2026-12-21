import assert from 'node:assert/strict';
import {authored,optimum,toward} from './kitten-balloon-relay.mjs';
export const balloonSave='learning-rogue:kitten-balloon-relay:v1';
export const balloonKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const balloonTrial=authored[8];
export const balloonCourts=authored.slice(0,8);
export function balloonDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-kitten-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual kitten '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'kitten '+k+'='+v);
 async function press(mask){const drop=await hold(mask);try{await advance(50);}finally{await drop();}await advance(18);}
 async function steps(mask,moves){
  const end=await n('ticks')+moves,drop=mask?await hold(mask):async()=>{};
  try{
   if(moves>1)await advance((moves-1)*1000/60);
   for(let i=0;i<7&&await n('ticks')<end&&await n('phase')===0;i++)await advance(16);
   assert.equal(await n('ticks'),end,'real balloon tick count');
  }finally{await drop();}
 }
 async function aim(x,power=0){
  for(let i=0;i<5;i++){const at=await n('player'),dist=Math.abs(at-x);if(!dist)return;await steps(toward(at,x)|power,dist);}
  assert.equal(await n('player'),x,'real bounce offset');
 }
 async function hoop(i,toss){
  const [start,target,high]=toss,mask=high?16:32;
  assert.equal(await n('hoop'),target);assert.equal(await n('high'),high);
  await aim(optimum(start,target,high).player,mask);
  const drop=await hold(mask);try{await want('cargo',i+1);}finally{await drop();}
 }
 async function court(spec,count=spec.length){for(let i=0;i<count;i++)await hoop(i,spec[i]);}
 async function wrongTrial(power){
  await aim(power?65:50);
  const drop=await hold(power?16:32);
  try{await want('returns',1);await advance(225);}finally{await drop();}
  assert.equal(await n('cargo'),0,'genuine rebound of wrong height or angle must not earn a stamp');
 }
 return {n,want,press,steps,aim,hoop,court,wrongTrial};
}

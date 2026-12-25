import assert from 'node:assert/strict';
import {nextTarget,quotas,periods,gaps} from './seed-bounce-reference.mjs';
export {quotas,periods,gaps};
export const seedBounceKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const seedBounceSave='learning-rogue:seed-bounce-rescue:v1';
const L=1,R=2,A=16,B=32;
export function seedBounceDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-seed-'+k);
 const n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'seed bounce '+k+'='+v);
 const until=async(predicate,why)=>{for(let i=0;i<360;i++){if(await predicate())return;await advance(17);}throw Error(why+' missing');};
 const seeds=async()=>((await read('seeds'))??'').split(';').filter(Boolean).map(q=>q.split(',').map(Number));
 async function press(mask){if(tapControl)await tapControl(mask);else{const release=await hold(seedBounceKeys[mask]);try{await advance(40);}finally{await release();}}await advance(70);}
 async function relay({stopWhen,observe}={}){
  let release=null,dir=0;
  try{
   for(let i=0;i<1600;i++){
    if(await n('phase')!==0||await n('mode')!==0)return;
    if(stopWhen&&await stopWhen())return;
    if(observe)await observe();
    const target=nextTarget(await seeds()),net=await n('net'),desired=net<target-2?R:net>target+2?L:0;
    if(desired!==dir){if(release)await release();release=desired?await hold(seedBounceKeys[desired]):null;dir=desired;}
    await advance(17);
   }
   assert.fail('relay did not genuinely end');
  }finally{if(release)await release();await advance(34);}
 }
 async function deliverCart(){
  await want('mode',1);const count=await n('delivered'),miss=await n('misses');
  await press(A);await want('loaded',1);await want('cargo',count);
  const rl=await hold('ArrowLeft'),rb=await hold('x');
  try{await until(async()=>await n('cartX')===12||await n('phase')!==0,'cart physically moved to shed');}
  finally{await rl();await rb();await advance(35);}
  await want('phase',0);await want('cargo',count);await want('misses',miss);
  await press(A);await want('phase',1);await want('cartDelivered',count);
 }
 async function win(){await relay();if(await n('mode')===1)await deliverCart();else await want('phase',1);}
 async function lose(){const release=await hold('ArrowLeft');try{await until(async()=>await n('phase')===2,'three real missed landings');}finally{await release();await advance(34);}await want('misses',3);await want('reason',1);}
 async function twoDrops(){const release=await hold('ArrowLeft');try{await until(async()=>await n('misses')===2||await n('phase')!==0,'two natural drops');}finally{await release();await advance(17);}await want('phase',0);await want('misses',2);}
 async function spill(){await want('mode',1);await press(A);const cargo=await n('cargo');const release=await hold('ArrowLeft');try{await until(async()=>await n('phase')===2,'shared cart third drop');}finally{await release();await advance(35);}await want('cargo',cargo-1);await want('misses',3);assert.ok(await n('roughMask')>0);}
 return {read,n,want,seeds,press,relay,deliverCart,win,lose,twoDrops,spill,advance};
}

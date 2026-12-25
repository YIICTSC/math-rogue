import assert from 'node:assert/strict';
import {fields,quotas,speeds,gaps,nextLeaf,planCapture} from './sky-harvest-reference.mjs';
export {quotas,speeds,gaps};
export const skyHarvestKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const skyHarvestSave='learning-rogue:sky-harvest:v1';
const A=16,B=32,R=2;
export function skyHarvestDriver({host,advance,hold,reach,tapControl}){
 const read=k=>host.getAttribute('data-harvest-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'sky harvest '+k+'='+v);
 const snapshot=()=>host.evaluate((el,fields)=>{
  const s=Object.fromEntries(fields.map(k=>[k,Number(el.getAttribute('data-harvest-'+k))]));
  s.leaves=(el.getAttribute('data-harvest-leaves')??'').split(';').filter(Boolean).map(q=>q.split(',').map(Number));return s;
 },fields);
 let held=new Map();
 async function clear(){for(const r of held.values())await r();held.clear();}
 async function apply(mask){
  for(const [k,r] of [...held])if(!(mask&k)){await r();held.delete(k);}
  for(const k of [1,2,16,32])if(mask&k&&!held.has(k))held.set(k,await hold(skyHarvestKeys[k]));
 }
 async function step(mask=0){
  const old=await n('age');await apply(mask);
  for(let i=0;i<8;i++){
   await advance(17);
   if(await n('age')!==old){assert.equal(await n('age'),old+1,'one physical native step');return snapshot();}
   if(await n('phase')!==0)return snapshot();
  }
  throw Error('native harvest step did not advance');
 }
 async function press(mask){
  await clear();
  if(tapControl)await tapControl(mask);
  else{const r=await hold(skyHarvestKeys[mask]);try{await advance(40);}finally{await r();}}
  await advance(70);
 }
 async function idleTo(age){await clear();while(await n('age')<age&&await n('phase')===0)await step();}
 async function collect({stopWhen,observe}={}){
  try{
   for(let i=0;i<1400;i++){
    let s=await snapshot();if(s.phase!==0)return;
    if(stopWhen&&await stopWhen(s))return;
    const target=nextLeaf(s);
    const path=target?planCapture(s,target):null;
    if(!path){s=await step(0);if(observe)await observe(s);continue;}
    for(const mask of path){
     const prev=s.caught;s=await step(mask);
     if(observe)await observe(s);
     if(s.phase||s.caught>prev||stopWhen&&await stopWhen(s))break;
    }
   }
   assert.fail('physical collection endpoint not reached');
  }finally{await clear();}
 }
 async function win(options){await collect(options);await want('phase',1);await want('caught',await n('quota'));}
 async function partial(count){const target=(await n('caught'))+count;await collect({stopWhen:s=>s.caught>=target});await want('caught',target);}
 async function lose(){
  await clear();for(let i=0;i<1200&&await n('phase')===0;i++)await step(0);
  await want('phase',2);assert.ok(await n('reason')===1||await n('reason')===2);assert.ok(await n('panelMask')<32767);
 }
 async function firstMiss(){await clear();for(let i=0;i<300&&await n('phase')===0&&await n('misses')===0;i++)await step(0);await want('misses',1);}
 async function proveBlocked(){
  await firstMiss();await want('phase',0);await want('lastDrop',9);await want('panelMask',32255);await want('hi',8);
  try{for(let i=0;i<8;i++)await step(R);await want('col',8);await want('blocked',9);}finally{await clear();}
 }
 return {read,n,want,snapshot,advance,step,press,idleTo,collect,win,partial,lose,firstMiss,proveBlocked,clear};
}

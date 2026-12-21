import assert from 'node:assert/strict';
import {scaleTrial,scaleRooms,solveCounter} from './specimen-scale-bench.mjs';
export {scaleTrial,scaleRooms};
export const scaleSave='learning-rogue:specimen-scale-bench:v1';
export const scaleKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function scaleDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-scale-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real scale '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'scale '+k+'='+v);
 async function press(mask){const up=await hold(mask);try{await advance(42);}finally{await up();}await advance(30);}
 async function drive(mask,fn,label){if(await fn())return;const up=await hold(mask);try{await reach(fn,label);}finally{await up();}}
 async function route(k,dest,count,p,m){let cur=await n(k);
  for(let i=0;i<count&&cur!==dest;i++){
   const positive=(dest-cur+count)%count<=Math.floor(count/2);cur=(cur+(positive?1:count-1))%count;
   await press(positive?p:m);await want(k,cur);
  }
  assert.equal(cur,dest);
 }
 async function place(weight,hook){
  assert(weight>=1&&weight<=3&&hook>=0&&hook<6);
  if(await n('lock'))await reach(async()=>await n('lock')===0,'released press lock');
  await route('pick',weight-1,3,8,4);await route('cursor',hook,6,2,1);await press(16);await want('slot'+(weight-1),hook);
 }
 async function measure(next){if(await n('lock'))await reach(async()=>await n('lock')===0,'fresh measurement');
  await drive(32,async()=>await n('cargo')===next,'physical low-angle stabilization');
 }
 async function misweigh(){if(await n('lock'))await reach(async()=>await n('lock')===0,'release before retry');
  const bad=await n('bad');await drive(32,async()=>await n('bad')===bad+1,'real tilt measurement rejected');
 }
 async function specimen(s,i){
  assert.equal(await n('specimen'),s[0]);assert.equal(await n('mass'),s[1]);
  const answer=solveCounter(s);for(const [j,hook] of answer.entries())if(hook>=0)await place(j+1,hook);
  await want('moment',0);await measure(i+1);
 }
 async function stage(room,count=room.length){for(let i=0;i<count;i++)await specimen(room[i],i);}
 return {n,want,press,drive,place,measure,misweigh,specimen,stage};
}

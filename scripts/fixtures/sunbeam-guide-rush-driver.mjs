import assert from 'node:assert/strict';
import {guideCourses,guideTrial,safeGuide} from './sunbeam-crossing-guide.mjs';
export {guideCourses,guideTrial};
export const guideSave='learning-rogue:sunbeam-crossing-guide:v1';
export const guideKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function guideDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-guide-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual guide '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'guide '+k+'='+v);
 async function press(mask){const up=await hold(mask);try{await advance(42);}finally{await up();}await advance(30);}
 async function pick(j){const len=await n('count');let old=await n('pick');
  for(let i=0;old!==j&&i<len;i++){const next=(old+1)%len===j?j:(old+len-1)%len;await press((old+1)%len===j?8:4);await want('pick',next);old=next;}
  assert.equal(old,j);
 }
 async function mark(j,marked){let cur=await n('mark'+j);
  for(let i=0;cur!==marked&&i<4;i++){const dir=(marked-cur+4)%4===3?1:2;cur=(cur+(dir===1?3:1))%4;await press(dir);await want('mark'+j,cur);}
  assert.equal(cur,marked);
 }
 async function clearGap(j,wantSafe){
  const lane=j%2;
  await reach(async()=>{
   const [x,d,m,held,left,grace]=await Promise.all([n('x'+lane),n('v'+lane),n('mark'+j),n('held'),n('hold'),n('grace'+j)]);
   return !grace&&safeGuide(x,d,m,held===lane?left:0)===wantSafe;
  },wantSafe?'real cart gap':'real cart approach');
 }
 async function dispatch(j,safe=true){
  await pick(j);await mark(j,await n('need'+j));await clearGap(j,safe);await press(16);
 }
 async function one(j){await dispatch(j);await want('done'+j,1);}
 async function stage(r,count=r.marks.length){for(let i=0;i<count;i++){await one(i);await want('cargo',i+1);}}
 async function collide(j=0){const old=await n('bad');await dispatch(j,false);await want('bad',old+1);}
 return {n,want,press,pick,mark,dispatch,one,stage,collide};
}

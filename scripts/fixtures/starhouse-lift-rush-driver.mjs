import assert from 'node:assert/strict';
import {liftTrial,liftRooms} from './starhouse-lift-keeper.mjs';
export {liftTrial,liftRooms};
export const liftSave='learning-rogue:starhouse-lift-keeper:v1';
export const liftKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function liftDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-lift-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual lift '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'lift '+k+'='+v);
 async function press(mask){const up=await hold(mask);try{await advance(42);}finally{await up();}await advance(30);}
 async function drive(mask,test,label){if(await test())return;const up=await hold(mask);try{
   await reach(test,label);
 }finally{await up();}}
 async function aim(x){const at=await n('head');if(at===x)return;
  const d=at<x?2:1;await drive(d,async()=>await n('head')===x,'actual overhead field at '+x);
 }
 async function slide(x){
  const at=await n('x'),y=await n('y');
  if(await n('head')!==at)await aim(at);
  if(at===x)return;
  await drive((at<x?2:1)|32,async()=>await n('x')===x,'actual lateral field to '+x);
  assert.equal(await n('y'),y,'B alone cannot lift');
 }
 async function raiseTo(y){await drive(16,async()=>await n('y')<=y,'actual sustained lift to '+y);}
 async function damage(){const old=await n('bad');await drive(16,async()=>await n('bad')>old,'actual trellis contact');}
 async function waitRecovery(){await reach(async()=>await n('recover')===0,'guard cleared');}
 async function seed(p,i){
  if(await n('busy'))await reach(async()=>await n('busy')===0,'neutral before next plant');
  assert.equal(await n('low'),p[1]);assert.equal(await n('high'),p[2]);assert.equal(await n('dock'),p[3]);
  await slide(p[1]);await raiseTo(37);assert.equal((await n('safe'))&1,1);
  await slide(p[2]);await raiseTo(23);assert.equal((await n('safe'))&3,3);
  await slide(p[3]);await drive(16,async()=>await n('cargo')===i+1,'real planter settles in cradle');
 }
 async function stage(room,count=room.length){for(let i=0;i<count;i++)await seed(room[i],i);}
 return {n,want,press,drive,aim,slide,raiseTo,damage,waitRecovery,seed,stage};
}

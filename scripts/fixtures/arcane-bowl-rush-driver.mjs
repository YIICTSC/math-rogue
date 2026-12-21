import assert from 'node:assert/strict';
import {bowlCourses,bowlTrial,openMove} from './arcane-panel-bowl.mjs';
export {bowlCourses,bowlTrial};
export const bowlSave='learning-rogue:arcane-panel-bowl:v1';
export const bowlKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function bowlDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-bowl-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual bowl '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'bowl '+k+'='+v);
 async function press(mask){const up=await hold(mask);try{await advance(42);}finally{await up();}await advance(30);}
 async function aim(lane,bend,type){
  let l=await n('lane'),b=await n('bend');
  for(let i=0;l!==lane&&i<4;i++){const dir=(lane-l+4)%4===3?1:2;l=(l+(dir===1?3:1))%4;await press(dir);await want('lane',l);}
  for(let i=0;b!==bend&&i<3;i++){const key=bend>b?8:4;b+=key===8?1:-1;await press(key);await want('bend',b);}
  if(await n('disc')!==type){await press(32);await want('disc',type);}
  assert.equal(l,lane);assert.equal(b,bend);
 }
 async function fire(){await press(16);await want('travel',0);return n('contact');}
 async function foul(lane=1,bend=1,type=1){const bad=await n('fault');await aim(lane,bend,type);await fire();await want('fault',bad+1);}
 async function stage(course,count=course.goal){
  for(let i=0;i<count;i++){const flat=await n('flat'),m=openMove(course,flat);
   await aim(m.lane,m.bend,m.type);assert.equal(await fire(),m.i);await want('flat',flat|(1<<m.i));await want('cargo',i+1);
  }
 }
 async function proveGate(){
  await aim(1,1,1);assert.equal(await fire(),0,'rear physical line is stopped by the front ring');await want('flat',0);await want('fault',1);
  await aim(1,1,0);assert.equal(await fire(),0);await want('flat',1);await want('cargo',1);
  await aim(1,1,1);assert.equal(await fire(),4,'the same curl really reached the rear');await want('flat',17);await want('cargo',2);
 }
 return {n,want,press,aim,fire,stage,foul,proveGate};
}

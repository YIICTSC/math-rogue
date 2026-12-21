import assert from 'node:assert/strict';
import {courses} from './chalk-drift-relay.mjs';
export const chalkSave='learning-rogue:chalk-drift-relay:v1';
export const chalkKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function chalkDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-chalk-'+k);
 const n=async k=>{const a=await read(k);assert.notEqual(a,null,'real chalk '+k);return +a;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'chalk '+k+'='+v);
 async function held(mask,ms){const drop=await hold(mask);try{await advance(ms);}finally{await drop();}await advance(34);}
 async function press(mask){await held(mask,51);}
 async function prep(r,i){
  await want('gate',i);await want('waiting',0);
  const [_,d,y]=courses[r][i];await want('direction',d);await want('goal-y',y);
  await held(16,860);await want('gate-in',17);
  const turn=d>0?8:4,back=d>0?4:8;
  const drop=await hold(turn);try{await want('gate-in',9);}finally{await drop();}
  return {d,back};
 }
 async function crossing(r,i,lateLift=false,beforeFlag){
  const {d,back}=await prep(r,i);
  const turn=await hold(back|32);try{
   await want('gate-in',1);assert((await n('vel'))*d>=10);assert((await n('head'))*d<=-2);assert((await n('trail'))>=4);
   await beforeFlag?.();
  }finally{await turn();}
  const cross=await hold(back|(lateLift?0:32));try{await want('gate-in',0);await want('report',lateLift?2:3);}finally{await cross();}
  await want('last-band',1);assert((await n('last-vel'))*d>=10);assert((await n('last-head'))*d<=-2);
  await want('progress',i+(lateLift?0:1));
  if(lateLift)await want('last-trail',0);else assert((await n('last-trail'))>=4);
 }
 async function drive(r){for(let i=0;i<courses[r].length;i++)await crossing(r,i);await want('phase',1);}
 return {read,n,want,held,press,prep,crossing,drive};
}
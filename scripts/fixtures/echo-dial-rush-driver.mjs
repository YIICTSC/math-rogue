import assert from 'node:assert/strict';
import {rooms} from './echo-dial-receiver.mjs';
export const echoSave='learning-rogue:echo-dial-receiver:v1';
export const echoKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function echoDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-echo-'+k);
 const n=async k=>{const a=await read(k);assert.notEqual(a,null,'real echo '+k);return +a;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'echo '+k+'='+v);
 async function held(mask,ms){const drop=await hold(mask);try{await advance(ms);}finally{await drop();}await advance(44);}
 async function press(mask){await held(mask,47);}
 async function tune(goal){
  for(let i=0;i<8&&await n('freq')!==goal;i++){
   const f=await n('freq'),gap=goal-f,dir=gap<0?1:2;
   await press(dir|(Math.abs(gap)<3?16:0));
  }
  await want('freq',goal);
 }
 async function align(){
  for(let i=0;i<8;i++){
   const f=await n('drift');if(Math.abs(f)<=4)return;
   const dir=f>0?4:8;
   if(Math.abs(f)>14)await held(dir,Math.max(34,Math.floor(Math.abs(f)/8)*32-6));
   else await held(dir|16,Math.max(34,(Math.abs(f)-1)*33));
  }
  await want('coherent',1);
 }
 async function prepare(r,i){
  await want('station',i);await want('waiting',0);
  const [goal]=rooms[r][i];await want('goal',goal);await tune(goal);await align();await want('coherent',1);
 }
 async function capture(r,i){
  await prepare(r,i);
  const drop=await hold(32);
  try{for(let j=0;j<63&&await n('progress')===i;j++)await advance(33);await want('progress',i+1);}
  finally{await drop();}
  await advance(44);
 }
 async function freqOnly(r,i){
  await prepare(r,i);
  for(let j=0;j<3&&Math.abs(await n('drift'))<=10;j++)await press((await n('drift'))<0?4:8);
  assert(Math.abs(await n('drift'))>10);
  const stock=await n('stock');await held(32,1210);await want('stock',stock-1);await want('progress',i);await want('cycles',0);await want('freq',rooms[r][i][0]);
 }
 async function drive(r){for(let i=0;i<rooms[r].length;i++)await capture(r,i);await want('phase',1);}
 return {read,n,want,held,press,tune,align,prepare,capture,freqOnly,drive};
}
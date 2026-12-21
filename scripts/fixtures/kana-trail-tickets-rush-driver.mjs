import assert from 'node:assert/strict';
import {Trail} from './kana-trail-tickets.mjs';
export const trailKey='lab/pocket-kana-trail-tickets';
export const trailSave='learning-rogue:kana-trail-tickets:v1';
export const trailKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function trailDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-trail-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual trail '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await read(k)===String(value),'trail '+k+'='+value);
 async function press(k,ms=40){const release=await hold(k);try{await advance(ms);}finally{await release();}await advance(67);}
 async function aim({x,y,axis}){
  if(await n('axis')!==axis){await press(32);await want('axis',axis);}
  const move=async (f,g,negative,positive)=>{let a=await n(f);while(a!==g){const d=g>a?1:-1;a+=d;await press(d<0?negative:positive);await want(f,a);}};
  await move('x',x,1,2);await move('y',y,4,8);
 }
 async function stamp(c){await aim(c);await press(16);}
 async function solve(room=-1){
  const stages=room<0?Trail.short:Trail.full[room];
  for(const [i,c] of stages.entries()){await want('index',i);await stamp(c);await want('sent',i+1);}
  await want('phase',1);
 }
 return {read,n,want,press,aim,stamp,solve};
}

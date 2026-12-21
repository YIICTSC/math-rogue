import assert from 'node:assert/strict';
import {plan,safe} from './starlit-parcel-deck.mjs';
export const parcelSave='learning-rogue:starlit-parcel-deck:v1';
export const parcelKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function parcelDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-starlit-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual starlit '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'starlit '+k+'='+v);
 async function press(mask){const drop=await hold(mask);try{await advance(50);}finally{await drop();}await advance(18);}
 async function steps(mask,moves){
  const end=await n('ticks')+moves,drop=mask?await hold(mask):async()=>{};
  try{
   if(moves>1)await advance((moves-1)*1000/30);
   for(let i=0;i<7&&await n('ticks')<end&&await n('phase')===0;i++)await advance(16);
   assert.equal(await n('ticks'),end,'real parcel station tick');
  }finally{await drop();}
 }
 async function drive(room,atFirst=false){
  assert.equal(await n('x'),8);assert.equal(await n('y'),room.start);
  let a=plan(room,await n('ticks'));
  if(atFirst){let x=8;a=a.slice(0,a.findIndex(k=>{if(k===2)x++;return x>=47;})+1);}
  for(let i=0;i<a.length;){let j=i+1;while(j<a.length&&a[j]===a[i])j++;await steps(a[i],j-i);i=j;}
 }
 async function impact(room){
  await steps(2,15);await want('x',23);const start=await n('ticks');
  let delay=-1;
  for(let dt=0;dt<170&&delay<0;dt++)for(let dx=1;dx<16;dx++){
   if(!safe(room,23+dx,room.start,start+dt+dx)||!safe(room,22+dx,room.start,start+dt+dx)){delay=dt;break;}
  }
  assert(delay>=0,'a real moving cart can obstruct the first lane');
  if(delay)await steps(0,delay);
  const drop=await hold(2);try{await want('phase',2);}finally{await drop();}
 }
 return {n,want,press,steps,drive,impact};
}

import assert from 'node:assert/strict';
import {halls,band} from './prism-imprint-hall.mjs';
export const prismHallKey='yard/pocket-prism-imprint-hall';
export const prismHallSave='learning-rogue:prism-imprint-hall:v1';
export const prismHallKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export function prismHallDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-prism-hall-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'real Prism Hall '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'Prism Hall '+k+'='+v);
 async function press(k){const drop=await hold(k);try{await advance(48);}finally{await drop();}await advance(38);}
 async function frames(mask,count){
  const end=await n('ticks')+count,drop=mask?await hold(mask):async()=>{};
  try{
   if(count>1)await advance((count-1)*1000/30);
   for(let i=0;i<7&&await n('ticks')<end&&await n('phase')===0;i++)await advance(16);
   assert.equal(await n('ticks'),end,'exact real Prism Hall tick count');
  }finally{await drop();}
 }
 async function lane(wantLane){
  let l=await n('lane');
  while(l!==wantLane){await press(l<wantLane?8:4);l+=l<wantLane?1:-1;await want('lane',l);}
 }
 async function walk(goal){const x=await n('x');assert.equal((goal-x)%2||0,0);if(goal!==x)await frames(goal>x?2:1,Math.abs(goal-x)/2);}
 async function align(g){
  for(let i=0;i<8;i++){
   const t=await n('ticks'),p=await n('polarity');
   if(band(g,t+1)===p&&band(g,t+6)===p)return;
   if(band(g,t+1)!==p&&band(g,t+10)!==p)await press(32);
   else await frames(0,6);
  }
  throw Error('could not get a stable matching ray');
 }
 async function gate(course,j,kind='print'){
  const g=halls[course].g[j];await walk(g.x-4);await lane(kind==='gap'?g.gap:g.lane);
  if(kind!=='gap')await align(g);await walk(g.x+6);
  if(kind==='print'){assert((await n('charge')&(1<<j))!==0);await press(16);assert((await n('marks')&(1<<j))!==0);}
  else if(kind==='gap'){assert((await n('charge')&(1<<j))===0);await press(16);}
 }
 async function route(course,kind='print'){
  for(const [i] of halls[course].g.entries())await gate(course,i,kind);
  await walk(117);
  if(kind==='print')await want('phase',1);
  else await want('phase',0);
 }
 async function wrongFirst(course=8,count=1){
  const g=halls[course].g[0];await walk(g.x-2);await lane(g.lane);
  for(let j=0;j<count;j++){
   if(j)await frames(0,12);
   for(let i=0;i<7;i++){
    const t=await n('ticks'),p=await n('polarity');
    if(band(g,t+1)!==p&&band(g,t+2)!==p)break;
    if(band(g,t+1)===p&&band(g,t+5)===p)await press(32);else await frames(0,3);
   }
   await frames(2,1);await want('faults',j+1);
  }
 }
 return {read,n,want,press,frames,walk,lane,align,gate,route,wrongFirst};
}

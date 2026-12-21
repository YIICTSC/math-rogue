import assert from 'node:assert/strict';
export const dawnSave='learning-rogue:dawn-gear-courier:v1';
export function dawnDriver({host,hold,advance,reach}){
 const attr=k=>host.getAttribute('data-dawn-'+k);
 const want=(k,goal)=>reach(async()=>await attr(k)===String(goal),'Dawn '+k+'='+goal);
 async function n(k){
  const r=await attr(k);assert(r!==null&&/^-?\d+$/.test(r),'real Dawn state '+k);return Number(r);
 }
 async function press(mask,ms=53,rest=41){
  const release=await hold(mask);
  try{await advance(ms);}finally{await release();}
  if(rest)await advance(rest);
 }
 async function aim({badLane=false,badGear=false}={}){
  const target=await n('gate-lane'),gear=await n('gate-gear'),lane=badLane?(target+1)%3:target,wanted=badGear?(gear===1?2:gear-1):gear;
  let here=await n('lane');
  while(here!==lane){const direction=lane>here?1:-1;await press(direction>0?2:1);here+=direction;await want('lane',here);}
  let box=await n('gear');
  while(box!==wanted){const direction=wanted>box?1:-1;await press(direction>0?4:8);box+=direction;await want('gear',box);}
  assert.equal(await n('phase'),0,'input has not delivered before the checkpoint');
 }
 async function enter(options={}){
  await aim(options);const count=await n('good');
  const release=await hold(16);
  try{for(let i=0;i<95&&(await n('good'))===count&&(await n('phase'))===0;i++)await advance(116);}
  finally{await release();}
  await advance(46);
  if(options.badLane||options.badGear){
   await want('phase',2);await want('good',count);
   assert((await n('mistake'))&(options.badLane?1:2));
  }else{
   await want('good',count+1);const refill=await n('refill');
   assert(refill>0&&refill<=90,'a real delivery refunds energy within its cap');
   assert(await n('power')<=await n('capacity'),'energy never overflows');
  }
 }
 return {attr,n,want,press,aim,enter,advance};
}

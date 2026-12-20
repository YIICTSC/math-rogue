import assert from 'node:assert/strict';

// Only real control and the cabinet's public display state are used. No
// engine/storage writes and no injected coordinates or scenery.
export function puddleParkDriver({host,reach,hold,tick}){
 const attr=k=>host.getAttribute('data-park-'+k);
 const want=(k,val)=>reach(async()=>await host.count()>0&&await attr(k)===String(val),'Puddle Park '+k+'='+val);
 const get=async k=>Number(await attr(k));
 const observe=()=>host.evaluate(el=>{
  const a=el.dataset;
  return {items:(a.parkItems??'').split(';').filter(Boolean).map(x=>x.split(',').map(Number)),
   x:+a.parkX,y:+a.parkY,tick:+a.parkTick,phase:+a.parkPhase,clean:+a.parkClean,steps:+a.parkSteps,qualify:+a.parkQualified,pending:+a.parkPending};
 });
 const pulse=async(mask,ms=80)=>{
  if(!mask){await tick(ms);return;}
  const end=await hold(mask);await tick(ms);await end();await tick(38);
 };
 async function guide({until=s=>s.phase!==0,max=240}={}){
  for(let i=0;i<max;i++){
   const f=await observe();
   if(until(f))return f;
   if(f.phase)throw Error('Puddle Park ended before the goal '+JSON.stringify(f));
   const distance=([x,y])=>Math.max(Math.abs(x-f.x),Math.abs(y-f.y));
   const target=f.items.sort((a,b)=>distance(a)-distance(b))[0];
   if(!target){await pulse(0,90);continue;}
   const [x,y]=target, dx=x-f.x,dy=y-f.y;
   const mask=(dx<-2?1:dx>2?2:0)|(dy<-2?4:dy>2?8:0);
   await pulse(mask,90);
  }
  throw Error('Puddle Park actual directional drive did not reach the goal');
 }
 async function win(){
  const f=await guide();assert.equal(f.phase,1,'clean count and genuine full clock win');
  assert(f.qualify&&f.clean>0&&f.steps>0);return f;
 }
 return {attr,want,get,observe,pulse,guide,win};
}

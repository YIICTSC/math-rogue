import assert from 'node:assert/strict';

// Only real control and the cabinet's public display state are used. No
// engine/storage writes and no injected coordinates or scenery.
export function puddleParkDriver({host,reach,hold,tick}){
 const attr=k=>host.getAttribute('data-park-'+k);
 const want=(k,val)=>reach(async()=>await host.count()>0&&await attr(k)===String(val),'Puddle Park '+k+'='+val);
 const get=async k=>{
  const field=await attr(k);
  assert(typeof field==='string'&&/^-?\d+$/.test(field),'Puddle Park expected readable number '+k);
  const value=Number(field);assert(Number.isSafeInteger(value),'Puddle Park invalid number '+k);return value;
 };
 async function observe(){
  if(!await host.count())return null;
  return host.evaluate(el=>{
   const a=el.dataset;
   if(a.parkReady!=='true'||a.parkScene!=='yard'||typeof a.parkItems!=='string')return null;
   const fields=['X','Y','Tick','Phase','Clean','Steps','Qualified','Pending','Goal','Limit','Score'].map(name=>a['park'+name]);
   if(fields.some(value=>typeof value!=='string'||!/^-?\d+$/.test(value)))return null;
   const [x,y,tick,phase,clean,steps,qualify,pending,goal,limit,score]=fields.map(Number);
   if(![x,y,tick,phase,clean,steps,qualify,pending,goal,limit,score].every(Number.isSafeInteger)||
    x<0||x>=128||y<0||y>=64||phase<0||phase>3||tick<0||tick>limit||limit<=0||goal<=0||qualify<0||qualify>1||clean<0||steps<0||pending<0)return null;
   return {items:a.parkItems.split(';').filter(Boolean).map(row=>row.split(',').map(Number)),
    x,y,tick,phase,clean,steps,qualify,pending,goal,limit,score};
  });
 }
 const pulse=async(mask,ms=80)=>{
  if(!mask){await tick(ms);return;}
  const end=await hold(mask);await tick(ms);await end();await tick(38);
 };
 async function guide({until=s=>s.phase!==0,max=240}={}){
  for(let i=0;i<max;i++){
   let f;
   await reach(async()=>{f=await observe();return f!==null;},'coherent rendered Puddle Park phase and controls');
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
  assert.equal(f.tick,f.limit,'final real WASM clock reached its native duration');
  assert(f.qualify===1&&f.clean>=f.goal&&f.steps>0&&f.score>0,'actual pickups, movement, score and qualification');return f;
 }
 return {attr,want,get,observe,pulse,guide,win};
}

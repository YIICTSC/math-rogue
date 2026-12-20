import assert from 'node:assert/strict';
import {end,plan,route} from './catacomb-archive-route.mjs';

export function catacombDriver({host,hold,reach}){
 const field=key=>host.getAttribute('data-archive-'+key);
 const num=async key=>{const v=await field(key);assert.notEqual(v,null,'live fossil registry field '+key);return Number(v);};
 const expect=(key,value)=>reach(async()=>await field(key)===String(value),'real archive '+key+'='+value);
 const pos=async()=>[await num('x'),await num('y')];
 // The museum rules sample at 30Hz. Actual hardware events are held and
 // released against the cabinet tick; page-clock milliseconds alone can
 // skip neutral input at this render rate (especially consecutive arrows).
 async function press(mask){
  await expect('phase',0);const before=await num('tick');
  const release=await hold(mask);
  try{
   await reach(async()=>await field('phase')!=='0'||await num('tick')>=before+2,'observed pressed archive ticks '+mask);
  }finally{await release();}
  if(await field('phase')==='0'){
   const after=await num('tick');
   await reach(async()=>await field('phase')!=='0'||await num('tick')>=after+2,'observed neutral archive ticks after '+mask);
  }
 }
 const map=async()=>(await field('grid')).split('/');
 const remaining=async()=>(await field('finds')).split(';').map(r=>r.split(':').map(Number)).filter(f=>!f[3]);
 async function walk(target){
  const b=await map(),steps=route(b,await pos(),target);assert(steps,'connected archive route');
  for(const step of steps){
   const before=await pos(),previous=await num('steps');
   await press(step.dir);
   const landed=await pos(), moved=await num('steps');
   assert.deepEqual(landed,[step.x,step.y],JSON.stringify({before,want:[step.x,step.y],landed,previous,moved,input:step.dir,phase:await field('phase'),map:await field('map'),level:await field('level')}));
   assert.equal(moved,previous+1,'one actual directional step was sampled, not old input');
  }
  assert.deepEqual(await pos(),target.slice(0,2));
 }
 async function dig(target){
  const actual=target??plan(await map(),await pos(),await remaining()).order[0];assert(actual);
  await walk(actual);assert((await num('clue'))>0);
  const prior=await num('taken');await press(16);await expect('taken',prior+1);
  assert((await num('attempts'))>=prior+1);
 }
 async function survey(){
  const x=await pos(),taken=await num('taken');await press(32);await expect('map',1);
  await press(2);assert.deepEqual(await pos(),x,'survey should not move the cursor on the real map');
  await press(32);await expect('map',0);assert.equal(await num('taken'),taken);
 }
 async function dry(){
  const prior=await num('misses');assert.equal(await num('clue'),0);
  await press(16);await expect('misses',prior+1);
 }
 async function win(){
  const b=await map(),p=await pos(),left=await remaining();
  for(const f of plan(b,p,left).order)await dig(f);
  await walk(end);await expect('phase',1);assert((await num('score'))>0);
 }
 return {field,num,expect,pos,walk,dig,survey,dry,win,end};
}

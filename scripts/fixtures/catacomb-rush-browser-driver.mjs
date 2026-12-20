import assert from 'node:assert/strict';
import {end,plan,route} from './catacomb-archive-route.mjs';

export function catacombDriver({host,tap,reach}){
 const field=key=>host.getAttribute('data-archive-'+key);
 const num=async key=>{const v=await field(key);assert.notEqual(v,null,'live fossil registry field '+key);return Number(v);};
 const expect=(key,value)=>reach(async()=>await field(key)===String(value),'real archive '+key+'='+value);
 const pos=async()=>[await num('x'),await num('y')];
 const map=async()=>(await field('grid')).split('/');
 const remaining=async()=>(await field('finds')).split(';').map(r=>r.split(':').map(Number)).filter(f=>!f[3]);
 async function walk(target){
  const b=await map(),steps=route(b,await pos(),target);assert(steps,'connected archive route');
  for(const step of steps){
   await tap(step.dir,55);await expect('x',step.x);await expect('y',step.y);
  }
  assert.deepEqual(await pos(),target.slice(0,2));
 }
 async function dig(target){
  const actual=target??plan(await map(),await pos(),await remaining()).order[0];assert(actual);
  await walk(actual);assert((await num('clue'))>0);
  const prior=await num('taken');await tap(16,55);await expect('taken',prior+1);
  assert((await num('attempts'))>=prior+1);
 }
 async function survey(){
  const x=await pos(),taken=await num('taken');await tap(32,55);await expect('map',1);
  await tap(2,55);assert.deepEqual(await pos(),x,'survey should not move the cursor on the real map');
  await tap(32,55);await expect('map',0);assert.equal(await num('taken'),taken);
 }
 async function dry(){
  const prior=await num('misses');assert.equal(await num('clue'),0);
  await tap(16,55);await expect('misses',prior+1);
 }
 async function win(){
  const b=await map(),p=await pos(),left=await remaining();
  for(const f of plan(b,p,left).order)await dig(f);
  await walk(end);await expect('phase',1);assert((await num('score'))>0);
 }
 return {field,num,expect,pos,walk,dig,survey,dry,win,end};
}

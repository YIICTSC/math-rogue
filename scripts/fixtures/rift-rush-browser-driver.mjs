import assert from 'node:assert/strict';
import {route,startCell,center,diffAngle} from './rift-glowlane-route.mjs';

export function glowlaneDriver({page,host,tap,hold,reach}){
 const field=key=>host.getAttribute('data-rift-'+key);
 const get=async key=>{const s=await field(key);assert.notEqual(s,null,'live native Rift field '+key);return Number(s);};
 const expect=(key,value)=>reach(async()=>await field(key)===String(value),key+'='+value);
 async function step(mask,n){
  const before=await get('tick');
  const release=await hold(mask);
  try {
   await reach(async()=>await get('tick')>=before+n||await field('phase')!=='0','Rift input '+mask+' for '+n+' sampled frames');
  } finally {await release();}
  await page.clock.runFor(35);
 }
 const position=async()=>startCell(await get('x'),await get('y'));
 async function point(yaw){
  for(let i=0;i<5;i++){
   const delta=diffAngle(await get('angle'),yaw);if(!delta)return;
   await step(delta>0?2:1,Math.abs(delta));
  }
  assert.equal(await get('angle'),yaw);
 }
 const board=async()=>(await field('grid')).split('/');
 const relays=async()=>(await field('lamps')).split(';').map(row=>row.split(':').map(Number));
 async function walk(e){
  await point(e.yaw);const target=center(e.to[e.axis==='x'?0:1]);
  for(let i=0;i<50;i++){
   if(await field('phase')==='1')return;
   const delta=(target-await get(e.axis))*e.dir;
   if(Math.abs(delta)<=32){await page.clock.runFor(135);if(Math.abs(target-await get(e.axis))<=42)return;}
   else await step(delta>0?4:8,Math.max(1,Math.min(12,Math.ceil(Math.abs(delta)/24))));
  }
  throw Error('Could not navigate '+JSON.stringify(e)+' from '+JSON.stringify(await position()));
 }
 async function lamp(index){
  const targets=await relays();const hops=route(await board(),await position(),targets[index]);assert(hops.length>0);
  for(const h of hops.slice(0,-1))await walk(h);
  await point(hops.at(-1).yaw);await expect('target',index);
  const done=await get('lit'),pulses=await get('pulses');await step(16,5);
  assert.equal(await get('lit'),done+1,'actual A scan lights one reachable relay');
  assert.equal(await get('pulses'),pulses+1,'one fresh scan despite holding A');
 }
 async function exit(){
  for(const e of route(await board(),await position(),[await get('exit-x'),await get('exit-y')]))await walk(e);
 }
 async function win(from=0){
  const targets=await relays();for(let i=from;i<targets.length;i++)await lamp(i);
  await exit();await expect('phase',1);
 }
 async function demonstrate(){
  const yaw=await get('angle'),y=await get('y'),x=await get('x'),slides=await get('steps');
  await step(32|2,6);
  assert.equal(await get('angle'),yaw,'actual B-right strafe retains aim');
  assert((await get('steps'))>slides);assert(Math.abs((await get('x'))-x)+Math.abs((await get('y'))-y)>15);
  await step(32|1,6);assert.equal(await get('angle'),yaw);
  const turns=await get('turns');
  await step(2,5);assert.notEqual(await get('angle'),yaw);assert((await get('turns'))>turns,'ordinary right turns');
  await point(yaw);await page.clock.runFor(220);
 }
 return {field,get,expect,step,point,lamp,exit,win,demonstrate};
}

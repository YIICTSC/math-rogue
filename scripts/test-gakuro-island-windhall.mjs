import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-windhall-'));
try{
 const out=await build({stdin:{contents:['engine','islandWindHallData','islandWindHallActions','islandPathHistory'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
 const file=join(dir,'test.mjs');await writeFile(file,out.outputFiles[0].contents);const m=await import(pathToFileURL(file).href);
 const id=p=>p.x+','+p.z,clock=new Date(2026,11,5,11).valueOf(),front={x:4,z:2};
 const reload=s=>m.readIslandSave(m.writeIslandSave(s));
 const flood=(w,start)=>{
  const todo=[start],seen=new Set([id(start)]);
  for(const p of todo)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const q={x:p.x+dx,z:p.z+dz};if(!seen.has(id(q))&&m.canWalk(w,q)){seen.add(id(q));todo.push(q);}
  }
  return seen;
 };
 let count=0;
 for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:80},(_,i)=>'wind-hall-'+i)]){
  const s=m.createIsland({seed,mode:'real',name:'Wind Hall',playerName:'test'},clock);
  const w=m.getIslandForState(s),door=m.islandFacilityDoor(w,m.WIND_HALL),prior=m.getIslandForState({...s,windHallSite:'deferred'});
  assert(door&&m.canWalk(w,door));assert(flood(w,w.spawn).has(id(door)));assert.equal(w.entities.filter(e=>e.kind==='facility').length,18);
  assert.deepEqual(w.tiles,prior.tiles);assert.deepEqual(w.entities.filter(e=>e.id!==m.WIND_HALL),prior.entities);
  assert.equal(m.islandFacilityAt(w,door),m.WIND_HALL);
  assert.deepEqual(m.getIsland(seed).entities,w.entities);
  const hall=w.entities.find(e=>e.id===m.WIND_HALL),onOldLot={...s,position:{x:hall.x,z:hall.z}},alternate=reload(onOldLot);
  assert(alternate);assert.deepEqual(alternate.position,onOldLot.position);assert.notEqual(alternate.windHallSite,undefined);
  assert.notEqual(id(m.islandFacilityDoor(m.getIslandForState(alternate),m.WIND_HALL)),id(door));
  assert.deepEqual(reload(s).position,s.position);
  const target={...s,position:door,coins:22,energy:14};
  const p=m.WIND_PROGRAMS.breeze.notes;
  assert.equal(m.finishWindProgram(s,front,'breeze',p).code,'unavailable');
  assert.equal(m.finishWindProgram(target,m.WIND_ENTRY,'breeze',p).code,'far');
  assert.equal(m.finishWindProgram(target,front,'breeze',[2,1,0]).code,'sequence');
  const actual=m.getConditions(target);
  const closed={...target,clockMinutes:target.clockMinutes+((21-actual.hour+24)%24)*60};
  assert.equal(m.finishWindProgram(closed,front,'breeze',p).code,'closed');
  let latest=target;
  for(const program of m.WIND_PROGRAM_IDS){
   const result=m.finishWindProgram(latest,front,program,m.WIND_PROGRAMS[program].notes);
   assert.equal(result.code,'recorded');
   const serialized=reload(result.next);assert(serialized);
   assert.equal(m.finishWindProgram(serialized,front,program,m.WIND_PROGRAMS[program].notes).code,'replay');
   latest=serialized;
  }
  assert.deepEqual(latest.windHall,{version:1,programs:m.WIND_PROGRAM_IDS});
  assert.strictEqual(latest.coins,22);assert.strictEqual(latest.energy,14);assert.deepEqual(latest.inventory,target.inventory);assert.deepEqual(latest.position,door);
  count++;
 }
 const choice=m.createIsland({seed:'ribbon-river',mode:'real',name:'Original',playerName:'test'},clock);
 const center=m.getIslandForState(choice),axis=center.civicCauseway.at(-1).z;
 const authored=Object.fromEntries(Object.values(m.WIND_HALL_SITES).map(([dx,dz])=>[id({x:center.width-16+dx,z:axis+dz}),'stone']));
 const deferred=reload({...choice,customPaths:authored});
 assert(deferred&&deferred.windHallSite==='deferred');assert.deepEqual(deferred.customPaths,authored);assert(!m.islandFacilityDoor(m.getIslandForState(deferred),m.WIND_HALL));
 const host=center.entities.find(e=>e.kind==='hall'),unlocked={...deferred,customPaths:{},position:center.tiles.find(p=>m.canWalk(center,p)&&Math.abs(p.x-host.x)+Math.abs(p.z-host.z)===1)};
 assert(m.availableWindHallInstallation(unlocked));
 console.log('PASS',count,'reachable buildings / protected old positions, three original sequences, clock/position/duplicate failures, and v1 reload.');
}finally{await rm(dir,{recursive:true,force:true});}

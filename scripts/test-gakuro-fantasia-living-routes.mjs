import assert from 'node:assert/strict';
import {build} from 'esbuild';

const entry=['fantasiaEngine','fantasiaLivingWorld','fantasiaLivingRoutes']
  .map(m=>"export * from './src/mini-games/gakuro-fantasia/"+m+"'").join(';');
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const {livingPoses,nearestResident,initialLivingWorld,fantasiaBlocked,terrainHeight,fantasiaLocation,advanceFantasia,createFantasiaMotion}
  =await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const world=initialLivingWorld(),player={x:-2,z:16.2,yaw:0};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let prev=livingPoses(world,0,player);
const visited=new Set();
for(let tick=1;tick<=14400;tick++){
  const actors=livingPoses(world,tick/10,player);
  assert.equal(actors.length,3);
  for(const [i,p] of actors.entries()){
    assert.equal(fantasiaBlocked(p.x,p.z,terrainHeight(p.x,p.z),.45),false,p.id+' walked through scenery');
    assert.ok(Number.isFinite(p.yaw));
    assert.ok(distance(p,prev[i])<.11,p.id+' jumped at a shift boundary');
    for(let j=0;j<i;j++)assert.ok(distance(p,actors[j])>.74,'overlapping residents');
    visited.add(fantasiaLocation(p.x,p.z));
  }
  prev=actors;
}
assert.ok(['village','woods','ridge'].every(v=>visited.has(v)));
assert.deepEqual(prev,livingPoses(world,0,player));
const day=livingPoses(world,610,player);
assert.equal(nearestResident(day,player).id,'sora');
assert.equal(nearestResident(day,player).available,true);
assert.equal(nearestResident(day,player,1),null);
assert.equal(nearestResident(day,{x:-7,z:7},25),null,'cannot speak through the inn');
assert.equal(nearestResident(day,player,Infinity),null);
assert.deepEqual(day,livingPoses(world,610+1440,player));
assert.deepEqual(day,livingPoses(world,610-1440,player));
// Follow a player along the inn facade and through a turn, using actual walking collisions.
const p=createFantasiaMotion({x:-7,z:13.5,yaw:0,pitch:0});
for(let step=0;step<140;step++){
  p.yaw=step*.05;
  advanceFantasia(p,.4,.6,false,.025);
  const party=livingPoses({...world,follower:'sora'},610+step/10,p);
  const companion=party.find(a=>a.task==='follow');
  assert.equal(companion.id,'sora');
  assert.ok(distance(p,companion)>.5&&distance(p,companion)<1.7);
  assert.equal(fantasiaBlocked(companion.x,companion.z,terrainHeight(companion.x,companion.z)),false);
}
console.log('PASS 3 residents, 14,400 daily samples, continuous walkable routes, local interaction and follow');

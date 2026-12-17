import assert from 'node:assert/strict';
import {build} from 'esbuild';
const entry=['fantasiaEngine','fantasiaAtlas','fantasiaFieldEncounters','fantasiaRuinEncounter']
 .map(m=>"export * from './src/mini-games/gakuro-fantasia/"+m+"'").join(';');
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const {
 ATLAS_MARKERS,RUIN_ENCOUNTER_POINT,FIELD_ENCOUNTERS:sites,nearestFieldEncounter:near,
 fantasiaBlocked,terrainHeight,fantasiaLocation,createFantasiaMotion,advanceFantasia,
}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

assert.deepEqual(sites.map(m=>m.id),['briar','mist','slate','ember']);
for(const {x,z} of [...ATLAS_MARKERS,RUIN_ENCOUNTER_POINT])assert.equal(near(x,z),null);
for(const e of sites){
 const {x,z,id}=e;
 assert.notEqual(fantasiaLocation(x,z),'village');
 assert.equal(fantasiaBlocked(x,z,terrainHeight(x,z),1),false);
 assert.equal(near(x,z),e);
 assert.equal(near(x,z,[id]),null);
 assert.equal(near(x,z+5),e);
 assert.equal(near(x,z+5.01),null);
 assert.equal(near(x,z,[],0),e);
 assert.equal(near(x,z,[],NaN),null);
 assert.equal(near(Infinity,z),null);
 // A player must be able to walk into every encounter from outside its radius,
 // using the real collision and height integration, not just a seeded save.
 const p=createFantasiaMotion();
 const queue=[[p.x,p.z]],visited=new Set();
 let reached=false;
 for(const [a,b] of queue){
  if(a===x&&b===z){reached=true;break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const key=(a+dx)+','+(b+dz);
   if(visited.has(key))continue;
   const s={...p,x:a,z:b,y:terrainHeight(a,b)};
   for(let i=0;i<4;i++)advanceFantasia(s,dx,-dz,false,.25/5.35);
   if(Math.hypot(s.x-a-dx,s.z-b-dz)<.00001){
    visited.add(key);queue.push([a+dx,b+dz]);
   }
  }
 }
 assert.ok(reached,id);
}
console.log('Field encounters: all four reachable on foot, clear of atlas arrivals and legacy gate.');

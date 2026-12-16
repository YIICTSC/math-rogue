import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const out=await build({stdin:{contents:["islandFacilityArchitecture","islandFacilityVisual","islandSceneModels","islandDistrictLayout"].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const ids=Object.keys(m.ISLAND_FACILITY_VISUAL).sort();assert.deepEqual(ids,[...m.ISLAND_FACILITY_IDS].sort());assert.deepEqual(Object.keys(m.FACADES).sort(),ids);
for(const low of [true,false]){
 const f=m.createIslandModelFactory(low), hashes=new Set();let total=0;
 for(const id of ids){
  const g=f.facility(id);try{
   g.computeBoundingBox();const box=g.boundingBox,p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color');
   assert(p.count>=120&&p.count%3===0);assert.equal(n.count,p.count);assert.equal(c.count,p.count);
   assert(box.min.x>=-.81&&box.max.x<=.81&&box.min.z>=-.74&&box.max.z<=.9&&box.min.y>=-.03&&box.max.y<=2.01,id+' silhouette escapes its lot '+JSON.stringify(box));
   assert(p.count/3<=(low?6400:13600),id+' exceeds triangle budget');total+=p.count/3;
   const hash=createHash('sha256').update(Buffer.from(p.array.buffer)).digest('hex');assert(!hashes.has(hash),id+' duplicates another shape');hashes.add(hash);
   assert([...p.array,...n.array,...c.array].every(Number.isFinite),id+' non-finite data');
  }finally{g.dispose();}
 }
 f.dispose();console.log('PASS',low?'low':'standard',ids.length,'distinct bounded single-buffer silhouettes;',total,'triangles across all facilities');
}

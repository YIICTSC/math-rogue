import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/museumPlantGalleryLayout';
 export {CROP_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const {PLANT_GALLERY_PEDESTALS:pedestals,PLANT_GALLERY_DESK:desk,PLANT_GALLERY_ENTRY:entry,plantGalleryWalkable:walk,plantGalleryHasSpace:space,moveInPlantGallery:move,plantGalleryNearby:near}=m;
const neighbors=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const key=({x,z})=>x+','+z;
const visited=new Set([key(entry)]),pending=[entry];
while(pending.length){
 for(const target of neighbors(pending.shift())){
  if(!walk(target)||visited.has(key(target)))continue;
  visited.add(key(target));pending.push(target);
 }
}
assert.deepEqual(pedestals.map(p=>p.id),m.CROP_IDS);
assert.equal(new Set(pedestals.map(key)).size,9);
assert.equal(visited.size,m.PLANT_GALLERY_SIZE.width*m.PLANT_GALLERY_SIZE.height-10);
assert.deepEqual(near(entry),{kind:'exit'});
assert.deepEqual(near({x:3,z:7}),{kind:'desk'});
assert(!walk(desk));
for(const {id,x,z} of pedestals){
 assert(!walk({x,z}));
 const point=neighbors({x,z}).find(p=>visited.has(key(p))&&near(p,{[id]:true})?.id===id);
 assert(point,'Each display must be viewable at a reachable distance');
 assert.notEqual(near(point)?.kind,'specimen');
 assert.deepEqual(near(point,{[id]:true}),{kind:'specimen',id});
 assert.equal(near({x,z},{[id]:true}),null);
 let collision=point;
 for(let tick=0;tick<120;tick++)collision=move(collision,x-point.x,z-point.z,.016);
 assert(space(collision));
 assert(Math.hypot(collision.x-x,collision.z-z)>.60,'No tunnelling through an exhibit pedestal');
}
const open={x:4,z:7},diagonal=move(open,1,-1,.016),axial=move(open,1,0,.016);
assert(diagonal.x>open.x&&diagonal.z<open.z);
assert(Math.abs(Math.hypot(diagonal.x-open.x,diagonal.z-open.z)-(axial.x-open.x))<1e-8);
for(const invalid of [{x:NaN,z:3},{x:4,z:Infinity},{x:999999,z:8},{x:desk.x,z:desk.z}]){
 assert(!space(invalid));assert.equal(move(invalid,1,1,.016),invalid);assert.equal(near(invalid),null);
}
console.log('PASS reachable gallery, nine observation points, dedicated desk and exit, pedestrian sweep, diagonal parity and invalid coordinates.');

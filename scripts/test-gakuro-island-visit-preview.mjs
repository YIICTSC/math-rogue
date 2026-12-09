import assert from 'node:assert/strict';
import {build} from 'esbuild';

const result=await build({stdin:{contents:"export * from './src/mini-games/gakuro-island/islandVisitPreview';export {getIsland} from './src/mini-games/gakuro-island/engine';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {createIslandVisitPreview,getIsland}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
for(const seed of ['ribbon-river','clover-shores','pearl-lagoon',...Array.from({length:60},(_,i)=>'test-geometry-'+i)]){
 const world=getIsland(seed);
 const cells=world.tiles.map(cell=>({...cell,name:'PRIVATE_MARKER',inventory:{tomato:4}})).reverse();
 const source={...world,seed,name:'PRIVATE_MARKER',playerName:'PRIVATE_MARKER',coins:17,energy:3,
  accountId:'PRIVATE_MARKER',lesson:Object.freeze({answer:'PRIVATE_MARKER'}),inviteCode:'PRIVATE_MARKER',tiles:cells};
 const preview=createIslandVisitPreview(Object.freeze(source));
 assert(preview);
 assert.deepEqual(Object.keys(preview),['version','access','width','height','terrain']);
 assert.equal(preview.version,1);
 assert.equal(preview.access,'view-only');
 assert(Object.isFrozen(preview)&&Object.isFrozen(preview.terrain));
 assert.equal(preview.width,world.width);assert.equal(preview.height,world.height);
 assert.equal(preview.terrain.length,world.width*world.height);
 for(const c of world.tiles)assert.equal(preview.terrain[c.z*world.width+c.x],c.terrain);
 assert(!JSON.stringify(preview).includes('PRIVATE_MARKER'));
 assert(!JSON.stringify(preview).includes(seed));
 assert.throws(()=>{preview.terrain[0]='grass';},TypeError);
 const before=preview.terrain[0];
 cells.at(-1).terrain=before==='grass'?'sea':'grass';
 assert.equal(preview.terrain[0],before);
}
const valid={width:2,height:1,tiles:[{x:0,z:0,terrain:'grass'},{x:1,z:0,terrain:'sea'}]};
for(const invalid of [
 {...valid,width:65},{...valid,height:NaN},{...valid,width:1.5},{...valid,tiles:[valid.tiles[0]]},
 {...valid,tiles:[valid.tiles[0],valid.tiles[0]]},{...valid,tiles:[valid.tiles[0],{x:2,z:0,terrain:'river'}]},
 {...valid,tiles:[valid.tiles[0],{x:1,z:0,terrain:'constructor'}]},{...valid,tiles:[valid.tiles[0],null]},
 {...valid,tiles:new Array(2)},
])assert.equal(createIslandVisitPreview(invalid),null);
console.log('PASS 63 generated maps, geometry-only projection, canonical indexing, immutability and malformed geometry rejection');

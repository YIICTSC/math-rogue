import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles:[bundle]}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
 export * from './src/mini-games/gakuro-island/islandClothesData';
 export * from './src/mini-games/gakuro-island/islandClothesFilters';
 export * from './src/mini-games/gakuro-island/islandClothesPagination';
 `},bundle:true,write:false,platform:'node',format:'esm'
});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
const {CLOTHES_PAGE_SIZE:size,clothesPage:page,filterIslandClothes:filter,LOOK_IDS,LOOKS}=m;
assert.equal(size,24);
const cases=[LOOK_IDS,Array.from({length:500},(_,i)=>`future-${i}`),[],LOOK_IDS.slice(0,1),LOOK_IDS.slice(0,23),LOOK_IDS.slice(0,24),LOOK_IDS.slice(0,25)];
for(const ids of cases){
 const first=page(ids,0),end=page(ids,Number.MAX_VALUE);
 assert.equal(first.total,ids.length);
 assert.equal(first.pages,Math.max(1,Math.ceil(ids.length/size)));
 assert.equal(first.items.length,Math.min(size,ids.length));
 assert.equal(first.first,ids.length?1:0);
 assert.equal(end.last,ids.length);
 assert.deepEqual(page(ids,-2),first);
 assert.deepEqual(page(ids,Infinity),first);
 assert.deepEqual(page(ids,NaN),first);
 assert.deepEqual(Array.from({length:first.pages},(_,i)=>page(ids,i).items).flat(),ids);
}
const chosen=LOOK_IDS[LOOK_IDS.length-1];
for(const search of LOOKS[chosen].names){
 const result=filter(search),first=page(result,0);
 assert(result.includes(chosen));
 assert(Array.from({length:first.pages},(_,i)=>page(result,i).items).flat().includes(chosen));
}
assert.deepEqual(page(filter('',[chosen]),99).items,[chosen]);
assert.equal(page(filter('',[]),99).total,0);
assert.equal(page(filter('xxx nonexistent outfit xxx'),99).pages,1);
assert.equal(page(filter(''),0).total,LOOK_IDS.length);
console.log(`PASS apparel pagination: ${LOOK_IDS.length} real + 500 planned IDs, all pages in original order, localized filters and empty/single/catalog boundaries.`);

import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[out]}=await build({stdin:{resolveDir:process.cwd(),contents:`
 export * from './src/mini-games/gakuro-island/islandClothesData';
 export * from './src/mini-games/gakuro-island/islandClothesFilters';
`},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(out.contents).toString('base64'));
assert(e.LOOK_IDS.length>=231);
assert.deepEqual(e.filterIslandClothes(''),e.LOOK_IDS);
for(const id of e.LOOK_IDS)for(const name of e.LOOKS[id].names)assert(e.filterIslandClothes(name).includes(id),id+' found by each display language');
assert(e.filterIslandClothes('ヒラリオドリフク').includes('danceFlouncePinwheel'));
assert(e.filterIslandClothes('ＳＵＮＳＥＴ　flounce').includes('danceFlouncePinwheel'));
assert(e.filterIslandClothes('ドウケブタイフク').includes('marqueeHarlequinStageBanner'));
assert(!e.filterIslandClothes('みすべ').includes('waterwatchVestPinwheel'),'kana voicing matters');
assert.deepEqual(e.filterIslandClothes('xx-zebra-spaceship-xx'),[]);
assert.deepEqual(e.filterIslandClothes(' ',[]),[]);
assert.deepEqual(e.filterIslandClothes('',Object.freeze(['waterwatchVestPinwheel','satchel'])),['satchel','waterwatchVestPinwheel'],'owned-only maintains catalog order');
assert.deepEqual(e.filterIslandClothes('waterwatch',['waterwatchVestPinwheel','satchel']),['waterwatchVestPinwheel']);
console.log('PASS all '+e.LOOK_IDS.length+' outfit labels in three languages, kana/full-width/English/ownership filtering and original order.');

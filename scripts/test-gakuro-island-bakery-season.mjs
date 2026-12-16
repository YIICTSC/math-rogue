import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/islandBakerySeason';
export * from './src/mini-games/gakuro-island/islandFarmSeasons';
export * from './src/mini-games/gakuro-island/farmCatalog';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
assert.equal(m.BAKERY_DISH_IDS.length,31);
assert.deepEqual(Object.keys(m.BAKERY_SEASON_ORDER),m.BAKERY_SHOWCASE_SEASONS);
for(const [season,{crop,choices}] of Object.entries(m.BAKERY_SEASON_ORDER)){
 assert.equal(m.ISLAND_CROP_SEASON[crop],season);
 assert.equal(new Set(choices).size,3);
 assert(choices.every(m.isBakeryDish));
 const matches=choices.filter(d=>m.matchesBakerySeason(season,d));
 assert.equal(matches.length,1);
 for(const dish of m.DISH_IDS.filter(id=>!choices.includes(id)))assert.equal(m.matchesBakerySeason(season,dish),false);
 const [recipe]=matches;assert(m.DISH_CATALOG[recipe].ingredients.some(([id,n])=>id===crop&&n>0));
}
console.log('PASS four seasons, one valid bread per card; real island crop calendar, all 31 existing breads and unrelated dishes protected.');

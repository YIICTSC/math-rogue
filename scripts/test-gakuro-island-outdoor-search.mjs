import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[out]}=await build({stdin:{resolveDir:process.cwd(),contents:`
 export * from './src/mini-games/gakuro-island/islandOutdoorThemeCatalog';
 export * from './src/mini-games/gakuro-island/islandOutdoorFilters';
 export * from './src/mini-games/gakuro-island/islandOutdoorTopology';
`},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(out.contents).toString('base64'));
assert.equal(Object.keys(e.OUTDOOR_FIXTURE_COSTS).length,300,'goal includes 295 themed props and five standard fixtures');
assert.equal(e.OUTDOOR_THEME_IDS.length,295);
assert.deepEqual(e.filterIslandOutdoorProps(''),e.OUTDOOR_THEME_IDS);
for(const id of e.OUTDOOR_THEME_IDS)for(const n of e.OUTDOOR_THEME_NAMES[id])assert(e.filterIslandOutdoorProps(n).includes(id),id+' found in all languages');
assert(e.filterIslandOutdoorProps('ツキノ ミチカケ').includes('sky-lunar-phase-arc-table'));
assert(e.filterIslandOutdoorProps('ＳＴＡＲＧＡＺＩＮＧ lunar').includes('sky-lunar-phase-arc-table'));
assert.deepEqual(e.filterIslandOutdoorProps('zebra-spaceship-none'),[]);
console.log('PASS 295 themed outdoor props and five standard fixtures; names and themes indexed in all three languages.');

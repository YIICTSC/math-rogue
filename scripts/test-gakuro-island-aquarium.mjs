import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/aquariumLabModel';
export * from './src/mini-games/gakuro-island/fishCatalog';
export * from './src/mini-games/gakuro-island/fishing';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const state=Object.freeze({fishDonations:Object.freeze({funa:true,ayu:true,dojo:true,saba:true,suzuki:true,hirame:true,medaka:false,unknown:true})});
for(const warm of [true,false])for(const daytime of [true,false])for(const wet of [true,false]){
 const [river,sea]=m.aquariumLab(state,{warm,daytime,wet});
 assert.equal(river.water,'river');assert.equal(sea.water,'sea');
 assert.deepEqual(Object.fromEntries(river.figures.map(f=>[f.id,f.available])),{funa:true,ayu:daytime,dojo:wet});
 assert.deepEqual(Object.fromEntries(sea.figures.map(f=>[f.id,f.available])),{saba:warm,suzuki:!daytime,hirame:!warm});
 assert.equal(river.availableCount,1+Number(daytime)+Number(wet));
 assert.equal(sea.availableCount,1+Number(!daytime));
}
assert.deepEqual(m.aquariumLab({fishDonations:{}},m.AQUARIUM_INITIAL).map(t=>t.availableCount),[0,0]);
console.log('PASS aquarium: all eight conditions, catalog water separation, only donated fish, empty collection and immutable preview.');

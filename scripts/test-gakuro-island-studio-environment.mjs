import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:
 "export * from './src/mini-games/gakuro-island/islandDesignStudio.ts';export * from './src/mini-games/gakuro-island/islandStudioClimate';export * from './src/mini-games/gakuro-island/islandClinic.ts';",
 resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const id={mode:'real',seed:'ribbon-river',createdAt:6},map=new Map();
const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const initial=m.clinicVisitPlan(id,storage);
assert.equal(initial,m.clinicRoom);
const blank=m.newStudio(),plan={...blank,finished:true,options:{...blank.options,site:2,wall:2,floor:2,light:2,season:3,time:2,weather:2},pieces:{bed:16,lamp:7}};
const saved=m.saveStudio(id,'clinic',null,plan,storage);
assert(saved);
const adjusted=m.clinicVisitPlan(id,storage);
assert.deepEqual(adjusted.pieces,initial.pieces);
assert(m.nearClinicDesk(12));
assert.deepEqual(m.studioClimateLabels(adjusted,1),['Winter','Night','Snow']);
assert.deepEqual(m.studioClimateLabels(adjusted,0),['冬','夜','雪']);
assert.equal(m.studioClimate(adjusted.options).precipitation,'snow');
assert(m.studioClimate(adjusted.options).brightness<m.studioClimate(initial.options).brightness);
const rainy={...adjusted.options,season:1,time:0,site:1,weather:1};
assert.equal(m.studioClimate(rainy).precipitation,'rain');
assert.notEqual(m.studioClimate(rainy).sky,m.studioClimate(initial.options).sky);
assert.notEqual(m.studioClimate(rainy).ground,m.studioClimate(initial.options).ground);
assert(m.saveStudio(id,'clinic',saved,{...plan,finished:false,options:{...plan.options,time:0}},storage));
assert.deepEqual(m.clinicVisitPlan(id,storage),adjusted,'remodel draft does not replace published atmosphere');
assert.equal(m.clinicVisitPlan({...id,mode:'play'},storage),m.clinicRoom);
assert.equal(m.clinicVisitPlan({...id,createdAt:7},storage),m.clinicRoom);
console.log('PASS real clinic appearance uses published weather/light with original gameplay furniture; localized conditions and per-island isolation.');

import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:`
  export {createIslandWithFacilityPlan,getIslandForState,readIslandSave,writeIslandSave,newIslandCottageSaveGeneration} from './src/mini-games/gakuro-island/engine';
  export {islandVisitNativeHousingSite} from './src/mini-games/gakuro-island/islandVisitNativeHousingSite';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {createIslandWithFacilityPlan,getIslandForState,readIslandSave,writeIslandSave,newIslandCottageSaveGeneration,islandVisitNativeHousingSite}=await import(
  'data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'));
for(const seed of ['ribbon-river','sunrise-mile','clover-bend']){
 const state=createIslandWithFacilityPlan({seed,name:'island',playerName:'test',mode:'play'},0);
 const base=getIslandForState(state);
 const site=islandVisitNativeHousingSite(state);
 const suitable=base.tiles.filter(({x,z})=>site(x,z));
 assert(suitable.length>3,seed+': accessible lots');
 const {x,z}=suitable[0];
 for(const siteObject of base.entities)assert.equal(site(siteObject.x,siteObject.z),false);
 for(const tile of base.tiles.filter(t=>t.terrain==='river'||t.terrain==='sea'))assert.equal(site(tile.x,tile.z),false);
 assert.equal(site(-1,z),false); assert.equal(site(x+.5,z),false); assert.equal(site(Infinity,z),false);
 assert.equal(site(state.position.x,state.position.z),false);
 assert.equal(islandVisitNativeHousingSite(state,[{x,z}])(x,z),false);
 assert.equal(islandVisitNativeHousingSite({...state,position:{x,z}})(x,z),false);
 assert.equal(islandVisitNativeHousingSite({...state,customPaths:{[x+','+z]:'stone'}})(x,z),false);
 assert.equal(islandVisitNativeHousingSite({...state,customChannel:[{x,z}]})(x,z),false);
 assert.equal(islandVisitNativeHousingSite({...state,raisedTerrain:[{x,z}]})(x,z),false);
 assert.equal(islandVisitNativeHousingSite({...state,bambooExpedition:{...state.bambooExpedition,active:true}})(x,z),false);
 console.log(seed,suitable.length,'lots; native barriers, edits and expedition protected');
}

const native=createIslandWithFacilityPlan({seed:'ribbon-river',name:'old save',playerName:'test',mode:'real'},1800000000000);
const old=readIslandSave(writeIslandSave(native));
assert(old&&!old.cottageSaveGeneration);
const first=newIslandCottageSaveGeneration(),second=newIslandCottageSaveGeneration();
assert(/^[0-9a-f]{32}$/.test(first)&&/^[0-9a-f]{32}$/.test(second)&&first!==second);
const enrolled=readIslandSave(writeIslandSave({...old,cottageSaveGeneration:first}));
assert.equal(enrolled.cottageSaveGeneration,first);
const {cottageSaveGeneration,...same}=enrolled;
assert.deepEqual(same,old);
assert.throws(()=>writeIslandSave({...old,cottageSaveGeneration:'malformed'}));
console.log('Native save: legacy migration preserves game data and new islands use independent generations.');

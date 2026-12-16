import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/museumPlantDonations';
  export {CROP_CATALOG,CROP_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const reject=(s,id,code)=>{
 const r=m.prepareMuseumPlantDonation(s,id);
 assert.equal(r.code,code);assert.equal(r.state,s);
};
for(let i=0;i<60;i++){
 const origin=m.createIsland({seed:'botany-'+i,name:'植物島',playerName:'みずき',mode:i%2?'real':'play'});
 const world=m.getIslandForState(origin),door=m.islandFacilityDoor(world,'facility-museum');
 assert(door,'museum has a reachable doorstep');
 const fresh={...origin,position:door,coins:12,energy:20,fishDonations:{carp:true}};
 let state=fresh;
 const initial=m.writeIslandSave(fresh);
 assert(!Object.hasOwn(JSON.parse(initial).state,'plantDonations'));
 reject({...fresh,position:{x:-1,z:-1}},'tomato','need-museum');
 reject(fresh,'tomatoSeed','unknown-specimen');
 reject(fresh,'__proto__','unknown-specimen');
 reject(fresh,{},'unknown-specimen');
 for(const id of m.CROP_IDS){
  const seed=m.CROP_CATALOG[id].seedItem;
  reject({...state,inventory:{...state.inventory,[id]:2,[seed]:0}},id,'no-item');
  reject({...state,inventory:{...state.inventory,[seed]:1.5}},id,'no-item');
  const before={...state,inventory:{...state.inventory,[id]:7,[seed]:2}};
  const r=m.prepareMuseumPlantDonation(before,id);
  assert.equal(r.code,'donated');assert.equal(r.specimen,id);
  state=r.state;
  assert.equal(before.inventory[seed],2);assert.equal(state.inventory[seed],1);
  assert.equal(state.inventory[id],7);assert.equal(state.plantDonations[id],true);
  reject(state,id,'already-donated');
 }
 assert.deepEqual(m.museumPlantExhibits(state),m.CROP_IDS.map(id=>({id,donated:true})));
 for(const k of ['fishDonations','insectDonations','seaDonations','fishLog','farmPlants','energy','coins'])assert.equal(state[k],fresh[k]);
 const raw=m.writeIslandSave(state);
 const loaded=m.readIslandSave(raw);
 assert.deepEqual(loaded.plantDonations,state.plantDonations);
 assert.deepEqual(loaded.inventory,state.inventory);
 assert.deepEqual(m.readIslandSaveWithBackup('broken',raw),loaded);
 const legacy=JSON.parse(raw);delete legacy.state.plantDonations;
 assert.equal(m.readIslandSave(JSON.stringify(legacy)).plantDonations,undefined);
 for(const data of [null,true,[],{tomato:true,carrot:1,carp:true,['__proto__']:true}]){
  legacy.state.plantDonations=data;
  const expected=data?.tomato?{tomato:true}:undefined;
  assert.deepEqual(m.readIslandSave(JSON.stringify(legacy)).plantDonations,expected);
  assert.deepEqual(JSON.parse(m.writeIslandSave({...state,plantDonations:data})).state.plantDonations,expected);
 }
}
console.log('PASS museum plant donation groundwork: 60 islands × 9 seeds, unknown and duplicate rejection, old/backup saves, no asset dependency.');

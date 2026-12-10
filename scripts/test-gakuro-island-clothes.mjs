import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandClothesData';
export * from './src/mini-games/gakuro-island/islandClothesActions';
export {ISLAND_TAILORED_WAVE_SIX} from './src/mini-games/gakuro-island/islandTailoredLooksWaveSix';
export {ISLAND_TAILORED_WAVE_SEVEN} from './src/mini-games/gakuro-island/islandTailoredLooksWaveSeven';
export {ISLAND_TAILORED_WAVE_EIGHT} from './src/mini-games/gakuro-island/islandTailoredLooksWaveEight';
export {ISLAND_TAILORED_WAVE_FIVE} from './src/mini-games/gakuro-island/islandTailoredLooksWaveFive';
export {ISLAND_TAILORED_WAVE_FOUR} from './src/mini-games/gakuro-island/islandTailoredLooksWaveFour';
export {ISLAND_TAILORED_WAVE_THREE} from './src/mini-games/gakuro-island/islandTailoredLooksWaveThree';
export {isIslandGarmentLook} from './src/mini-games/gakuro-island/islandGarmentLook';
export {ISLANDCRAFT_LOOKS} from './src/mini-games/gakuro-island/islandCraftLooks';
export {createClothesMesh} from './src/mini-games/gakuro-island/islandClothesMesh';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));

for(const month of [3,6,9,11]){
 const time=new Date(2026,month,5,11).valueOf(),site=e.CLOTHES,mirror={x:3,z:2};
 const s0=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester',avatar:'magic-minato'},time);
 const w=e.getIslandForState(s0),hall=w.entities.find(v=>v.id==='hall');
 const {x,z}=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const start={...s0,position:{x,z},coins:100,wardrobe:{version:1,revision:1,owned:['petal'],wear:'petal'}};
 const plots=e.listConstructionParcels(start,site);
 assert.equal(e.prepareFacilityConstruction(start,e.constructionChoice(start,site,plots[0].lot)).code,'locked');
 const ready={...start,gathered:Object.fromEntries(w.entities.filter(v=>v.item).slice(0,5).map(v=>[v.id,1])),recipeJournal:{version:1,made:e.DISH_IDS.slice(0,2)}};
 assert.equal(e.facilityAchievement(ready).stage,2);
 const built=plots.map(({lot})=>e.prepareFacilityConstruction(ready,e.constructionChoice(ready,site,lot))).find(v=>v.code==='built');
 assert(built&&built.route.length>1);
 const s={...built.next,position:built.door},look=e.SEASON_LOOKS[e.clothesRound(s).season].id,quote=e.clothesQuote(s,look);
 assert.equal(quote.price,e.LOOKS[look].price-4);
 assert.equal(e.confirmClothes(start,mirror,quote).code,'unavailable');
 assert.equal(e.confirmClothes(s,{x:1,z:5},quote).code,'too-far');
 assert.equal(e.confirmClothes({...s,clockMinutes:s.clockMinutes+600},mirror,quote).code,'closed');
 assert.equal(e.confirmClothes(s,mirror,{...quote,price:0}).code,'stale');
 assert.equal(e.confirmClothes({...s,coins:0},mirror,quote).code,'money');
 assert.equal(e.confirmClothes(s,mirror,e.clothesQuote(s,'none')).code,'unchanged');
 if(month===3){
  const ids=Object.keys(e.ISLANDCRAFT_LOOKS),geo=new Set();
  assert.equal(ids.length,20);
  assert.equal(e.LOOK_IDS.length,183);
  const clothes=e.createClothesMesh();
  let wearing={...s,coins:10000};
  for(const id of ids){
   const item=e.ISLANDCRAFT_LOOKS[id];
   assert(item.names.every(n=>n.trim().length>2));
   const q=e.clothesQuote(wearing,id),result=e.confirmClothes(wearing,mirror,q);
   assert.equal(result.code,'bought');
   assert.equal(result.next.coins,wearing.coins-item.price);
   wearing=e.readIslandSave(e.writeIslandSave(result.next));
   assert.equal(wearing.clothesWardrobe.wear,id);
   clothes.show(id);
   const meshes=clothes.root.children.filter(o=>o.visible&&o.type==='Group');
   assert.equal(meshes.length,1);
   assert.equal(meshes[0].children.length,item.parts.length);
   geo.add(JSON.stringify(meshes[0].children.map(o=>[o.geometry.type,o.position.toArray(),o.scale.toArray(),o.rotation.z])));
  }
  assert.equal(geo.size,ids.length,'All assets must be distinct without colors');
  assert.deepEqual(wearing.clothesWardrobe.owned,ids);
  const newIds=Object.keys(e.ISLAND_TAILORED_WAVE_THREE);
  assert.equal(newIds.length,6);
  const waveFour=Object.keys(e.ISLAND_TAILORED_WAVE_FOUR);
  assert.equal(waveFour.length,50);
  const waveFive=Object.keys(e.ISLAND_TAILORED_WAVE_FIVE);
  assert.equal(waveFive.length,32);
  const waveSix=Object.keys(e.ISLAND_TAILORED_WAVE_SIX);
  assert.equal(waveSix.length,24);
  const waveSeven=Object.keys(e.ISLAND_TAILORED_WAVE_SEVEN);
  assert.equal(waveSeven.length,24);
  const waveEight=Object.keys(e.ISLAND_TAILORED_WAVE_EIGHT);
  assert.equal(waveEight.length,24);
  for(const id of [...newIds,...waveFour,...waveFive,...waveSix,...waveSeven,...waveEight]){
   assert(e.isIslandGarmentLook(id),id);
   const info=e.LOOKS[id];
   assert.equal(info.names.length,3);
   assert(info.names.every(n=>n.trim().length>2));
   const result=e.confirmClothes(wearing,mirror,e.clothesQuote(wearing,id));
   assert.equal(result.code,'bought',id);
   assert.equal(result.next.coins,wearing.coins-info.price,id);
   wearing=e.readIslandSave(e.writeIslandSave(result.next));
   assert.equal(wearing.clothesWardrobe.wear,id);
   const removed=e.confirmClothes(wearing,mirror,e.clothesQuote(wearing,'none'));
   assert.equal(removed.code,'removed');
   const rewear=e.confirmClothes(removed.next,mirror,e.clothesQuote(removed.next,id));
   assert.equal(rewear.code,'equipped');
   assert.equal(rewear.next.coins,wearing.coins);
   wearing=e.readIslandSave(e.writeIslandSave(rewear.next));
  }
  assert.deepEqual(wearing.clothesWardrobe.owned,[...ids,...newIds,...waveFour,...waveFive,...waveSix,...waveSeven,...waveEight]);
  clothes.dispose();
  console.log('PASS 20 unique color-independent geometries, all buy/equip and serialize with stable ownership.');
 }
 const bought=e.confirmClothes(s,mirror,quote);assert.equal(bought.code,'bought');
 const a=e.readIslandSave(e.writeIslandSave(bought.next));
 assert(a);assert.equal(a.coins,100-quote.price);assert.equal(a.clothesWardrobe.wear,look);
 assert.deepEqual(a.clothesWardrobe.owned,[look]);assert.equal(e.confirmClothes(a,mirror,quote).code,'stale');
 const removed=e.confirmClothes(a,mirror,e.clothesQuote(a,'none'));assert.equal(removed.code,'removed');
 assert.equal(removed.next.clothesWardrobe.wear,undefined);assert.equal(removed.next.coins,a.coins);
 const equipped=e.confirmClothes(removed.next,mirror,e.clothesQuote(removed.next,look));assert.equal(equipped.code,'equipped');
 assert.equal(equipped.next.coins,a.coins);
 for(const k of ['energy','avatar','wardrobe','clockMinutes','inventory','position','facilityConstruction'])assert.deepEqual(equipped.next[k],s[k],k);
 const corrupt=JSON.parse(e.writeIslandSave(a));corrupt.state.clothesWardrobe.owned.push(look);
 assert.equal(e.readIslandSave(JSON.stringify(corrupt)),null);
}
console.log('PASS 4 seasons: chosen door, locked tier, physical fitting, discount, exact atomic debit/ownership, stale quote, free re-equip, save and compatibility.');

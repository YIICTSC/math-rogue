import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandClothesData';
export * from './src/mini-games/gakuro-island/islandClothesActions';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSeventeen';
export {isIslandGarmentLook} from './src/mini-games/gakuro-island/islandGarmentLook';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));

{
 const month=3;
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
 const ids=e.ISLAND_TAILORED_WAVE_SEVENTEEN_IDS;
 const legacyClothing='followspotHalfCoatGafferRoll';
 const funded={...s,coins:100+ids.reduce((sum,id)=>sum+e.LOOKS[id].price,0)};
 const old=e.confirmClothes(funded,mirror,e.clothesQuote(funded,legacyClothing));
 assert.equal(old.code,'bought');
 let wearing=e.readIslandSave(e.writeIslandSave(old.next));
 assert.equal(wearing.clothesWardrobe.wear,legacyClothing);
 for(const id of ids){
  assert(e.isIslandGarmentLook(id));
  const info=e.LOOKS[id],item=e.ISLAND_TAILORED_WAVE_SEVENTEEN[id];
  assert.deepEqual(info.names,item.names);
  assert.equal(info.price,item.price);
  assert(info.names.every(n=>n.trim().length>2));
  assert(/[\p{Script=Han}]/u.test(info.names[0])&&/^[A-Za-z][A-Za-z -]+$/.test(info.names[1])&&!/[\p{Script=Han}]/u.test(info.names[2]),id);
  const q=e.clothesQuote(wearing,id),result=e.confirmClothes(wearing,mirror,q);
  assert.equal(result.code,'bought',id);
  assert.equal(result.next.coins,wearing.coins-info.price,id);
  wearing=e.readIslandSave(e.writeIslandSave(result.next));
  assert.equal(wearing.clothesWardrobe.wear,id);
  assert.equal(e.confirmClothes(wearing,mirror,q).code,'stale');
  const remove=e.confirmClothes(wearing,mirror,e.clothesQuote(wearing,'none'));
  assert.equal(remove.code,'removed');assert.equal(remove.next.clothesWardrobe.wear,undefined);
  const rewear=e.confirmClothes(remove.next,mirror,e.clothesQuote(remove.next,id));
  assert.equal(rewear.code,'equipped');assert.equal(rewear.next.coins,wearing.coins);
  wearing=e.readIslandSave(e.writeIslandSave(rewear.next));
 }
 assert.deepEqual(wearing.clothesWardrobe.owned,[legacyClothing,...ids]);
 console.log('PASS 20 paid purchases, old ownership, three languages, equip/unequip, free re-equip, stale quote and save/reload.');
}

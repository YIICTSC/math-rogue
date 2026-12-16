import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/farm';
export * from './src/mini-games/gakuro-island/farmCatalog';
export * from './src/mini-games/gakuro-island/islandKitchenFamilies';
export * from './src/mini-games/gakuro-island/islandPantryActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
assert.equal(m.DISH_IDS.length,250);assert.equal(m.KITCHEN_DISH_IDS.length,219);assert.equal(m.BAKERY_DISH_IDS.length,31);
assert.equal(Object.keys(m.KITCHEN_FAMILY_RECIPES).length,25);assert.equal(m.PANTRY_IDS.length,13);
for(const mode of ['real','play'])for(let i=0;i<8;i++){
 const s=m.createIsland({seed:'pantry-'+i,name:'食材島',playerName:'旅人',mode},0),w=m.getIslandForState(s);
 const neighbor=id=>{const e=w.entities.find(e=>e.id===id),q=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-e.x)+Math.abs(p.z-e.z)===1);return {x:q.x,z:q.z};};
 const hall=neighbor('hall'),shop=neighbor('shop');
 s.position=shop;s.energy=25;s.coins=200;
 for(const item of m.PANTRY_IDS)for(const quantity of m.PANTRY_QUANTITIES){
  const t={item,quantity,coins:s.coins,stock:0,revision:0};
  assert.equal(m.buyPantrySupply({...s,position:hall},t).code,'need-shop');
  assert.equal(m.buyPantrySupply(s,{...t,quantity:2}).code,'invalid');
  const notEnough={...s,coins:0};assert.equal(m.buyPantrySupply(notEnough,{...t,coins:0}).code,'no-money');
  const full={...s,inventory:{...s.inventory,[item]:999}};assert.equal(m.buyPantrySupply(full,{...t,stock:999}).code,'full');
  const a=m.buyPantrySupply(s,t);
  assert.equal(a.code,'bought');assert.equal(a.next.coins,s.coins-m.PANTRY_STOCK[item].price*quantity);
  assert.equal(a.next.inventory[item],quantity);assert.equal(a.next.energy,s.energy);
  const r=m.readIslandSave(m.writeIslandSave(a.next));assert.equal(r.inventory[item],quantity);
  assert.equal(m.buyPantrySupply(r,t).code,'stale');
 }
 for(const [dish,r] of Object.entries(m.KITCHEN_FAMILY_RECIPES)){
  assert.equal(new Set(r.ingredients.map(([id])=>id)).size,r.ingredients.length);
  assert(r.ingredients.every(([id])=>Object.hasOwn(m.ISLAND_ITEMS,id)));
  assert(r.price>=r.ingredients.reduce((sum,[id,n])=>sum+n*(m.PANTRY_STOCK[id]?.price??m.ISLAND_ITEMS[id].price),0));
  for(const n of m.DISH_BATCHES){
   const state={...s,position:hall,inventory:{...s.inventory,...Object.fromEntries(r.ingredients.map(([id])=>[id,12]))}};
   const served=m.cookIslandDish(state,dish,n);assert.equal(served.code,'cooked');assert.equal(served.state.inventory[dish],n);
   for(const [id,need]of r.ingredients)assert.equal(served.state.inventory[id],12-need*n);
   assert.equal(m.readIslandSave(m.writeIslandSave(served.state)).inventory[dish],n);
   const none={...state,inventory:{...state.inventory,[r.ingredients[0][0]]:0}};
   assert.equal(m.cookIslandDish(none,dish,n).code,'no-produce');
   assert.equal(m.cookIslandDish({...state,position:w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)>4)},dish,n).code,'need-hall');
  }
 }
}
console.log('PASS 16 island slots: thirteen supplies × three quantities and 25 recipes × three batches; locked access, cap, exact spend/portions and v1 save.');

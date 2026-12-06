import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandMealSaleActions';
export * from './src/mini-games/gakuro-island/islandPreparedMeals';
export * from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
assert.equal(e.DISH_IDS.length,250);
assert.equal(e.KITCHEN_DISH_IDS.length,219);assert.equal(e.BAKERY_DISH_IDS.length,31);
for(const seed of ['ribbon-river','sunrise-mile','clover-shores'])for(const mode of ['real','play']){
 const base=e.createIsland({seed,mode,name:'島',playerName:'Tester'},new Date(2026,11,5,11).valueOf());
 const w=e.getIslandForState(base),shop=w.entities.find(p=>p.id==='shop');
 const p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(shop.x-p.x)+Math.abs(shop.z-p.z)===1);
 assert(p);
 for(const dish of e.DISH_IDS){
  const s={...base,coins:81,energy:3,position:{x:p.x,z:p.z},inventory:{...base.inventory,[dish]:51},recipeJournal:{version:1,made:[dish]}};
  for(const quantity of [1,7,50]){
   const price=e.DISH_CATALOG[dish].price,ready=e.mealSaleQuote(s,dish,quantity);
   assert.equal(ready.code,'ready');assert.equal(ready.ticket.total,price*quantity);
   assert.equal(e.prepareMealSale(s,{...ready.ticket,total:1}).code,'stale');
   const purchase=e.prepareMealSale(s,ready.ticket);assert.equal(purchase.code,'sold');
   const again=e.prepareMealSale(purchase.state,ready.ticket);assert.notEqual(again.code,'sold');assert.strictEqual(again.state,purchase.state);
   const loaded=e.readIslandSave(e.writeIslandSave(purchase.state));
   assert.equal(loaded.coins,81+price*quantity);assert.equal(loaded.energy,2);assert.equal(loaded.inventory[dish],51-quantity);
   assert.deepEqual(loaded.recipeJournal,s.recipeJournal);
   assert.equal(e.eatIslandDish(loaded,dish).code,'ate');
   assert.equal(e.prepareMealSale({...s,energy:0},ready.ticket).code,'need-energy');
   assert.equal(e.prepareMealSale({...s,coins:e.MAX_COINS},ready.ticket).code,'coin-cap');
  }
  for(const qty of [0,-1,50.1,51,Infinity,'1']) assert.equal(e.mealSaleQuote(s,dish,qty).code,'not-enough');
  assert.equal(e.mealSaleQuote({...s,position:base.position},dish,1).code,'unavailable');
 }
}
assert.equal(e.mealSaleQuote(e.createIsland({seed:'trial',mode:'real',name:'Island',playerName:'T'},0),'constructor',1).code,'unavailable');
console.log('PASS 250 dishes (219 kitchen + 31 bread), 6 islands, 3 quantities, stock/cap/energy/proximity, no repeat, inventory and recipe persistence');

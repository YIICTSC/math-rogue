import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/farm';
export * from './src/mini-games/gakuro-island/farmCatalog';
export * from './src/mini-games/gakuro-island/islandBakeryData';
export * from './src/mini-games/gakuro-island/islandBakeryActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const time=new Date(2026,11,5,11).valueOf(),at=(x)=>({x,z:2});
assert.equal(m.BAKERY_DISH_IDS.length,31);assert.equal(m.DISH_IDS.length,250);
for(const mode of ['real','play'])for(let i=0;i<6;i++){
 const s=m.createIsland({seed:'bakery-'+i,name:'パンの島',playerName:'旅人',mode},time),world=m.getIslandForState(s),h=world.entities.find(e=>e.id==='hall');
 const p=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
 s.position={x:p.x,z:p.z};s.coins=40;s.energy=20;
 if(mode==='play')s.clockMinutes=660;
 const use=(s,p,a)=>m.workBakery(s,p,{serial:s.bakery?.serial??0,...a});
 assert(!m.bakeryWalkable({x:3,z:1}));assert.equal(use(s,m.BAKERY_DOOR,{kind:'buy',item:'wheatFlour'}).code,'far');
 assert.equal(use({...s,clockMinutes:s.clockMinutes+9*60},at(1),{kind:'buy',item:'wheatFlour'}).code,'closed');
 assert.equal(use({...s,coins:0},at(1),{kind:'buy',item:'wheatFlour'}).code,'money');
 assert.equal(use(s,at(3),{kind:'mix'}).code,'stock');
 let filled=s;
 for(const item of ['wheatFlour','wheatFlour','islandMilk'])filled=use(filled,at(1),{kind:'buy',item}).next;
 assert.equal(filled.coins,14);assert.equal(filled.inventory.wheatFlour,2);assert.equal(filled.inventory.islandMilk,1);
 const mixed=use(filled,at(3),{kind:'mix'}).next;
 assert.equal(mixed.inventory.wheatFlour,0);assert.equal(mixed.inventory.islandMilk,0);assert.equal(mixed.energy,20);
 assert.equal(use(mixed,at(3),{kind:'collect'}).code,'waiting');
 assert.equal(use({...mixed,clockMinutes:mixed.clockMinutes-1},at(3),{kind:'collect'}).code,'stale');
 const ready={...mixed,clockMinutes:mixed.clockMinutes+10};
 const reload=m.readIslandSave(m.writeIslandSave(ready));assert.equal(m.bakeryView(reload).remaining,0);
 assert.equal(use({...reload,inventory:{...reload.inventory,proofedDough:997}},at(3),{kind:'collect'}).code,'space');
 const collect=use(reload,at(3),{kind:'collect'}).next;
 assert.equal(collect.inventory.proofedDough,3);assert.equal(use(collect,at(3),{kind:'collect'}).code,'waiting');
 assert.equal(m.workBakery(collect,at(3),{kind:'collect',serial:ready.bakery.serial}).code,'stale');
 for(const dish of m.BAKERY_DISH_IDS){
  const inventory={...collect.inventory},recipe=m.DISH_CATALOG[dish];
  for(const [ingredient]of recipe.ingredients)inventory[ingredient]=3;
  const pantry={...collect,inventory};
  assert.equal(m.cookIslandDish(pantry,dish).code,'unknown-dish');
  assert.equal(use({...pantry,energy:0},at(5),{kind:'bake',dish}).code,'energy');
  const baked=use(pantry,at(5),{kind:'bake',dish}).next;
  assert.equal(baked.inventory[dish],1);assert.deepEqual(baked.position,s.position);assert.equal(baked.energy,19);
  for(const [ingredient,n]of recipe.ingredients)assert.equal(baked.inventory[ingredient],3-n);
  const roundtrip=m.readIslandSave(m.writeIslandSave(baked));assert.equal(roundtrip.inventory[dish],1);assert.deepEqual(roundtrip.recipeJournal.made,[dish]);
 }
 const malformed=JSON.parse(m.writeIslandSave(collect));malformed.state.bakery.startedAt=malformed.state.bakery.lastAt+1;
 assert.equal(m.readIslandSave(JSON.stringify(malformed)),null);
}
console.log('PASS bakehouse 12 slots × 31 breads: supplies, timed dough and capacity, replay and clock rollback, saved portions, oven-only baking and energy conservation.');

import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandPreparedMeals';
export * from './src/mini-games/gakuro-island/farmCatalog';
export * from './src/mini-games/gakuro-island/friendship';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(let i=0;i<12;i++){
 const base=m.createIsland({seed:'island-meal-'+i,name:'ごはん島',playerName:'試験',mode:'play'},0);
 const world=m.getIslandForState(base),res=m.getResidents(base)[0],at=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-res.x)+Math.abs(p.z-res.z)<=1);
 for(const dish of m.DISH_IDS){
  const state={...base,position:{x:at.x,z:at.z},energy:8,inventory:{...base.inventory,[dish]:2}};
  const ate=m.eatIslandDish(state,dish);assert.equal(ate.code,'ate');
  assert.equal(ate.state.energy,8+m.MEAL_ENERGY);assert.equal(ate.state.inventory[dish],1);assert.equal(ate.state.coins,state.coins);
  assert.equal(m.readIslandSave(m.writeIslandSave(ate.state)).inventory[dish],1);
  const gifted=m.giveResidentGift(ate.state,res.id,dish);assert.equal(gifted.code,'gifted');
  assert.equal(gifted.state.inventory[dish],0);assert.equal(gifted.state.energy,7+m.MEAL_ENERGY);
  assert.equal(m.giveResidentGift({...gifted.state,inventory:{...gifted.state.inventory,[dish]:1}},res.id,dish).code,'already-gifted');
  assert.equal(m.eatIslandDish(gifted.state,dish).code,'no-meal');
  const full={...state,energy:Number.MAX_SAFE_INTEGER};assert.strictEqual(m.eatIslandDish(full,dish).state,full);
  assert.strictEqual(m.eatIslandDish(state,'wood').state,state);assert.strictEqual(m.eatIslandDish(state,'constructor').state,state);
 }
}
console.log(`PASS 12 islands × ${m.DISH_IDS.length} meals: finite energy, exact serving debit, save, familiar gifting ownership/daily limit and immutable rejections.`);

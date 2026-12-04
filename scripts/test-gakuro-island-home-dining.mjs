import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/home';
export * from './src/mini-games/gakuro-island/islandHomeDiningActions';
export * from './src/mini-games/gakuro-island/farmCatalog';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const level of [0,1])for(let i=0;i<8;i++){
 const base=m.createIsland({mode:i%2?'play':'real',name:'食卓島',playerName:'試験',seed:'island-dining-'+i},0);
 assert.equal(m.readIslandSave(m.writeIslandSave(base)).inventory.diningTable,0);
 const at={x:2,z:level?7:5};
 const data={...base,homeLevel:level,position:m.homeEntrance(base),energy:8,inventory:{...base.inventory,diningTable:1}};
 const home=m.enterHome(data),near=m.moveInHome(data,home,0,-1);assert(near);
 const {state,code}=m.placeHomeFurniture(data,home,'diningTable',at.x,at.z);assert.equal(code,'placed');
 assert.equal(m.adjacentDiningTables(state,home).length,0);
 assert.equal(m.useDiningTable(state,home,at,{kind:'eat'}).code,'table-too-far');
 for(const dish of m.DISH_IDS){
  const initial={...state,inventory:{...state.inventory,[dish]:4}};
  for(const invalid of [0,-1,1.5,4,Infinity,'2'])assert.strictEqual(m.useDiningTable(initial,near,at,{kind:'plate',dish,servings:invalid}).state,initial);
  assert.equal(m.useDiningTable(initial,near,at,{kind:'plate',dish:'constructor',servings:1}).code,'invalid-serving');
  const first=m.useDiningTable(initial,near,at,{kind:'plate',dish,servings:2});
  const second=m.useDiningTable(first.state,near,at,{kind:'plate',dish,servings:1});
  assert.equal(first.code,'plated');assert.equal(first.state.inventory[dish],2);assert.equal(second.state.inventory[dish],1);
  assert.equal(second.state.homeFurnishings[0].meal.servings,3);assert.equal(second.state.energy,8);
  assert.equal(m.useDiningTable(second.state,near,at,{kind:'plate',dish,servings:1}).code,'table-full');
  assert.equal(m.removeHomeFurniture(second.state,near,at.x,at.z).code,'table-served');
  assert.equal(m.moveInHome(second.state,near,-1,0),near);
  const restored=m.readIslandSave(m.writeIslandSave(second.state));
  assert.equal(restored.homeFurnishings[0].meal.dish,dish);assert.equal(restored.homeFurnishings[0].meal.servings,3);
  const moved=m.moveHomeFurniture(restored,near,at,{x:1,z:at.z});
  assert.deepEqual(moved.state.homeFurnishings[0].meal,{dish,servings:3});
  assert.equal(m.rotateHomeFurniture(restored,near,at.x,at.z).state.homeFurnishings[0].meal.servings,3);
  const consumed=m.useDiningTable(restored,near,at,{kind:'eat'});
  assert.equal(consumed.state.energy,10);assert.equal(consumed.state.inventory[dish],1);
  assert.equal(consumed.state.homeFurnishings[0].meal.servings,2);
  const full={...consumed.state,inventory:{...consumed.state.inventory,[dish]:998}};
  assert.strictEqual(m.useDiningTable(full,near,at,{kind:'take'}).state,full);
  const packed=m.useDiningTable(consumed.state,near,at,{kind:'take'});
  assert.equal(packed.state.inventory[dish],3);assert(!packed.state.homeFurnishings[0].meal);
  assert.equal(m.removeHomeFurniture(packed.state,near,at.x,at.z).state.inventory.diningTable,1);
  assert.equal(m.sellItem(initial,'diningTable').state.coins,initial.coins);
  const tampered=JSON.parse(m.writeIslandSave(restored));tampered.state.homeFurnishings[0].meal.servings=400;
  assert.equal(m.readIslandSave(JSON.stringify(tampered)).homeFurnishings[0].meal,undefined);
 }
}
console.log(`PASS 16 islands × ${m.DISH_IDS.length} dishes in tent/cottage: proximity, collision, serving conservation, limits, energy, leftovers, protection and v1 round-trip.`);

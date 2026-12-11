import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandCafeActions';
export * from './src/mini-games/gakuro-island/islandCafeData';
export * from './src/mini-games/gakuro-island/farmCatalog';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<9;i++){
 const time=new Date(2026,11,5,10).valueOf(),s=m.createIsland({seed:'island-cafe-'+i,name:'こもれび島',playerName:'試験',mode},time);
 const world=m.getIslandForState(s),h=world.entities.find(e=>e.id==='hall');
 const position=world.tiles.find(p=>Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1&&m.canWalk(world,p)),table={x:3,z:2};
 const state={...s,position:{x:position.x,z:position.z},clockMinutes:mode==='real'?s.clockMinutes:600,coins:10,energy:20};
 for(const dish of m.DISH_IDS)state.inventory[dish]=4;
 assert(m.islandCafeEntrance(state));assert(!m.atCafeCounter(m.CAFE_DOOR));
 assert.equal(m.prepareCafeServing(state,m.CAFE_DOOR,0).code,'too-far');
 assert.equal(m.prepareCafeServing({...state,clockMinutes:state.clockMinutes-1},table,0).code,'closed');
 assert.equal(m.prepareCafeServing({...state,clockMinutes:state.clockMinutes+540},table,0).code,'closed');
 for(const bad of [-1,3,NaN,'1'])assert.equal(m.prepareCafeServing(state,table,bad).code,'wait');
 let session=state;
 const view=m.cafeMenu(state);
 for(const o of view.orders){
  const none={...session,inventory:{...session.inventory,[o.dish]:0}};
  assert.equal(m.prepareCafeServing(none,table,o.order).code,'not-enough');
  assert.equal(m.prepareCafeServing({...session,coins:m.MAX_COINS},table,o.order).code,'wallet-full');
  const {ticket}=m.prepareCafeServing(session,table,o.order);
  assert.equal(m.applyCafeServing({...session,coins:session.coins+1},table,ticket).code,'stale');
  assert.equal(m.applyCafeServing({...session,clockMinutes:session.clockMinutes+1440},table,ticket).code,'stale');
  const result=m.applyCafeServing(session,table,ticket);
  assert.deepEqual(result.receipt,o);assert.equal(result.state.coins,session.coins+o.coins);
  assert.equal(result.state.inventory[o.dish],session.inventory[o.dish]-o.servings);
  assert.equal(result.state.energy,20);assert.deepEqual(result.state.position,state.position);
  session=m.readIslandSave(m.writeIslandSave(result.state));
  assert(m.sameIslandCafe(session.cafe,result.state.cafe));
  assert.equal(m.prepareCafeServing(session,table,o.order).code,'already');
  assert.equal(m.applyCafeServing(session,table,ticket).code,'stale');
 }
 assert.equal(session.cafe.receipts.length,3);
 const tomorrow={...session,clockMinutes:state.clockMinutes+1440};
 assert.notEqual(m.cafeMenu(tomorrow).menu,view.menu);assert.deepEqual(m.cafeMenu(tomorrow).completed,[]);
 const next=m.applyCafeServing(tomorrow,table,m.prepareCafeServing(tomorrow,table,0).ticket).state;
 assert.equal(m.prepareCafeServing({...next,clockMinutes:state.clockMinutes},table,0).code,'wait');
 const malformed=JSON.parse(m.writeIslandSave(next));malformed.state.cafe.receipts[0].coins++;
 assert.equal(m.readIslandSave(JSON.stringify(malformed)),null);
 assert.equal(m.readIslandSave(m.writeIslandSave(state)).cafe,undefined);
}
console.log('PASS café: 18 islands / real+practice, three menus and per-day orders, location/hours, exact meal and reward amounts, stale/replay rejection and v1.');

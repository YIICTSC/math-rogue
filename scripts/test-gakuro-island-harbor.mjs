import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandHarborData';
export * from './src/mini-games/gakuro-island/islandBambooLedger';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const permutations=(arr)=>arr.length===1?[arr]:arr.flatMap(item=>permutations(arr.filter(a=>a!==item)).map(items=>[item,...items]));
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','pier-random'])for(const month of [3,6,9,11]){
 const base=m.createIslandWithFacilityPlan({seed,name:'島',playerName:'旅人'},new Date(2026,month,5,11).valueOf());
 const w=m.getIslandForState(base),dock=w.entities.find(e=>e.id==='dock');
 const gate={...base,position:{x:dock.x,z:dock.z}},before=JSON.stringify(gate);
 const {season,chart,deskOpen,key}=m.harborRound(gate);assert.ok(key&&deskOpen);
 assert.equal(new Set(chart.course).size,3);
 for(const order of permutations(m.BUOY_IDS)){
  assert.equal(m.checkBuoyCourse(season,order),order.join()===chart.course.join()?'charted':'try-again');
 }
 assert.equal(m.checkBuoyCourse(season,[]),'incomplete');
 assert.equal(m.checkBuoyCourse(season,['star','star','triangle']),'incomplete');
 assert.equal(m.bambooBoarding(base).code,'need-home-dock');
 assert.equal(m.bambooBoarding(gate).code,'ready');
 assert.equal(m.harborRound({...gate,clockMinutes:gate.clockMinutes+11*60}).deskOpen,false);
 assert.equal(m.bambooBoarding({...gate,clockMinutes:gate.clockMinutes+11*60}).code,'ready','old access rule survives desk closing');
 assert.equal(JSON.stringify(gate),before);
 const result=m.departBambooExpedition(gate);assert.equal(result.code,'departed');
 assert.equal(m.bambooBoarding(result.state).code,'active-trip');
 const back=m.returnBambooExpedition(result.state,result.receipt);assert.equal(back.code,'returned');
 assert.equal(m.bambooBoarding(back.state).code,'already-sailed');
 assert.equal(back.state.coins,gate.coins);assert.deepEqual(back.state.inventory,gate.inventory);
 assert.deepEqual(back.state.position,gate.position);
 const restored=m.readIslandSave(m.writeIslandSave(back.state));
 assert.equal(m.bambooBoarding(restored).code,'already-sailed');
}
console.log('PASS 4 islands × 4 seasons: 6 buoy permutations, optional info with preserved hours, exactly one departure, no new save fields or resource changes.');

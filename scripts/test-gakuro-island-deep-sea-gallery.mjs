import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/museumDeepSeaData';
export * from './src/mini-games/gakuro-island/museumDeepSeaActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<10;i++){
 const s=m.createIsland({seed:'depth-'+i,name:'海島',playerName:'旅人',mode},0),w=m.getIslandForState(s),h=w.entities.find(e=>e.id==='hall');
 const p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
 s.position={x:p.x,z:p.z};s.energy=20;s.coins=22;
 const example={zone:'twilight',depth:450,lamp:false};
 assert.equal(m.recordDeepSeaObservation({...s,position:w.spawn},example).code,'unavailable');
 assert.equal(m.recordDeepSeaObservation(s,{...example,zone:'ocean'}).code,'unavailable');
 assert.equal(m.recordDeepSeaObservation(s,{...example,depth:NaN}).code,'unavailable');
 let state=s;
 for(const zone of ['midnight','sunlit','twilight']){
  const spec=m.DEEP_SEA_STOPS[zone];
  assert.equal(m.recordDeepSeaObservation(state,{zone,depth:spec.depth+1,lamp:spec.lamp}).code,'unavailable');
  const wrong=m.recordDeepSeaObservation(state,{zone,depth:spec.depth,lamp:!spec.lamp});
  assert.equal(wrong.code,'light');assert.equal(wrong.next,undefined);
  const good=m.recordDeepSeaObservation(state,{zone,depth:spec.depth,lamp:spec.lamp});
  assert.equal(good.code,'recorded');state=m.readIslandSave(m.writeIslandSave(good.next));
  assert(state.deepSeaLog.observed.includes(zone));assert.equal(m.recordDeepSeaObservation(state,{zone,depth:spec.depth,lamp:spec.lamp}).code,'already');
 }
 assert.deepEqual(state.deepSeaLog.observed,m.DEEP_SEA_IDS);
 for(const k of ['inventory','coins','energy','position'])assert.deepEqual(state[k],s[k]);
 const invalid=JSON.parse(m.writeIslandSave(state));invalid.state.deepSeaLog.observed.push('sunlit');
 assert.equal(m.readIslandSave(JSON.stringify(invalid)),null);
}
console.log('PASS deep sea gallery 20 slots: correct light and depth, protected range, local v1 reload, immutable duplicates, no currency or energy debit.');

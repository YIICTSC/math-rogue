import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/museumIslandHistoryData';
export * from './src/mini-games/gakuro-island/museumIslandHistoryActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<10;i++){
 const s=m.createIsland({seed:'history-'+i,name:'港島',playerName:'旅人',mode},0),w=m.getIslandForState(s),h=w.entities.find(e=>e.id==='hall');
 const p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
 s.position={x:p.x,z:p.z};s.energy=20;s.coins=22;
 const ordered={kind:'timeline',order:m.HISTORY_SOURCES_IDS};
 assert(!m.islandHistoryWalkable(m.HISTORY_TABLE));
 assert.equal(m.actOnIslandHistory(s,m.HISTORY_ENTRY,ordered).code,'look-first');
 assert.equal(m.actOnIslandHistory(s,m.HISTORY_ENTRY,{kind:'read',source:'ferry'}).code,'wrong-place');
 assert.equal(m.actOnIslandHistory({...s,position:w.spawn},{x:1,z:2},{kind:'read',source:'ferry'}).code,'wrong-place');
 let state=s;
 for(const id of ['market','ferry','bridge']){
  const r=m.actOnIslandHistory(state,{x:m.HISTORY_CASES[id].x,z:2},{kind:'read',source:id});
  assert.equal(r.code,'read');state=m.readIslandSave(m.writeIslandSave(r.next));assert(state.islandHistory.read.includes(id));
  assert.equal(m.actOnIslandHistory(state,{x:m.HISTORY_CASES[id].x,z:2},{kind:'read',source:id}).code,'saved');
 }
 const wrong=m.actOnIslandHistory(state,m.HISTORY_ENTRY,{kind:'timeline',order:m.HISTORY_INITIAL_ORDER});
 assert.equal(wrong.code,'try-again');assert.equal(wrong.next,undefined);
 const final=m.actOnIslandHistory(state,m.HISTORY_ENTRY,ordered);
 assert.equal(final.code,'arranged');assert(final.next.islandHistory.timeline);
 const reload=m.readIslandSave(m.writeIslandSave(final.next));
 assert.equal(m.actOnIslandHistory(reload,m.HISTORY_ENTRY,ordered).code,'saved');
 for(const k of ['inventory','coins','energy','position'])assert.deepEqual(reload[k],s[k]);
 const bad=JSON.parse(m.writeIslandSave(reload));bad.state.islandHistory.read.pop();
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
}
console.log('PASS island history across 20 saves: examine the three sources, order clues, proximity, no debit, rejected premature/incorrect guesses, v1 timeline.');

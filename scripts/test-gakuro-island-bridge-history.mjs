import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandBridgePreview';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
export * from './src/mini-games/gakuro-island/islandBridgeHistory';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const at=(state,{x,z})=>({...state,position:{x,z}});
const reject=(fn,state,history,code)=>{
 const failed=fn(state,history);
 assert.equal(failed.code,code);
 assert.strictEqual(failed.state,state);
 assert.strictEqual(failed.history,history);
};
for(let i=0;i<60;i++){
 const created=m.createIsland({seed:'bridge-save-'+i,name:'島',playerName:'テスト',mode:'real'},0);
 const base=m.getIsland(created.seed);
 const funded={...created,energy:99,inventory:{...created.inventory,wood:99,stone:99}};
 let bridge;
 for(const p of base.tiles){
  const candidate=m.previewIslandBridge(at(funded,p),p,{x:p.x+4,z:p.z});
  if(candidate.code==='preview'){bridge=candidate;break;}
 }
 assert(bridge);
 const {start,end,id,water}=bridge;
 const before=at(funded,end), empty=m.createIslandBridgeHistory();
 const place={kind:'place',start:end,end:start}, remove={kind:'remove',id};
 const edit=(state,history,op)=>m.editIslandBridge(state,history,op);
 reject(m.undoIslandBridge,before,empty,'no-history');
 const placed=edit(before,empty,place);
 assert.equal(placed.code,'placed');
 const live={...placed.state,coins:835,energy:123,
  inventory:{...placed.state.inventory,wood:110,stone:97,pearl:7},fishLog:{suzuki:2}};
 reject(m.undoIslandBridge,at(live,water[0]),placed.history,'on-bridge');
 reject(m.undoIslandBridge,at(live,base.spawn),placed.history,'not-at-bank');
 reject(m.undoIslandBridge,{...live,energy:Number.MAX_SAFE_INTEGER},placed.history,'energy-full');
 reject(m.undoIslandBridge,{...live,inventory:{...live.inventory,wood:998}},placed.history,'material-full');
 reject(m.undoIslandBridge,{...live,mode:'play'},placed.history,'history-conflict');
 const undone=m.undoIslandBridge(live,placed.history);
 assert.equal(undone.code,'undone');
 assert.deepEqual(undone.state.customBridges,[]);
 assert.equal(undone.state.energy,127);
 assert.equal(undone.state.inventory.wood,116);
 assert.equal(undone.state.inventory.stone,100);
 assert.equal(undone.state.inventory.pearl,7);
 assert.strictEqual(undone.state.fishLog,live.fishLog);
 assert.equal(undone.state.coins,835);
 assert.equal(m.getTile(m.getIslandTraversal(undone.state),water[0].x,water[0].z).terrain,'river');
 reject(m.undoIslandBridge,undone.state,undone.history,'no-history');
 reject(m.redoIslandBridge,{...undone.state,energy:3},undone.history,'not-enough');
 reject(m.redoIslandBridge,{...undone.state,inventory:{...undone.state.inventory,stone:2}},undone.history,'not-enough');
 reject(m.redoIslandBridge,{...undone.state,customPaths:{[start.x+','+start.z]:'stone'}},undone.history,'reserved');
 reject(m.redoIslandBridge,live,undone.history,'history-conflict');
 reject((s,h)=>edit(s,h,remove),undone.state,undone.history,'not-found');
 assert.equal(edit(undone.state,undone.history,place).history.future.length,0);
 const redone=m.redoIslandBridge(undone.state,undone.history);
 assert.equal(redone.code,'redone');
 assert.deepEqual(redone.state,live);
 const removed=edit(redone.state,redone.history,remove);
 assert.equal(removed.code,'removed');
 assert.equal(removed.state.energy,live.energy-1);
 assert.strictEqual(removed.state.inventory,redone.state.inventory);
 const bare={...removed.state,energy:0,inventory:{...removed.state.inventory,wood:0,stone:0}};
 const restored=m.undoIslandBridge(bare,removed.history);
 assert.equal(restored.code,'undone');
 assert.equal(restored.state.energy,1);
 assert.strictEqual(restored.state.inventory,bare.inventory);
 assert.deepEqual(restored.state.customBridges,live.customBridges);
 reject(m.redoIslandBridge,at(restored.state,water[0]),restored.history,'on-bridge');
 const reremoved=m.redoIslandBridge(restored.state,restored.history);
 assert.equal(reremoved.code,'redone');
 assert.deepEqual(reremoved.state,bare);
 assert.equal(m.readIslandSave(m.writeIslandSave(reremoved.state)).customBridges.length,0);
 if(i===0){
  let next={state:before,history:empty};
  for(let j=0;j<28;j++)next=edit(next.state,next.history,j%2===0?place:remove);
  assert.equal(next.history.past.length,20);
  for(let j=0;j<20;j++){
   next=m.undoIslandBridge(next.state,next.history);
   assert.equal(next.code,'undone');
  }
  reject(m.undoIslandBridge,next.state,next.history,'no-history');
 }
}
console.log('Island bridge history: 60 islands + cost, conflict, rescue, reload and 20-entry capacity passed.');

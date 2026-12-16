import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandChannel';
export * from './src/mini-games/gakuro-island/islandPondTopology';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/islandHighlandEdit';
export * from './src/mini-games/gakuro-island/islandPaths';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
export * from './src/mini-games/gakuro-island/fishing';
export * from './src/mini-games/gakuro-island/fossils';
export * from './src/mini-games/gakuro-island/islandCheckupStats';
export * from './src/mini-games/gakuro-island/islandWaterfall';
export * from './src/mini-games/gakuro-island/islandWaterfall3d';
export {Box3} from 'three';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const key=p=>p.x+','+p.z;
const shift=(p,[dx,dz],scale=1)=>({x:p.x+scale*dx,z:p.z+scale*dz});
function find(state,world,length){
 for(const bank of world.tiles.filter(t=>t.terrain==='grass')){
  if(!m.canWalk(world,bank))continue;
  for(const first of dirs)for(const bend of dirs){
   if(first[0]*bend[0]+first[1]*bend[1]<0)continue;
   const head=shift(bank,first),cells=[head,...Array.from({length:length-1},(_,i)=>shift(head,bend,i+1))];
   const base={...state,position:{x:bank.x,z:bank.z}};
   if(m.channelPreview(base,cells,'dig').code==='dug')return {base,cells,first};
  }
 }
}
let maxLength=0;
for(let i=0;i<18;i++){
 const fresh=m.createIsland({seed:'bridge-save-'+i,name:'水路試験',playerName:'テスト',mode:'play'},0);
 const state={...fresh,energy:30,coins:17,inventory:{...fresh.inventory,wood:9,stone:9,rod:1},fishLog:{suzuki:1}};
 const world=m.getIslandForState(state);
 const spec=i%2===0?find(state,world,5)??find(state,world,2):find(state,world,2);
 assert(spec,'eligible connected cut');
 const {base,cells,first}=spec;maxLength=Math.max(maxLength,cells.length);
 const h=m.createChannelHistory(),built=m.recordChannelEdit(base,h,cells,'dig');
 assert.equal(built.code,'dug');assert.equal(built.state.energy,30-cells.length);
 assert.strictEqual(base.inventory,built.state.inventory);
 assert.strictEqual(base.fishLog,built.state.fishLog);
 assert.equal(built.state.coins,17);
 assert.strictEqual(m.getIslandTraversal(built.state),m.getIslandTraversal(base));
 assert.deepEqual(m.fishingSpot(base),m.fishingSpot(built.state));
 assert.strictEqual(m.movePlayer(built.state,...first),built.state);
 assert.equal(m.islandCheckup(built.state).channelTiles,cells.length);
 for(const p of cells){
  assert.equal(m.getTile(world,p.x,p.z).terrain,'grass');
  assert.equal(m.getTile(m.projectIslandChannel(world,built.state.customChannel),p.x,p.z).terrain,'river');
  assert(!m.fossilSites(built.state).some(f=>key(f)===key(p)));
 }
 assert.strictEqual(m.placeIslandPath(built.state,cells[0],'stone').state,built.state);
 assert.strictEqual(m.applyIslandOutdoorEdit(built.state,{kind:'place',point:cells[0],fixture:'low-fence'}).state,built.state);
 assert.strictEqual(m.applyIslandHighlandEdit(built.state,{kind:'raise',point:cells[0]}).state,built.state);
 assert.equal(m.editIslandPond(built.state,[],cells[0],'dig').code,'near-water');
 const gone=m.replayChannelEdit(built.state,built.history,'undo');
 assert.equal(gone.code,'undone');assert.deepEqual(gone.state,base);
 const back=m.replayChannelEdit(gone.state,gone.history,'redo');
 assert.equal(back.code,'redone');assert.deepEqual(back.state,built.state);
 const failed=m.replayChannelEdit({...gone.state,energy:0},gone.history,'redo');
 assert.equal(failed.code,'need-energy');assert.strictEqual(failed.history,gone.history);
 assert.strictEqual(m.recordChannelEdit(base,h,[cells[0],cells[0]],'dig').state,base);
 assert.strictEqual(m.recordChannelEdit(base,h,[cells[0],{x:999,z:999}],'dig').state,base);
 assert.strictEqual(m.recordChannelEdit(base,h,[base.position,cells[0]],'dig').state,base);
 const above={...base,raisedTerrain:[{x:cells[1].x+1,z:cells[1].z+1}]};
 assert.equal(m.channelPreview(above,cells,'dig').code,'occupied','keep the dry buffer around an existing cliff');
 const paved={...base,customPaths:{[key(cells[1])]:'stone'}};
 assert.equal(m.channelPreview(paved,cells,'dig').code,'occupied','leave authored paths untouched');

 const drain=m.recordChannelEdit(back.state,back.history,[...cells].reverse(),'fill');
 assert.equal(drain.code,'filled');assert.equal(drain.state.energy,30-2*cells.length);
 assert(!drain.state.customChannel);
 const fall=m.recordWaterfallEdit(back.state,back.history,cells[0],'fall-build');
 assert.equal(fall.code,'fall-built');
 assert.equal(fall.state.energy,back.state.energy-m.WATERFALL_ENERGY);
 assert.deepEqual(fall.state.customWaterfall,cells[0]);
 assert.strictEqual(fall.state.customChannel,back.state.customChannel);
 assert.strictEqual(fall.state.inventory,back.state.inventory);
 assert.equal(m.channelPreview(fall.state,cells,'fill').code,'remove-fall-first');
 assert.strictEqual(m.movePlayer(fall.state,...first),fall.state);
 assert.equal(m.islandCheckup(fall.state).waterfalls,1);
 const savedFall=JSON.parse(m.writeIslandSave(fall.state));
 assert.deepEqual(m.readIslandSave(JSON.stringify(savedFall)).customWaterfall,cells[0]);
 savedFall.state.customWaterfall={x:999,z:999};
 const savedAfterCorrupt=m.readIslandSave(JSON.stringify(savedFall));
 assert.deepEqual(savedAfterCorrupt.customChannel,built.state.customChannel);assert.equal(savedAfterCorrupt.customWaterfall,undefined);
 assert.equal(m.waterfallPreview(back.state,base.position,'fall-build').code,'invalid');
 const undoneFall=m.replayChannelEdit(fall.state,fall.history,'undo');
 assert.equal(undoneFall.code,'undone');assert.deepEqual(undoneFall.state,back.state);
 const redoneFall=m.replayChannelEdit(undoneFall.state,undoneFall.history,'redo');
 assert.equal(redoneFall.code,'redone');assert.deepEqual(redoneFall.state,fall.state);
 const removedFall=m.recordWaterfallEdit(fall.state,fall.history,cells[0],'fall-remove');
 assert.equal(removedFall.code,'fall-removed');
 assert.equal(m.replayChannelEdit(removedFall.state,removedFall.history,'undo').state.customWaterfall.x,cells[0].x);
 assert.strictEqual(m.recordWaterfallEdit({...back.state,energy:1},back.history,cells[0],'fall-build').history,back.history);
 assert.equal(m.channelPreview(removedFall.state,cells,'fill').code,'filled');
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(built.state)).customChannel,built.state.customChannel);
 const malformed=JSON.parse(m.writeIslandSave(built.state));
 malformed.state.customChannel.push(malformed.state.customChannel[0]);
 const salvaged=m.readIslandSave(JSON.stringify(malformed));assert.equal(salvaged.customChannel,undefined);assert.equal(salvaged.coins,17);
 const occupied=JSON.parse(m.writeIslandSave(built.state));occupied.state.position=cells[0];
 assert.equal(m.readIslandSave(JSON.stringify(occupied)).customChannel,undefined);
 assert.equal(m.readIslandSave(m.writeIslandSave(base)).customChannel,undefined);
}
assert.equal(maxLength,5);
for(const [dx,dz] of dirs)for(const low of [false,true]){
 const c={x:5,z:7,dx,dz},resources=[];
 const own=x=>{resources.push(x);return x;};
 const art=m.makeIslandWaterfall(c,0,low,own,own);
 for(const clock of [0,1,4]){
  art.update(clock);const bounds=new m.Box3().setFromObject(art.group,true);
  assert(bounds.max.y>.59&&bounds.min.x>=c.x-.5&&bounds.max.x<=c.x+.5&&bounds.min.z>=c.z-.5&&bounds.max.z<=c.z+.5,'no visual footprint outside the already wet tile');
 }
 for(const item of resources)item.dispose();
}
console.log('PASS 18 seeds: connected 2–5-square channels, atomic debit/replay, drawing and physical overlay isolation, dry resource protection, conflicting/corrupt v1 restore. Stone falls build/remove/refund and four-direction footprint.');

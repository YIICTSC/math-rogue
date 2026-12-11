import assert from 'node:assert/strict';
import {build} from 'esbuild';
const buildResult=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/islandOutdoorHistory';
export * from './src/mini-games/gakuro-island/islandOutdoorTopology';
export * from './src/mini-games/gakuro-island/islandPondEdit';
export * from './src/mini-games/gakuro-island/fossils';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(buildResult.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const around=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const at=(s,{x,z})=>({...s,position:{x,z}});
const {editIslandOutdoor:edit,undoIslandOutdoor:undo,redoIslandOutdoor:redo}=m;
const reject=(action,state,history,code)=>{
 const result=action(state,history);assert.equal(result.code,code);assert.strictEqual(result.state,state);assert.strictEqual(result.history,history);
};
let pondCount=0,fossilCount=0;
for(let i=0;i<60;i++){
 const generated=m.createIsland({seed:'bridge-save-'+i,name:'庭',playerName:'試験',mode:i%2===0?'play':'real'},0);
 const base={...generated,energy:98,inventory:{...generated.inventory,wood:80,stone:60}};
 const world=m.getIsland(base.seed),initial=m.createIslandOutdoorHistory(),fixture=Object.keys(m.OUTDOOR_FIXTURE_COSTS)[i%3];
 const cost=m.OUTDOOR_FIXTURE_COSTS[fixture];
 let legal;
 for(const tile of world.tiles){
  if(tile.terrain!=='grass')continue;
  for(const neighbor of around(tile)){
   if(!m.canWalk(world,neighbor))continue;
   const before=at(base,neighbor),op={kind:'place',point:tile,fixture};
   const result=edit(before,initial,op);
   if(result.code==='placed'){legal={tile,before,op,result};break;}
  }
  if(legal)break;
 }
 assert(legal);
 const {tile,before,op,result:placed}=legal, rotate={kind:'rotate',point:tile}, remove={kind:'remove',point:tile};
 reject(undo,before,initial,'no-history');
 assert(m.canUndoIslandOutdoor(placed.history)&&!m.canRedoIslandOutdoor(placed.history));
 assert.equal(placed.state.inventory.wood,80-cost.wood);assert.equal(placed.state.inventory.stone,60-cost.stone);
 const live={...placed.state,energy:23,coins:31,fishLog:{suzuki:2},
   inventory:{...placed.state.inventory,wood:40,stone:37,pearl:3}};
 reject(undo,{...live,energy:Number.MAX_SAFE_INTEGER},placed.history,'energy-full');
 reject(undo,{...live,inventory:{...live.inventory,wood:999}},placed.history,'material-full');
 reject(undo,{...live,mode:live.mode==='real'?'play':'real'},placed.history,'history-conflict');
 reject(undo,{...live,bambooExpedition:{...live.bambooExpedition,active:{}}},placed.history,'away');
 const undone=undo(live,placed.history);
 assert.equal(undone.code,'undone');assert.equal(undone.state.outdoorFixtures,undefined);
 assert.equal(undone.state.energy,24);assert.equal(undone.state.inventory.wood,40+cost.wood);
 assert.equal(undone.state.inventory.stone,37+cost.stone);assert.equal(undone.state.coins,31);
 assert.equal(undone.state.inventory.pearl,3);assert.strictEqual(undone.state.fishLog,live.fishLog);
 reject(undo,undone.state,undone.history,'no-history');
 reject(redo,at(undone.state,tile),undone.history,'too-far');
 reject(redo,{...undone.state,energy:0},undone.history,'need-energy');
 reject(redo,{...undone.state,inventory:{...undone.state.inventory,wood:0}},undone.history,'need-material');
 reject(redo,{...undone.state,customPaths:{[key(tile)]:'stone'}},undone.history,'occupied');
 const pond=m.applyIslandPondEdit(undone.state,tile,'dig');
 if(pond.code==='dug'){pondCount++;reject(redo,pond.state,undone.history,'occupied');}
 for(let day=1;day<150;day++){
   const shifted={...undone.state,clockMinutes:day*1440};
   if(m.fossilSites(shifted).some(p=>key(p)===key(tile))){
     fossilCount++;reject(redo,shifted,undone.history,'occupied');break;
   }
 }
 const failedNew=edit(undone.state,undone.history,remove);
 assert.equal(failedNew.code,'not-found');assert.strictEqual(failedNew.history,undone.history);
 const redone=redo(undone.state,undone.history);
 assert.equal(redone.code,'redone');assert.deepEqual(redone.state,live);
 const turned=edit(redone.state,redone.history,rotate);
 assert.equal(turned.code,'rotated');assert.equal(turned.state.outdoorFixtures[0].rotation,1);
 const undoneTurn=undo(turned.state,turned.history);
 assert.deepEqual(undoneTurn.state,redone.state);assert.strictEqual(undoneTurn.state.inventory,redone.state.inventory);
 reject(redo,{...undoneTurn.state,outdoorFixtures:[{...undoneTurn.state.outdoorFixtures[0],rotation:2}]},undoneTurn.history,'history-conflict');
 const branched=edit(undoneTurn.state,undoneTurn.history,rotate);
 assert.equal(branched.code,'rotated');assert(!m.canRedoIslandOutdoor(branched.history));
 const turnedAgain=redo(undoneTurn.state,undoneTurn.history);
 assert.deepEqual(turnedAgain.state,turned.state);
 const removed=edit(turnedAgain.state,turnedAgain.history,remove);
 assert.equal(removed.code,'removed');assert.equal(removed.state.energy,turnedAgain.state.energy-1);
 assert.strictEqual(removed.state.inventory,turned.state.inventory);
 reject(undo,at(removed.state,tile),removed.history,'too-far');
 // Reinstating a removed fixture must not buy it again, or lose its orientation.
 const bare={...removed.state,energy:0,inventory:{...removed.state.inventory,wood:0,stone:0}};
 const restored=undo(bare,removed.history);
 assert.equal(restored.code,'undone');assert.equal(restored.state.energy,1);
 assert.deepEqual(restored.state.outdoorFixtures,turnedAgain.state.outdoorFixtures);
 assert.strictEqual(restored.state.inventory,bare.inventory);
 const reremoved=redo(restored.state,restored.history);
 assert.deepEqual(reremoved.state,bare);assert.equal(reremoved.code,'redone');
 const serialized=m.writeIslandSave(restored.state);
 assert(!serialized.includes('"past"')&&!serialized.includes('"future"'));
 assert.deepEqual(m.readIslandSave(serialized).outdoorFixtures,restored.state.outdoorFixtures);

 if(i===0){
   let next={state:placed.state,history:placed.history};
   for(let j=0;j<28;j++){next=edit(next.state,next.history,rotate);assert.equal(next.code,'rotated');}
   assert.equal(next.history.past.length,20);
   for(let j=0;j<20;j++){next=undo(next.state,next.history);assert.equal(next.code,'undone');}
   reject(undo,next.state,next.history,'no-history');
   for(let j=0;j<20;j++){next=redo(next.state,next.history);assert.equal(next.code,'redone');}
   reject(redo,next.state,next.history,'no-history');

   // Other legitimate world occupants may consume capacity since the last recorded edit.
   let filled=undone.state;
   for(const other of world.tiles){
     if(key(other)===key(tile)||key(other)===key(before.position))continue;
     for(const neighbor of around(other)){
      if(!m.canWalk(world,neighbor)||m.isIslandOutdoorOccupied(filled,neighbor))continue;
      const result=m.applyIslandOutdoorEdit(at(filled,neighbor),{kind:'place',point:other,fixture:'low-fence'});
      if(result.code==='placed'){filled=result.state;break;}
     }
     if(filled.outdoorFixtures?.length===12)break;
   }
   assert.equal(filled.outdoorFixtures?.length,12);
   const bank=around(tile).find(point=>m.canWalk(world,point)&&!m.isIslandOutdoorOccupied(filled,point));
   assert(bank);
   reject(redo,at(filled,bank),undone.history,'limit');
 }
}
assert(pondCount>0&&fossilCount>0);
console.log('PASS 60 islands: outdoor Undo/Redo, exact cost/rotation, stale/failing states, 20 limit, current occupancy, no persisted history; '+JSON.stringify({pondCount,fossilCount}));

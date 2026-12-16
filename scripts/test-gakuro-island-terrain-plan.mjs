import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {constructionScenario,fixtureMoveScenario} from './fixtures/island-terrain-plan-scenario.mjs';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/terrainPlanActions';
 export * from './src/mini-games/gakuro-island/islandDistrictActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const at=new Date(2026,11,5,11).valueOf();
let n=0;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','construction-old','construction-new','construction-extra'])for(const type of ['pond','channel']){
 const {s,ops,expected}=constructionScenario(m,m,seed,at,type),h=m.createTerrainPlanHistory();
 const before=m.writeIslandSave(s),ready=m.stageTerrainPlan(s,h,ops);
 assert.equal(ready.code,'ready');assert.deepEqual(ready.state,expected);assert.equal(m.writeIslandSave(s),before);
 assert.equal(ready.state.energy,s.energy-(type==='pond'?3:4));
 assert.equal(ready.state.inventory.stone,s.inventory.stone-1);
 assert.equal(ready.state.inventory.wood,s.inventory.wood);
 assert.equal(ready.state.coins,s.coins);
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(ready.state)),ready.state);
 assert.equal(m.districtLayoutIssue(ready.state),null);
 const blocked=m.stageTerrainPlan({...s,energy:2},h,ops);
 assert.equal(blocked.code,'need-energy');assert.equal(blocked.history,h);assert.equal(blocked.state.energy,2);assert.deepEqual(blocked.state.inventory,s.inventory);
 const duplicate=m.stageTerrainPlan(s,h,[...ops,ops[1]]);assert.equal(duplicate.code,'invalid-plan');assert.equal(duplicate.state,s);
 const bad=m.stageTerrainPlan(s,h,[ops[0],ops[1],{kind:'path',style:'stone',point:{x:-10,z:0}}]);
 assert.notEqual(bad.code,'ready');assert.equal(bad.state,s);assert.equal(bad.history,h);
 const und=m.replayTerrainPlan(ready.state,ready.history,'undo');assert.equal(und.code,'undone');assert.deepEqual(und.state,s);
 const red=m.replayTerrainPlan(und.state,und.history,'redo');assert.equal(red.code,'redone');assert.deepEqual(red.state,ready.state);
 const moved={...ready.state,position:{x:1,z:1}};const stale=m.replayTerrainPlan(moved,ready.history,'undo');
 assert.notEqual(stale.code,'undone');assert.equal(stale.state,moved);assert.equal(stale.history,ready.history);
 const capped={...ready.state,inventory:{...ready.state.inventory,stone:999}};
 const full=m.replayTerrainPlan(capped,ready.history,'undo');assert.equal(full.code,'material-full');assert.equal(full.state,capped);
 const other={...ready.state,createdAt:ready.state.createdAt+1};
 assert.equal(m.replayTerrainPlan(other,ready.history,'undo').code,'history-conflict');
 const exhausted={...und.state,energy:1},redo=m.replayTerrainPlan(exhausted,und.history,'redo');
 assert.equal(redo.code,'need-energy');assert.equal(redo.state,exhausted);assert.equal(redo.history,und.history);
 const inverse=ops.map(op=>op.kind==='path'?{...op,style:null}:op.kind==='highland'?{...op,mode:'lower'}:{...op,mode:'fill'});
 const done=m.stageTerrainPlan(ready.state,ready.history,inverse);assert.equal(done.code,'ready');assert.deepEqual(done.state.customPaths,s.customPaths);
 assert.deepEqual(done.state.customPonds,s.customPonds);assert.deepEqual(done.state.customChannel,s.customChannel);assert.deepEqual(done.state.raisedTerrain,s.raisedTerrain);
 const returnWork=m.replayTerrainPlan(done.state,done.history,'undo');assert.deepEqual(returnWork.state,ready.state);
 n++;
}
for(const seed of ['ribbon-river','sunrise-mile','clover-shores'])for(const zone of ['west','cape']){
 const {s,ops,expected}=constructionScenario(m,m,seed,at,zone==='west'?'pond':'channel',zone);
 const empty=m.createTerrainPlanHistory(),placed=m.stageTerrainPlan(s,empty,ops),fixture=ops.at(-1).point;
 const ledger=['customPaths','customPonds','customChannel','raisedTerrain','outdoorFixtures','energy','inventory','coins'];
 assert.deepEqual(placed.state,expected);
 assert.equal(placed.state.inventory.wood,s.inventory.wood-3);
 assert.equal(placed.state.inventory.stone,s.inventory.stone-2);
 const blocked=m.stageTerrainPlan(placed.state,placed.history,[{kind:'path',point:fixture,style:'stone'}]);
 assert.notEqual(blocked.code,'ready');assert.equal(blocked.state,placed.state);assert.equal(blocked.history,placed.history);
 const pavement=ops.find(op=>op.kind==='path');
 const rotation=m.stageTerrainPlan(placed.state,placed.history,[{kind:'outdoor',mode:'rotate',point:fixture},{...pavement,style:null}]);
 assert.equal(rotation.code,'ready');assert.equal(rotation.state.outdoorFixtures[0].rotation,1);
 assert.equal(rotation.state.customPaths[pavement.point.x+','+pavement.point.z],undefined);
 const undoRotation=m.replayTerrainPlan(rotation.state,rotation.history,'undo');
 assert.equal(undoRotation.code,'undone');
 const undoBatch=m.replayTerrainPlan(undoRotation.state,undoRotation.history,'undo');
 assert.equal(undoBatch.code,'undone');
 const redoBatch=m.replayTerrainPlan(undoBatch.state,undoBatch.history,'redo');
 assert.equal(redoBatch.code,'redone');
 const reproduced=m.readIslandSave(m.writeIslandSave(redoBatch.state));
 assert.ok(reproduced);for(const k of ledger){assert.deepEqual(undoBatch.state[k],s[k],k);assert.deepEqual(reproduced[k],placed.state[k],k);}
 assert.equal(m.districtLayoutIssue(reproduced),null);
 const removed=m.stageTerrainPlan(reproduced,empty,[{kind:'outdoor',mode:'remove',point:fixture}]);assert.equal(removed.code,'ready');
 assert.equal(removed.state.outdoorFixtures,undefined);
 assert.deepEqual(m.replayTerrainPlan(removed.state,removed.history,'undo').state,reproduced);
 n++;
}
console.log('PASS',n,'mixed plans: path, pond/channel, highland, atomic failure, blocked or unrelated history, exact refunds, old save roundtrip, undo/redo, inverse, district doors');

for(const seed of ['ribbon-river','sunrise-mile','clover-shores','construction-extra']){
 const {s,move,path,ops,expected}=fixtureMoveScenario(m,m,seed,at);
 const h=m.createTerrainPlanHistory(),original=m.writeIslandSave(s);
 const moved=m.stageTerrainPlan(s,h,ops),fixture=s.outdoorFixtures[0];
 assert.equal(moved.code,'ready');assert.equal(m.writeIslandSave(s),original);
 assert.deepEqual(moved.state,expected);
 assert.deepEqual(moved.state.outdoorFixtures,[{...fixture,...move.destination}]);
 assert.equal(moved.state.energy,s.energy-2);
 assert.strictEqual(moved.state.inventory,s.inventory,'move does not rebuy the fixture');
 const undo=m.replayTerrainPlan(moved.state,moved.history,'undo');
 assert.equal(undo.code,'undone');assert.deepEqual(undo.state,s);
 const redo=m.replayTerrainPlan(undo.state,undo.history,'redo');
 assert.equal(redo.code,'redone');assert.deepEqual(redo.state,moved.state);
 const {lit,...dark}=moved.state.outdoorFixtures[0];
 const live={...moved.state,outdoorFixtures:[dark]};
 const undoDark=m.replayTerrainPlan(live,moved.history,'undo');
 assert.equal(undoDark.code,'undone');
 assert.equal(undoDark.state.outdoorFixtures[0].lit,undefined,'move undo retains current light');
 assert.equal(m.replayTerrainPlan(undoDark.state,undoDark.history,'redo').state.outdoorFixtures[0].lit,undefined);
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(redo.state)).outdoorFixtures,redo.state.outdoorFixtures);
 for(const [candidate,plan,code] of [
  [s,[...ops,{...path,point:move.point}],'invalid-plan'],
  [s,[...ops,{...path,point:move.destination}],'invalid-plan'],
  [s,[path,{...move,destination:s.position}],'too-far'],
  [{...s,energy:1},ops,'need-energy'],
  [{...s,customPaths:{[move.destination.x+','+move.destination.z]:'stone'}},ops,'occupied'],
 ]){
  const failed=m.stageTerrainPlan(candidate,h,plan);
  assert.equal(failed.code,code);assert.strictEqual(failed.state,candidate);assert.strictEqual(failed.history,h);
 }
 const conflict={...moved.state,customPaths:{...moved.state.customPaths,[move.point.x+','+move.point.z]:'stone'}};
 const blocked=m.replayTerrainPlan(conflict,moved.history,'undo');
 assert.equal(blocked.code,'occupied');assert.strictEqual(blocked.state,conflict);assert.strictEqual(blocked.history,moved.history);
}
console.log('PASS outdoor fixture relocation: four islands, two-tile overlap protection, one move charge, preserved turn/light, save, atomic rejection and undo/redo');

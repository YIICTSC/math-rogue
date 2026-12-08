import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {landmarkScenario} from './fixtures/island-terrain-landmarks.mjs';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/terrainPlanActions';
 export * from './src/mini-games/gakuro-island/islandCheckupStats';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const at=new Date(2026,11,5,11).valueOf();let cases=0;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores'])for(const kind of ['water','stairs','slope']){
 const {start,work,expected,point,top,uphill,channel}=landmarkScenario(m,m,seed,at,kind,kind);
 const h=m.createTerrainPlanHistory(),before=m.writeIslandSave(start);
 const applied=m.stageTerrainPlan(start,h,work);
 assert.equal(applied.code,'ready');assert.deepEqual(applied.state,expected);
 assert.equal(m.writeIslandSave(start),before);
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(applied.state)),applied.state);
 const needy={...start,energy:0};
 const blocked=m.stageTerrainPlan(needy,h,work);
 assert.equal(blocked.code,'need-energy');assert.equal(blocked.state,needy);assert.equal(blocked.history,h);
 const undo=m.replayTerrainPlan(applied.state,applied.history,'undo');assert.equal(undo.code,'undone');assert.deepEqual(undo.state,start);
 const redo=m.replayTerrainPlan(undo.state,undo.history,'redo');assert.equal(redo.code,'redone');assert.deepEqual(redo.state,applied.state);
 if(kind==='water'){
  assert.deepEqual(applied.state.customWaterfall,point);
  const duplicate=m.stageTerrainPlan(start,h,[...work,work.at(-1)]);assert.equal(duplicate.code,'invalid-plan');assert.equal(duplicate.state,start);
  const wrong=m.stageTerrainPlan(start,h,[{kind:'path',point,style:'stone'},work.at(-1)]);assert.equal(wrong.code,'invalid-plan');
  const inverse=[{kind:'waterfall',point,mode:'fall-remove'},{kind:'channel',cells:applied.state.customChannel,mode:'fill'}];
  const outOfOrder=m.stageTerrainPlan(applied.state,applied.history,[...inverse].reverse());
  assert.equal(outOfOrder.code,'remove-fall-first');assert.equal(outOfOrder.state,applied.state);
  const refill=m.stageTerrainPlan(applied.state,applied.history,inverse);
  assert.equal(refill.code,'ready');assert.equal(refill.state.customChannel,undefined);assert.equal(refill.state.customWaterfall,undefined);
  assert.deepEqual(m.replayTerrainPlan(refill.state,refill.history,'undo').state,applied.state);
  assert.equal(channel.length,2);
 }else{
  assert.equal(applied.state.highlandRamp.style??'slope',kind);
  const stats=m.islandCheckup(applied.state);
  assert.equal(stats.ramps,Number(kind==='slope'));assert.equal(stats.stairs,Number(kind==='stairs'));
  assert(stats.landscapeProgress.connections);
  const climbed=m.movePlayer(m.movePlayer(applied.state,uphill.dx,uphill.dz),uphill.dx,uphill.dz);
  assert.deepEqual(climbed.position,top);
  const unsafeUndo=m.replayTerrainPlan(climbed,applied.history,'undo');
  assert.equal(unsafeUndo.code,'would-block');assert.equal(unsafeUndo.state,climbed);assert.equal(unsafeUndo.history,applied.history);
  const remove=m.stageTerrainPlan(applied.state,applied.history,[{kind:'access',mode:'unaccess',point}]);
  assert.equal(remove.code,'ready');assert.equal(remove.state.highlandRamp,undefined);
  assert.deepEqual(m.replayTerrainPlan(remove.state,remove.history,'undo').state,applied.state);
 }
 cases++;
}
console.log('PASS '+cases+' island plans: waterfall alongside the same channel, stairs and slopes with paving, save/load, energy trough, one undo/redo, and blocked removal with a player on the hill.');

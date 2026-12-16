import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {terrainBridgeScenario} from './fixtures/island-terrain-bridge-scenario.mjs';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandTerrainPlanBridges';
export * from './src/mini-games/gakuro-island/terrainPlanActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const seed of ['ribbon-river','sunrise-mile','clover-shores']){
 const {start,choice,ops,expected}=terrainBridgeScenario(m,m,m,seed,Date.UTC(2026,11,5,11));
 const h=m.createTerrainPlanHistory(),base=m.writeIslandSave(start),placed=m.stageTerrainPlan(start,h,ops);
 assert.equal(placed.code,'ready');assert.deepEqual(placed.state,expected);assert.equal(m.writeIslandSave(start),base);
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(placed.state)),placed.state);
 assert.equal(placed.state.energy,start.energy-5);assert.equal(placed.state.inventory.wood,start.inventory.wood-6);
 assert.equal(placed.state.inventory.stone,start.inventory.stone-4);
 const undo=m.replayTerrainPlan(placed.state,placed.history,'undo');assert.deepEqual(undo.state,start);
 assert.deepEqual(m.replayTerrainPlan(undo.state,undo.history,'redo').state,placed.state);
 const poor={...start,inventory:{...start.inventory,wood:5}},poorDraft=m.stageTerrainPlan(poor,h,ops);
 assert.equal(poorDraft.state,poor);assert.equal(poorDraft.history,h);assert.equal(poorDraft.code,'not-enough');
 const overlap=m.stageTerrainPlan(start,h,[ops[1],{kind:'path',point:choice.water[0],style:'dirt'}]);
 assert.equal(overlap.code,'invalid-plan');assert.equal(overlap.state,start);
 assert.equal(m.getTerrainPlanBridges({...start,bambooExpedition:{...start.bambooExpedition,active:true}}).length,0);
 const dx=Math.sign(choice.end.x-choice.start.x),dz=Math.sign(choice.end.z-choice.start.z);
 assert.equal(m.movePlayer(start,dx,dz),start);
 let walked=m.movePlayer(placed.state,dx,dz);
 assert.deepEqual(walked.position,{x:choice.start.x+dx,z:choice.start.z+dz});
 const remove={...ops[1],mode:'bridge-remove'};
 const denied=m.stageTerrainPlan(walked,placed.history,[remove]);
 assert.equal(denied.code,'on-bridge');assert.equal(denied.state,walked);
 for(let i=1;i<=choice.water.length;i++)walked=m.movePlayer(walked,dx,dz);
 assert.deepEqual(walked.position,choice.end);
 const gone=m.stageTerrainPlan(walked,placed.history,[remove]);
 assert.equal(gone.code,'ready');assert.equal(gone.state.customBridges.length,0);
 assert.equal(m.movePlayer(gone.state,-dx,-dz),gone.state);
 assert.deepEqual(m.replayTerrainPlan(gone.state,gone.history,'undo').state,walked);
}
console.log('PASS 3 islands: one plan for the river span and an adjacent path, footing safety, resource rejection, atomic undo/redo, save parsing, crossing and removing the bridge.');

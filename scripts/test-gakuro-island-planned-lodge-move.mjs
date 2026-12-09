import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandLodgePlacement';
 export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
 export * from './src/mini-games/gakuro-island/islandLodgeMoveActions';
 export * from './src/mini-games/gakuro-island/terrainPlanActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
let covered=0;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','lodge-plan-quay']){
 const s=m.createIsland({mode:'real',seed,name:'島',playerName:'旅人'},new Date(2026,11,4,11).valueOf());
 const world=m.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
 const q=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const base={...s,position:{x:q.x,z:q.z},coins:93,energy:19,inventory:{...s.inventory,wood:3}};
 const draft=m.planIslandLodgePlacement(base);if(draft.code!=='placeable')continue;
 const before={...base,lodgeConstruction:{version:1,origin:draft.plan.origin},lodgeBookmark:draft.plan.origin,
  lodgeStay:{day:1,theme:'lamplight'},lodgeStayHistory:[{day:1,theme:'lamplight'}]};
 const h=m.createTerrainPlanHistory(),survey=m.surveyIslandLodgeMoves(before), site=survey?.choices[0];
 if(!site)continue;
 const op={kind:'lodge-move',from:survey.before.origin,point:site.origin},grid=[-1,0,1].flatMap(x=>[-1,0,1].map(z=>({x:q.x+x,z:q.z+z})));
 const path=grid.map(point=>({kind:'path',style:'dirt',point})).find(p=>m.stageTerrainPlan(before,h,[p,op]).code==='ready');
 if(!path)continue;
 const after=m.stageTerrainPlan(before,h,[path,op]);assert.equal(after.code,'ready');
 assert.deepEqual(after.state.lodgeConstruction.origin,site.origin);assert.notDeepEqual(after.state.customPaths,before.customPaths);
 assert.equal(m.inspectIslandLodgeConstruction(after.state).code,'active');
 assert.deepEqual(after.state.lodgeStayHistory,before.lodgeStayHistory);assert.equal(after.state.coins,before.coins);
 const saved=m.readIslandSave(m.writeIslandSave(after.state));assert.deepEqual(saved.lodgeConstruction,after.state.lodgeConstruction);
 const undo=m.replayTerrainPlan(saved,after.history,'undo');assert.equal(undo.code,'undone');
 assert.deepEqual(undo.state.lodgeConstruction,before.lodgeConstruction);assert.deepEqual(undo.state.customPaths,before.customPaths);
 assert.equal(undo.state.energy,before.energy);
 const redo=m.replayTerrainPlan(undo.state,undo.history,'redo');assert.equal(redo.code,'redone');
 assert.deepEqual(redo.state.lodgeConstruction,after.state.lodgeConstruction);
 assert.deepEqual(redo.state.customPaths,after.state.customPaths);
 const stale=m.replayTerrainPlan({...saved,lodgeConstruction:before.lodgeConstruction},after.history,'undo');
 assert.equal(stale.code,'history-conflict');assert.deepEqual(stale.state.lodgeConstruction,before.lodgeConstruction);
 for(const point of [site.front,site.footprint.at(-1)]){
  const bad=m.stageTerrainPlan(before,h,[{...path,point},op]);assert.equal(bad.code,'invalid-plan');assert.equal(bad.state,before);assert.equal(bad.history,h);
 }
 const dup=m.stageTerrainPlan(before,h,[op,op]);assert.equal(dup.code,'invalid-plan');assert.equal(dup.state,before);
 covered++;console.log('PASS',seed,'lodge + path atomic state, entry safety, undo and redo');
}
assert(covered>=2,'two island layouts must exercise the combined path');

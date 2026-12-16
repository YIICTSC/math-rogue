import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandLodgePlacement';
 export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
 export * from './src/mini-games/gakuro-island/islandLodgeRuntimeSafety';
 export * from './src/mini-games/gakuro-island/islandLodgeMoveActions';
 export * from './src/mini-games/gakuro-island/terrainPlanActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
let covered=0;
// The legacy layouts can have an initial pad but no second safe site. Keep
// testing them and add the distinct generated layout from the lodge-move QA.
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','lodge-plan-quay','move-island-0']){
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
 assert.deepEqual(saved.customPaths,after.state.customPaths);
 const traversal=m.createIslandLodgeTraversal(saved);
 assert.equal(traversal.view.code,'active');
 assert(m.isLodgeConstructionEntrance(traversal.view,site.front));
 assert.deepEqual(m.lodgeConstructionExit(traversal.view),site.front);
 assert(site.footprint.every(traversal.blocks));
 assert(!traversal.blocks(site.front));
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


// Origin and approach produced and saved by the published 3354554 Island
// planner before the expanded roster made Suzuna cross its front at 12:07.
const legacyOrigin={x:10,z:6},legacyFront={x:11,z:8};
const legacyBase=m.createIsland({mode:'real',seed:'ribbon-river',name:'島',playerName:'旅人'},new Date(2026,11,4,11).valueOf());
const legacyWorld=m.getIslandForState(legacyBase),hall=legacyWorld.entities.find(e=>e.id==='hall');
const legacyPosition=legacyWorld.tiles.find(p=>m.canWalk(legacyWorld,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
const legacyRaw=m.writeIslandSave({...legacyBase,position:{x:legacyPosition.x,z:legacyPosition.z},
 lodgeConstruction:{version:1,origin:legacyOrigin},lodgeBookmark:legacyOrigin,
 lodgeStay:{day:1,theme:'lamplight'},lodgeStayHistory:[{day:1,theme:'lamplight'}]});
const legacy=m.readIslandSave(legacyRaw);
assert.deepEqual(legacy.lodgeConstruction.origin,legacyOrigin);
assert.deepEqual(legacy.lodgeStayHistory,[{day:1,theme:'lamplight'}]);
const legacyScene=m.createIslandLodgeTraversal(legacy);
assert.equal(legacyScene.view.code,'active');
assert(m.isLodgeConstructionEntrance(legacyScene.view,legacyFront));
assert.deepEqual(m.lodgeConstructionExit(legacyScene.view),legacyFront);
assert(legacyScene.view.plan.footprint.every(legacyScene.blocks));
const previous=legacyScene.view.plan.hallRoute.at(-2);
const stepped=m.movePlayer({...legacy,position:previous},legacyFront.x-previous.x,legacyFront.z-previous.z,legacyScene.blocks);
assert.deepEqual(stepped.position,legacyFront);
assert.deepEqual(m.movePlayer(stepped,previous.x-legacyFront.x,previous.z-legacyFront.z,legacyScene.blocks).position,previous);
const sameCell=(a,b)=>a.x===b.x&&a.z===b.z;
const routeCollision={...legacy,mode:'play',clockMinutes:727};
assert(m.getResidents(routeCollision,'all-routes').some(npc=>npc.id==='suzuna'&&sameCell(npc,legacyFront)),
 'The new catalogue really reserves this original doorway in the unmodified route.');
assert.equal(m.assessIslandLodgePlacement({...legacy,lodgeConstruction:undefined},legacyOrigin).code,'occupied',
 'A new construction may not take a resident route protected by the standard survey.');
for(const minute of [0,419,420,480,719,720,725,726,727,728,900,1095,1260,1439]){
 const active=m.getResidents({...routeCollision,clockMinutes:minute});
 assert(active.every(npc=>!legacyScene.blocks(npc)&&!sameCell(npc,legacyFront)),
  'Visible residents must detour around both the restored building and entrance.');
}
assert.equal(m.inspectIslandLodgeConstruction({...legacy,customPaths:{'11,8':'dirt'}}).code,'blocked',
 'Only the soft resident route is ignored, not an existing hard user edit.');
console.log('PASS 3354554 legacy lodging survives new resident routes: entrance, exit, collision, hard occupancy and NPC detour');

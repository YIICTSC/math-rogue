import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandLifeGuideStats';
 export * from './src/mini-games/gakuro-island/islandPaths';
 export * from './src/mini-games/gakuro-island/islandDistrictActions';
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionData';
 export * from './src/mini-games/gakuro-island/fishCatalog';
 export * from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','guide-a','guide-b','guide-c','guide-d','guide-e']){
 const state=m.createIslandWithFacilityPlan({seed,name:'島',playerName:'ひなた',mode:'real'},0);
 const report=m.islandLifeGuide(state);
 assert.equal(report.areas.length,11);assert.equal(report.progress.stage,0);
 assert.equal(report.ready,0);assert.equal(report.next,3);assert.equal(report.entries,1);assert.equal(report.entrances,1);
 assert.equal(report.counts.landscape,0);assert.equal(report.counts.services,1);
 const world=m.getIslandForState(state),h=world.entities.find(e=>e.id==='hall');
 const pos=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
 const withMilestones={...state,position:{x:pos.x,z:pos.z},
   gathered:Object.fromEntries(world.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),
   fishLog:Object.fromEntries(m.FISH_IDS.slice(0,6).map(id=>[id,1])),
   recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)}};
 const max=m.islandLifeGuide(withMilestones);
 assert.equal(max.progress.stage,4);assert.equal(max.next,null);assert.equal(max.ready,m.CONSTRUCTIBLE_FACILITIES.length);
 const id='facility-park';
 const lot=m.listConstructionParcels(withMilestones,id).find(({lot})=>m.prepareFacilityConstruction(withMilestones,m.constructionChoice(withMilestones,id,lot)).code==='built');
 assert(lot);const buildResult=m.prepareFacilityConstruction(withMilestones,m.constructionChoice(withMilestones,id,lot.lot));
 const built=buildResult.next;
 const builtReport=m.islandLifeGuide(built);
 const withObservations=m.islandLifeGuide({...built,plantDonations:{carrot:true},highlandRamp:{x:0,z:0,direction:'north',style:'stairs'}});
 assert.equal(withObservations.counts.museum,builtReport.counts.museum+1);
 assert.equal(withObservations.counts.routes,builtReport.counts.routes+1);
 assert.deepEqual(withObservations.progress,builtReport.progress,'journal measurements must not change unlocks');
 assert.equal(builtReport.ready,max.ready-1);assert.equal(builtReport.entries,2);assert.equal(builtReport.entrances,2);
 assert.deepEqual(m.islandLifeGuide(m.readIslandSave(m.writeIslandSave(built))),builtReport);
 const path=world.tiles.find(p=>m.previewIslandPath({...built,position:p},p,'dirt').code==='placeable'&&m.districtRoutes(built).reachable.has(p.x+','+p.z));
 assert(path);
 const detached={...built,customPaths:{[path.x+','+path.z]:'dirt'},outdoorFixtures:[{x:path.x+2,z:path.z,fixture:'outdoor-bench',rotation:0}]};
 assert.equal(m.islandLifeGuide(detached).decoratedPaths,0);
 const coupled={...detached,outdoorFixtures:[{x:path.x+1,z:path.z,fixture:'outdoor-bench',rotation:0}]};
 const before=JSON.stringify(coupled),finished=m.islandLifeGuide(coupled);
 assert.equal(finished.decoratedPaths,1);
 assert.equal(finished.counts.landscape,1);
 assert.deepEqual(finished.progress,builtReport.progress);
 assert.equal(finished.ready,builtReport.ready);
 assert.equal(JSON.stringify(coupled),before);
 assert.equal(m.islandLifeGuide({...coupled,customPaths:{}}).counts.landscape,0);
}
console.log('PASS 8 seeds: all 11 read-only viewpoints, unlock/explicit construction, valid walking routes, isolated/decorated paths, save/reload.');

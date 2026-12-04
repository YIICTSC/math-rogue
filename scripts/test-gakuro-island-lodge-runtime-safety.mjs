import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandLodgePlacement';
 export * from './src/mini-games/gakuro-island/islandLodgeBookmark';
 export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
 export * from './src/mini-games/gakuro-island/islandLodgeRuntimeSafety';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const {createIsland,readIslandSave,writeIslandSave,canStepIslandSurface,movePlayer,
 planIslandLodgePlacement,lodgeBookmarkOwner,prepareIslandLodgeConstruction,
 createIslandLodgeTraversal,guardIslandLodgeGeometryEdit}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z, adjacent=p=>[{x:p.x+1,z:p.z},{x:p.x-1,z:p.z},{x:p.x,z:p.z+1},{x:p.x,z:p.z-1}];
const history=Object.freeze({index:5}),nextHistory=Object.freeze({index:4});
let admitted=0,unavailable=0,verifiedMoves=0;
for(const [i,seed] of ['clover-shores',...Array.from({length:60},(_,j)=>'runtime-safety-'+j)].entries()){
 const legacy=createIsland({mode:i%2?'real':'play',seed,name:'Test island',playerName:'Traveler'},0);
 assert.equal(createIslandLodgeTraversal(legacy).view.code,'none');
 const survey=planIslandLodgePlacement(legacy);
 if(survey.code!=='placeable'){unavailable++;continue}
 const {origin}=survey.plan,recorded={...legacy,lodgeBookmark:origin};
 const built=prepareIslandLodgeConstruction(recorded,{owner:lodgeBookmarkOwner(recorded),expectedOrigin:origin});
 assert.equal(built.code,'ready');
 const live=readIslandSave(writeIslandSave(built.state));
 const {view,blocks}=createIslandLodgeTraversal(live);
 assert.equal(view.code,'active'); admitted++;
 const {footprint,front,hallRoute}=view.plan;
 const preFront=hallRoute.at(-2);
 assert.ok(canStepIslandSurface(live,preFront,front,blocks));
 assert.ok(canStepIslandSurface(live,front,preFront,blocks));
 for(const to of footprint){
   assert.ok(blocks(to));
   for(const from of adjacent(to)){
     assert.equal(canStepIslandSurface(live,from,to,blocks),false);
     assert.equal(canStepIslandSurface(live,to,from,blocks),false);
     if(canStepIslandSurface(live,from,to)&&!blocks(from)){
       const standing={...live,position:from};
       const active=createIslandLodgeTraversal(standing);
       assert.equal(movePlayer(standing,to.x-from.x,to.z-from.z,active.blocks),standing);
       assert.deepEqual(movePlayer(standing,to.x-from.x,to.z-from.z).position,to);
       verifiedMoves++;
     }
   }
 }
 assert.equal(blocks(front),false);
 for(const p of [front,footprint[0]]){
   const conflicted={...live,customPaths:{...live.customPaths,[key(p)]:'dirt'}};
   const rejected=guardIslandLodgeGeometryEdit(live,history,conflicted,nextHistory);
   assert.equal(rejected.code,'would-block'); assert.equal(rejected.state,live); assert.equal(rejected.history,history);
   const restored=readIslandSave(writeIslandSave(conflicted));
   const blocked=createIslandLodgeTraversal(restored);
   // Existing v1 loader strips invalid paths (including sand); do not reinterpret those as persistent conflicts.
   if(restored.customPaths[key(p)]) {
     assert.equal(blocked.view.code,'blocked'); assert.ok(footprint.every(t=>!blocked.blocks(t)));
   }else assert.equal(blocked.view.code,'active');
   assert.deepEqual(restored.lodgeConstruction,live.lodgeConstruction);
   const recovery=guardIslandLodgeGeometryEdit(restored,history,live,nextHistory);
   assert.equal(recovery.code,'ready'); assert.equal(recovery.state,live); assert.equal(recovery.history,nextHistory);
 }
 const occupant={...live,position:footprint[0]},stranded=createIslandLodgeTraversal(occupant);
 assert.equal(stranded.view.code,'blocked');
 assert.ok(!stranded.blocks(occupant.position));
 assert.equal(guardIslandLodgeGeometryEdit(live,history,{...live,lodgeConstruction:undefined},nextHistory).code,'changed-record');
 assert.equal(guardIslandLodgeGeometryEdit(live,history,{...live,seed:'other-slot'},nextHistory).code,'changed-record');
 assert.equal(guardIslandLodgeGeometryEdit(legacy,history,{...legacy,energy:1},nextHistory).code,'ready');
}
assert(admitted>=30&&unavailable>=1&&verifiedMoves>admitted);
console.log(`Lodge runtime safety: ${admitted} active sites, ${unavailable} unavailable, ${verifiedMoves} blocked discrete edges, stable front and retained rejected histories`);

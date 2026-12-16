import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{contents:`
 export {createIsland,getIsland,getTile,readIslandSave,writeIslandSave} from './src/mini-games/gakuro-island/engine';
 export {planIslandLodgePlacement,assessIslandLodgePlacement} from './src/mini-games/gakuro-island/islandLodgePlacement';
 export {lodgeBookmarkOwner} from './src/mini-games/gakuro-island/islandLodgeBookmark';
 export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
 export * from './src/mini-games/gakuro-island/islandLodgeConstructionData';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const {createIsland,getIsland,getTile,readIslandSave,writeIslandSave,planIslandLodgePlacement,assessIslandLodgePlacement,lodgeBookmarkOwner,
 prepareIslandLodgeConstruction,inspectIslandLodgeConstruction,lodgeConstructionZone,isLodgeConstructionEntrance,lodgeConstructionExit,
 lodgeConstructionEditIssue,parseIslandLodgeConstruction,sameIslandLodgeConstruction}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const make=(seed,mode='real')=>createIsland({seed,mode,name:'Test island',playerName:'Traveler'},0);
let accepted=0,untouched=0,fixture;
for(const mode of ['real','play'])for(const name of ['sunrise-mile','ribbon-river','clover-shores',...Array.from({length:8},(_,i)=>'lodge-survey-0'+i)]){
 const state=make(name,mode),survey=planIslandLodgePlacement(state);
 assert.equal(inspectIslandLodgeConstruction(state).code,'none');
 if(survey.code!=='placeable'){untouched++;continue;}
 const origin=survey.plan.origin,bookmarked={...state,lodgeBookmark:origin};
 const req={owner:lodgeBookmarkOwner(state),expectedOrigin:origin};
 assert.equal(prepareIslandLodgeConstruction(state,req).code,'unbookmarked');
 assert.equal(inspectIslandLodgeConstruction(readIslandSave(writeIslandSave(bookmarked))).code,'none','bookmarks never implicitly build');
 const before=JSON.stringify(bookmarked),built=prepareIslandLodgeConstruction(Object.freeze(bookmarked),req);
 assert.equal(built.code,'ready');
 assert.equal(JSON.stringify(bookmarked),before);
 const {lodgeConstruction,...remaining}=built.state;
 assert.deepEqual(remaining,bookmarked,'all non-construction state is unchanged');
 assert.deepEqual(lodgeConstruction,{version:1,origin});
 const loaded=readIslandSave(writeIslandSave(built.state));
 assert.deepEqual(loaded.lodgeConstruction,lodgeConstruction);
 assert.deepEqual(prepareIslandLodgeConstruction(loaded,req),{code:'already-built',state:loaded});
 const live=inspectIslandLodgeConstruction(loaded);
 assert.equal(live.code,'active');
 assert.equal(live.plan.footprint.length,6);
 for(const p of live.plan.footprint)assert.equal(lodgeConstructionZone(live,p),'footprint');
 assert.equal(lodgeConstructionZone(live,live.plan.front),'front');
 assert.equal(lodgeConstructionZone(live,getIsland(name).spawn),null);
 assert.equal(isLodgeConstructionEntrance(live,live.plan.front),true);
 assert.deepEqual(lodgeConstructionExit(live),live.plan.front);
 const standing={...loaded,position:live.plan.front};
 assert.notEqual(assessIslandLodgePlacement(standing,origin).code,'placeable','fresh construction still protects the current tile');
 assert.equal(inspectIslandLodgeConstruction(standing).code,'active','standing on the existing front is legal');
 const stranded={...loaded,position:live.plan.footprint[0]};
 assert.equal(inspectIslandLodgeConstruction(stranded).code,'blocked');
 assert.equal(lodgeConstructionExit(inspectIslandLodgeConstruction(stranded)),null);
 assert.deepEqual(readIslandSave(writeIslandSave(stranded)).position,stranded.position,'no legacy player teleport');
 assert.equal(make(name,mode).lodgeConstruction,undefined);
 if(['grass','plaza'].includes(getTile(getIsland(name),live.plan.front.x,live.plan.front.z).terrain))fixture={state,bookmarked,req,loaded,live};
 accepted++;
}
assert(accepted>=8&&untouched>=2);
const {state,bookmarked,req,loaded,live}=fixture;
assert.equal(prepareIslandLodgeConstruction(bookmarked,{...req,owner:{...req.owner,createdAt:60}}).code,'stale');
assert.equal(prepareIslandLodgeConstruction(bookmarked,{...req,owner:{...req.owner,mode:'invalid'}}).code,'stale');
assert.equal(prepareIslandLodgeConstruction(bookmarked,{...req,expectedOrigin:{x:999,z:1}}).code,'stale');
assert.equal(prepareIslandLodgeConstruction({...bookmarked,bambooExpedition:{...state.bambooExpedition,active:{}}},req).code,'away');
assert.equal(prepareIslandLodgeConstruction({...bookmarked,position:live.plan.footprint[1]},req).code,'occupied');
assert.equal(prepareIslandLodgeConstruction({...bookmarked,position:live.plan.front},req).code,'occupied');
const key=p=>p.x+','+p.z;
for(const point of [live.plan.footprint[0],live.plan.front]){
 const conflicting={...loaded,customPaths:{[key(point)]:'dirt'}};
 const restored=readIslandSave(writeIslandSave(conflicting));
 assert.equal(restored.customPaths[key(point)],'dirt');
 assert.deepEqual(restored.lodgeConstruction,loaded.lodgeConstruction,'blocked record persisted without moving');
 const blocked=inspectIslandLodgeConstruction(restored);
 assert.equal(blocked.code,'blocked');
 assert.equal(lodgeConstructionZone(blocked,point),null);
 assert.equal(lodgeConstructionExit(blocked),null);
 assert.deepEqual(prepareIslandLodgeConstruction(restored,req),{code:'already-built',state:restored});
 assert.equal(lodgeConstructionEditIssue(loaded,conflicting),'would-block');
 assert.equal(lodgeConstructionEditIssue(conflicting,loaded),null,'repair same record');
}
assert.equal(lodgeConstructionEditIssue(loaded,{...loaded,lodgeConstruction:undefined}),'changed-record');
assert.equal(lodgeConstructionEditIssue(loaded,{...loaded,lodgeConstruction:{version:1,origin:{x:1,z:1}}}),'changed-record');
assert.equal(lodgeConstructionEditIssue(loaded,{...loaded,inventory:{...loaded.inventory}}),null);
assert(sameIslandLodgeConstruction(loaded.lodgeConstruction,JSON.parse(JSON.stringify(loaded)).lodgeConstruction));
assert(!sameIslandLodgeConstruction(loaded.lodgeConstruction,undefined));
for(const raw of [null,[],{}, {version:2,origin:req.expectedOrigin},{version:1,origin:{x:1,z:26}},
 {version:1,origin:{x:'2',z:2}},{version:1,origin:{x:Infinity,z:2}},{version:1,origin:{x:3.2,z:2}}]){
 assert.equal(parseIslandLodgeConstruction(raw,33,27),undefined);
 const bad=JSON.parse(writeIslandSave(loaded));bad.state.lodgeConstruction=raw;
 const clean=readIslandSave(JSON.stringify(bad));
 assert.equal(clean.lodgeConstruction,undefined);
 assert.deepEqual(clean.lodgeBookmark,loaded.lodgeBookmark);
 assert.deepEqual(clean.inventory,loaded.inventory);
}
console.log(`PASS lodge construction: ${accepted} explicit sites, ${untouched} unavailable preserved, idempotent owner/coordinate CAS, v1 round-trip and conflict, active zone/front/exit, and safe edit checks`);

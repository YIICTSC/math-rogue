import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
 export {createIsland,readIslandSave,writeIslandSave,getIslandForState} from './src/mini-games/gakuro-island/engine';
 export {planIslandLodgePlacement,assessIslandLodgePlacement} from './src/mini-games/gakuro-island/islandLodgePlacement';
 export * from './src/mini-games/gakuro-island/islandLodgeBookmark';
 export * from './src/mini-games/gakuro-island/islandLodgeBookmarkData';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const {createIsland,readIslandSave,writeIslandSave,getIslandForState,planIslandLodgePlacement,assessIslandLodgePlacement,
 lodgeBookmarkOwner,prepareLodgeBookmarkChange,parseIslandLodgeBookmark}=
 await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const template={seed:'ribbon-river',mode:'real',name:'Island',playerName:'Traveler'};
const initial=createIsland(template,0),plan=planIslandLodgePlacement(initial);
assert.equal(plan.code,'placeable');
const target=plan.plan.origin;
const owner=lodgeBookmarkOwner(initial);
const remember={action:'remember',owner,expected:null,origin:target};
const next=prepareLodgeBookmarkChange(initial,remember);
assert.equal(next.code,'ready');
assert.equal(initial.lodgeBookmark,undefined);
assert.deepEqual(next.state.lodgeBookmark,target);
const {lodgeBookmark,...ordinary}=next.state;
assert.deepEqual(ordinary,initial);
const raw=writeIslandSave(next.state),read=readIslandSave(raw);
assert.deepEqual(read.lodgeBookmark,target);
assert.equal(readIslandSave(writeIslandSave(initial)).lodgeBookmark,undefined,'old v1 and clean new slot');
assert.equal(createIsland(template,0).lodgeBookmark,undefined,'new island even with equal seed and creation minute');
assert.equal(prepareLodgeBookmarkChange(read,remember).code,'stale');
assert.equal(prepareLodgeBookmarkChange({...initial,mode:'play'},remember).code,'stale');
assert.equal(prepareLodgeBookmarkChange({...initial,seed:'sunrise-mile'},remember).code,'stale');
assert.equal(prepareLodgeBookmarkChange({...initial,createdAt:60},remember).code,'stale');
assert.equal(prepareLodgeBookmarkChange({...initial,position:target},remember).code,'unavailable');
assert.equal(prepareLodgeBookmarkChange(initial,{...remember,origin:{x:Infinity,z:0}}).code,'unavailable');
const key=target.x+','+target.z;
const edited={...next.state,customPaths:{[key]:'dirt'}};
const stale=readIslandSave(writeIslandSave(edited));
assert.deepEqual(stale.lodgeBookmark,target,'later edits do not migrate or trim the old bookmark');
assert.equal(stale.customPaths[key],'dirt');
assert.notEqual(assessIslandLodgePlacement(stale,stale.lodgeBookmark).code,'placeable');
const newPlan=planIslandLodgePlacement(stale);
if(newPlan.code==='placeable'){
 assert.notDeepEqual(newPlan.plan.origin,target);
 const replacement=prepareLodgeBookmarkChange(stale,{...remember,expected:target,origin:newPlan.plan.origin});
 assert.equal(replacement.code,'ready');
 assert.deepEqual(replacement.state.lodgeBookmark,newPlan.plan.origin);
 assert.deepEqual(replacement.state.customPaths,stale.customPaths);
 assert.deepEqual(stale.lodgeBookmark,target,'survey/preparation is non-mutating');
}
const removed=prepareLodgeBookmarkChange(stale,{action:'forget',owner,expected:target});
assert.equal(removed.code,'ready');
assert.equal(readIslandSave(writeIslandSave(removed.state)).lodgeBookmark,undefined);
assert.deepEqual(removed.state.customPaths,stale.customPaths);
const world=getIslandForState(initial);
const boundary={x:world.width-3,z:world.height-3};
assert.deepEqual(parseIslandLodgeBookmark(boundary,world.width,world.height),boundary);
assert.deepEqual(readIslandSave(writeIslandSave({...next.state,lodgeBookmark:boundary})).lodgeBookmark,boundary,
 'the world-edge bookmark survives save/reload even when it is not a buildable site');
for(const invalid of [{x:world.width-2,z:0},{x:1,z:world.height-2},{x:Infinity,z:0},{x:1.35,z:2},
 {x:-1,z:0},{x:'2',z:2},[],null,{},'3,1']){
 assert.equal(parseIslandLodgeBookmark(invalid,world.width,world.height),undefined);
 const payload=JSON.parse(raw);payload.state.lodgeBookmark=invalid;
 const result=readIslandSave(JSON.stringify(payload));
 assert(result&&result.lodgeBookmark===undefined);
 assert.deepEqual(result.inventory,initial.inventory);
}
console.log('PASS lodge bookmark: exact candidate and slot, one optional v1 field, stale coordinate survives edits, explicit replace/remove, malformed/old/fresh saves, no resource or position changes');

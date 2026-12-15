import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
 export {createIsland,readIslandSave,writeIslandSave,islandOutdoorContext} from './src/mini-games/gakuro-island/engine';
 export {createIslandVisitHostPreview} from './src/mini-games/gakuro-island/islandVisitPreview';
 export * from './src/mini-games/gakuro-island/islandVisitCottageProposal';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const {createIsland,readIslandSave,writeIslandSave,islandOutdoorContext,createIslandVisitHostPreview,
 captureIslandCottageLayout,reviewIslandCottageMarker,prepareApprovedIslandCottageMarker,
}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const state=Object.freeze(createIsland({seed:'ribbon-river',name:'Private island',playerName:'Private host',mode:'real'},100));
const world=islandOutdoorContext(state).walk,preview=createIslandVisitHostPreview(world,'whole'),session={};
const layout=captureIslandCottageLayout(state,'whole',preview,session);
assert(layout);
assert.equal(captureIslandCottageLayout(state,'near',preview,session),null);
assert.equal(captureIslandCottageLayout(state,'whole',{...preview,terrain:preview.terrain.slice(1)},session),null);
const draft=Object.freeze({revision:0,markers:Object.freeze([])});
const roomAt=(tile)=>({revision:4,session,plots:[{tile,seat:2,style:'mint'}]});
const approve=(room,d,r,s=state,intent='confirm')=>prepareApprovedIslandCottageMarker(s,room,d,r,intent);
const spawn=state.position.z*world.width+state.position.x;
assert.equal(reviewIslandCottageMarker(state,layout,roomAt(spawn),draft,spawn),null);
let room,review;
for(let i=0;i<preview.terrain.length;i++){
 room=roomAt(i);
 review=reviewIslandCottageMarker(state,layout,room,draft,i);
 if(review)break;
}
assert(review,'canonical Island must have at least one valid plot');
const baseline=writeIslandSave(state);
assert.equal(approve(room,draft,review,state,'cancel').code,'cancelled');
assert.equal(approve({...room,revision:5},draft,review).code,'stale-room');
assert.equal(approve({...room,session:{}},draft,review).code,'stale-room');
assert.equal(approve({...room,plots:[{...room.plots[0],seat:3}]},draft,review).code,'stale-room');
assert.equal(approve({...room,plots:[{...room.plots[0],seat:null}]},draft,review).code,'stale-room');
assert.equal(approve(room,draft,{...review}).code,'stale-room');
assert.equal(approve(room,{...draft,revision:1},review).code,'stale-draft');
assert.equal(approve(room,{...draft,markers:[review.marker]},review).code,'stale-draft');
assert.equal(approve(room,draft,review,{...state,seed:'sunrise-mile'}).code,'stale-layout');
assert.equal(approve(room,draft,review,{...state,customPaths:{[review.marker.x+','+review.marker.z]:'brick'}}).code,'occupied');
assert.equal(approve(room,draft,review,{...state,position:{x:review.marker.x,z:review.marker.z}}).code,'occupied');
assert.equal(approve(room,draft,review,{...state,outdoorFixtures:[{x:review.marker.x,z:review.marker.z,fixture:'low-fence',rotation:0}]}).code,'occupied');
const fixture={x:review.marker.x,z:review.marker.z,fixture:'low-fence',rotation:0};
const occupiedAtStart=captureIslandCottageLayout({...state,outdoorFixtures:[fixture]},'whole',preview,session);
assert(occupiedAtStart);
assert.equal(reviewIslandCottageMarker(state,occupiedAtStart,room,draft,room.plots[0].tile),null);
const ready=approve(room,draft,review);
assert.deepEqual(ready,{code:'ready',expectedRevision:0,next:{revision:1,markers:[review.marker]}});
assert.deepEqual(Object.keys(ready.next.markers[0]).sort(),['style','x','z']);
assert(Object.isFrozen(ready.next.markers[0]));
assert.equal(approve(room,ready.next,review).code,'stale-draft');
assert.equal(writeIslandSave(state),baseline,'approval cannot modify the host save or inventory');
assert.equal(readIslandSave(baseline).playerName,state.playerName);
console.log('Host confirmation, exact room/session, existing occupancy, CAS/replay and unchanged legacy save passed.');

import assert from 'node:assert/strict';
import {build} from 'esbuild';
const src='src/mini-games/gakuro-fantasia/';
const bundle=await build({stdin:{contents:"export * from './"+src+"fantasiaAtlas'; export * from './"+src+"fantasiaEngine'",resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const {ATLAS_MARKERS,createAtlas,discoverAtlas,atlasTravel,atlasBearing,fantasiaLocation}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const initial=createAtlas();
assert.equal(new Set(ATLAS_MARKERS.map(m=>m.region)).size,5);
for(const m of ATLAS_MARKERS){
 const snapshot={position:{x:15,z:30,yaw:0,pitch:0},grounded:true};
 assert.equal(atlasTravel(initial,m.id,snapshot,false),null);
 const state=discoverAtlas(initial,m);
 assert.equal(discoverAtlas(state,m),state);
 assert.deepEqual(createAtlas(JSON.parse(JSON.stringify(state))),state);
 assert.equal(atlasTravel(state,m.id,snapshot,true),null);
 assert.equal(atlasTravel(state,m.id,{...snapshot,grounded:false},false),null);
 const p=atlasTravel(state,m.id,snapshot,false);
 assert.ok(p,m.id);
 assert.equal(fantasiaLocation(p.x,p.z),m.region);
 assert.equal(atlasTravel(state,m.id,{position:p,grounded:true},false),null);
}
for(const waypoint of [{x:-7,z:10},{x:NaN,z:1},{x:89,z:0}])assert.deepEqual(createAtlas({waypoint,discovered:['fake']}),initial);
const pin=createAtlas({waypoint:{x:0,z:23}});
assert.equal(atlasBearing(pin,{x:0,z:30,yaw:0}).angle,0);
assert.equal(discoverAtlas(pin,pin.waypoint).waypoint,null);
console.log('Atlas PASS:',ATLAS_MARKERS.length,'destinations across five regions');

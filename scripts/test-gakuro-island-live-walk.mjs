import assert from 'node:assert/strict';
import {build} from 'esbuild';

const result=await build({entryPoints:['src/mini-games/gakuro-island/islandVisitLiveWalk.ts'],bundle:true,platform:'node',format:'esm',write:false});
const {LIVE_WALK_DELAY,readIslandVisitLiveMove,readIslandVisitLiveView,startIslandVisitLiveWalk,stepIslandVisitLiveWalk}=await import(
 'data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const map=Object.freeze({version:1,access:'view-only',width:3,height:3,terrain:Object.freeze([
 'sea','sand','sea',
 'grass','plaza','river',
 'sea','bridge','sea',
])});
const start={x:1,z:1},camp={x:0,z:1,style:'mint'};
assert.equal(LIVE_WALK_DELAY,250);
assert.deepEqual(startIslandVisitLiveWalk(map,[camp]),start);
assert.equal(startIslandVisitLiveWalk(map,[camp],{x:2,z:1}),null);
assert.equal(startIslandVisitLiveWalk(map,[camp],camp),null);
assert.deepEqual(stepIslandVisitLiveWalk(map,start,'up',[]),{x:1,z:0});
assert.deepEqual(stepIslandVisitLiveWalk(map,start,'down',[]),{x:1,z:2});
assert.equal(stepIslandVisitLiveWalk(map,start,'left',[camp]),start);
assert.equal(stepIslandVisitLiveWalk(map,start,'right',[]),start);
assert.equal(stepIslandVisitLiveWalk(map,start,'up',[],()=>false),start);
assert.deepEqual(stepIslandVisitLiveWalk(map,start,'up',[],(from,to)=>from.z-to.z===1),{x:1,z:0});
assert.equal(readIslandVisitLiveMove({type:'live-move',direction:'up'}),'up');
assert.equal(readIslandVisitLiveMove({type:'live-move',direction:'up',x:0}),null);
assert.equal(readIslandVisitLiveMove({type:'live-move',direction:'toString'}),null);
const packet={type:'live-view',self:1,players:[{slot:0,...start},{slot:1,x:1,z:0}],plots:[camp]};
const view=readIslandVisitLiveView(packet,map);
assert.deepEqual(view,{self:1,map,players:packet.players,plots:packet.plots});
assert(Object.isFrozen(view)&&Object.isFrozen(view.players)&&Object.isFrozen(view.players[0])&&Object.isFrozen(view.plots[0]));
assert.equal(readIslandVisitLiveView({...packet,self:2},map),null);
assert.equal(readIslandVisitLiveView({...packet,players:[packet.players[1]]},map),null);
assert.equal(readIslandVisitLiveView({...packet,players:[...packet.players,packet.players[0]]},map),null);
assert.equal(readIslandVisitLiveView({...packet,players:[packet.players[0],{slot:1,x:2,z:1}]},map),null);
assert.equal(readIslandVisitLiveView({...packet,players:[packet.players[0],{slot:1,x:3,z:1}]},map),null);
assert.equal(readIslandVisitLiveView({...packet,players:[packet.players[0],{slot:1,x:0,z:1}]},map),null);
assert.equal(readIslandVisitLiveView({...packet,players:[packet.players[0],{slot:1,x:1,z:0,playerName:'not a game field'}]},map),null);
assert.equal(readIslandVisitLiveView({...packet,plots:[camp,camp]},map),null);
assert.equal(readIslandVisitLiveView({...packet,plots:[{...camp,generation:'not a game field'}]},map),null);
console.log('PASS: cardinal movement, bridges, water/native/cottage barriers, immutable bounded views, and wire shape exclusions');

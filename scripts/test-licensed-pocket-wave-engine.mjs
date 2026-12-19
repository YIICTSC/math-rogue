import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:"export * from './src/mini-games/after-school-rush/engine';export * from './src/mini-games/after-school-rush/rushRotation';export * from './src/mini-games/after-school-rush/pocket/licensedEntries';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const {BREAKOUT_KEY,HOLLOW_KEY,FLAPPY_KEY,WATERLINE_KEY,PAWN_KEY,CLOUD_KEY,ROOFTOP_KEY,MAZE_KEY,JOINERY_KEY,GREENHOUSE_KEY,STARCROSS_KEY,RALLY_KEY}=e;
for(const key of [BREAKOUT_KEY,HOLLOW_KEY,FLAPPY_KEY,WATERLINE_KEY,PAWN_KEY,CLOUD_KEY,ROOFTOP_KEY,MAZE_KEY,JOINERY_KEY,GREENHOUSE_KEY,STARCROSS_KEY,RALLY_KEY]){
 const other=key===BREAKOUT_KEY?HOLLOW_KEY:BREAKOUT_KEY;
 const seed=Array.from({length:512},(_,i)=>Math.imul(i,2654435761)>>>0).find(s=>[1,3,5].some(slot=>e.rushSpecial(s,0,slot).key===key));
 assert.notEqual(seed,undefined);
 const entry=e.LICENSED_POCKET_ENTRIES.find(game=>game.key===key);
 assert.equal(e.start({kind:'practice',entry},0,seed).run.mode.kind,'practice');
 let ready=e.start({kind:'rush'},0,seed);
 for(let s=0;s<8&&ready.round.entry.key!==key;s++){
  assert.equal(ready.tag,'ready');const t=ready.since+e.readyDuration(ready)+1;
  ready=e.step({...ready,tag:'feedback',outcome:'clear',since:t-12_000},t);
 }
 assert.equal(ready.round.entry.key,key);
 assert.equal(e.finishPocketTrial(ready,0,key,true),ready,'ready cannot be completed');
 const live=e.step(ready,ready.since+e.readyDuration(ready)+1);
 assert.equal(live.tag,'play');
 assert.equal(e.finishPocketTrial(live,live.since+40,other,true),live,'another port cannot take over');
 const paused=e.pause(live,live.since+50);
 assert.equal(e.finishPocketTrial(paused,paused.now+1,key,true),paused);
 assert.equal(e.finishPocketTrial(live,live.since+100,key,true).outcome,'clear');
 assert.equal(e.finishPocketTrial(live,live.since+100,key,false).outcome,'mistake');
 assert.equal(e.finishPocketTrial(live,live.since+100_000,key,true).outcome,'time');
}
const storage=new Map();
globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
assert.deepEqual(e.readWavePocket(),{});
e.saveWavePocket({[BREAKOUT_KEY]:{best:15}});assert.deepEqual(e.readWavePocket(),{[BREAKOUT_KEY]:{best:15}});
e.saveWavePocket({[HOLLOW_KEY]:{best:16},[BREAKOUT_KEY]:{best:Infinity}});assert.deepEqual(e.readWavePocket(),{[HOLLOW_KEY]:{best:16}});
e.saveWavePocket({[FLAPPY_KEY]:{best:5},[WATERLINE_KEY]:{best:4},[PAWN_KEY]:{best:20},[CLOUD_KEY]:{best:3},[ROOFTOP_KEY]:{best:1},[MAZE_KEY]:{best:5},[JOINERY_KEY]:{best:10},[GREENHOUSE_KEY]:{best:1},[STARCROSS_KEY]:{best:13},[RALLY_KEY]:{best:2}});assert.deepEqual(e.readWavePocket(),{[FLAPPY_KEY]:{best:5},[WATERLINE_KEY]:{best:4},[PAWN_KEY]:{best:20},[CLOUD_KEY]:{best:3},[ROOFTOP_KEY]:{best:1},[MAZE_KEY]:{best:5},[JOINERY_KEY]:{best:10},[GREENHOUSE_KEY]:{best:1},[STARCROSS_KEY]:{best:13},[RALLY_KEY]:{best:2}});
globalThis.localStorage={getItem:()=>'{',setItem:()=>{throw Error('private window');}};
assert.deepEqual(e.readWavePocket(),{});assert.doesNotThrow(()=>e.saveWavePocket({[BREAKOUT_KEY]:{best:0}}));
console.log('PASS exact port/round/time checks, practice isolation and bounded per-title saves.');

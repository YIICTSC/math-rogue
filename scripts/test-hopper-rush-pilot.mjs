import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:"export * from './src/mini-games/after-school-rush/engine';export * from './src/mini-games/after-school-rush/rushRotation';export * from './src/mini-games/after-school-rush/pocket/spire/spireEntry';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
assert.equal(e.RUSH_BLOCK,8);
assert.equal(e.rushCategory(e.SPIRE_ENTRY),'planning');
assert.equal(e.RUSH_ORIGINAL_ENTRIES.length,14);
assert.equal(e.RUSH_ENTRIES.filter(x=>x.game.action).length,230);
const stored=new Map();Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}});
assert.equal(e.readSpireProgress(),null);e.saveSpireProgress({encountered:true,best:17});assert.deepEqual(e.readSpireProgress(),{encountered:true,best:17});
const sought=e.start({kind:'rush'},0,14);let s=sought,seen=false,bosses=0;
assert.equal(e.finishSpireTrial(s,0,true),s);
for(let i=0;i<64;i++){
 const ready=s;
 const live=e.step(ready,ready.since+e.readyDuration(ready));
 assert.equal(live.tag,'play');
 if(live.round.entry.key===e.SPIRE_KEY){
  seen=true;
  const paused=e.pause(live,live.since+50);assert.equal(e.finishSpireTrial(paused,paused.since+75,true),paused);
  const lost=e.finishSpireTrial(live,live.since+75,false);assert.equal(lost.outcome,'mistake');assert.equal(lost.run.misses,1);
  const won=e.finishSpireTrial(live,live.since+89,true);assert.equal(won.outcome,'clear');assert.equal(won.run.wins,live.run.wins+1);
  assert.equal(e.finishSpireTrial(won,won.since+50,true),won);s=won;
 }else{
  assert.equal(e.finishSpireTrial(live,live.since+50,true),live);
  s={...live,tag:'feedback',outcome:'clear'};
 }
 s=e.step(s,s.since+e.feedbackDuration(s)+1);
 if(ready.run.number%8===0){bosses++;assert.equal(s.tag,'study');assert.equal(s.last.game.boss,true);s=e.resumeAfterStudy(s,ready.since+1000+e.readyDuration(ready)+e.feedbackDuration({...ready,outcome:'clear'}));}
}
assert(seen&&bosses===8);
console.log('PASS one native Hopper trial, unmodified action pool, strict external result guard, isolated progress, and eight normal boss/study points');

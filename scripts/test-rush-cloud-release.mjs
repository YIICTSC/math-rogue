import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/after-school-rush/catalog';
 export * from './src/mini-games/after-school-rush/engine';
 export * from './src/mini-games/after-school-rush/action/cloudRelease';
 export * from './src/mini-games/after-school-rush/action/challenge';
 export * from './src/mini-games/after-school-rush/action/physics';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const e=E.CATALOG.find(x=>x.key==='roof/cross-4');
assert.deepEqual(E.CATALOG.filter(x=>x.game.action.cloudRelease).map(x=>x.key),[e.key]);
for(const seed of [0,1,8,15,23,27,8712,0xffffffff])for(let tier=0;tier<5;tier++){
 const ready=E.start({kind:'practice',entry:e},0,seed);
 assert.equal(E.releaseEdge(ready,0,'press'),ready,'READY cannot start a hold');
 let live=E.step(ready,E.readyDuration(ready));
 const entry=E.challengeEntry(e,tier,seed), spec=entry.game.action;
 live={...live,round:{...live.round,entry,state:entry.game.mechanic.initialFor(seed,tier)}};
 const at=(s,t,edge)=>E.releaseEdge(s,s.since+t,edge);
 const r=(held,t)=>E.cloudReading(spec,seed,held,t);
 const target=r(-1,0).target,take=Math.round(target/E.cloudRate);
 assert.equal(r(-1,0).multiple,tier>=2);assert.equal(r(-1,0).checkRoof,tier>=3);
 assert.equal(at(live,800,'release').tag,'play','No prior edge');
 assert.equal(E.control(live,live.since+60,'a').round.state[E.S.STOP],-1,'Generic click or gamepad A is not a release');
 assert.equal(at(at(live,50,'press'),54,'release').round.state[E.S.EVENT],1);
 const hold=at(live,50,'press');
 assert.equal(at(hold,55,'press').round.state[E.S.STOP],50,'Repeat press cannot restart');
 assert.equal(E.step(hold,hold.since+1400).tag,'play','Continuous hold does not auto-clear');
 assert.equal(E.step(hold,hold.since+live.round.duration+1).outcome,'time');
 const canceled=at(hold,80,'cancel');
 assert.equal(at(canceled,90,'release').round.state[E.S.STOP],-1,'Canceled gesture has no late release');
 const paused=E.pause(hold,hold.since+80);
 assert.equal(paused.round.state[E.S.STOP],-1);
 const resumed=E.pause(paused,paused.pausedAt+999);
 assert.equal(at(resumed,100,'release').tag,'play');
 let start=40;
 while(!r(start,start+take).roof)start+=20;
 // New test-local press after clock already advanced. Find an open slot if adding 100 crossed the boundary.
 const from=Math.max(100,start);
 let open=from;while(!r(open,open+take).roof)open+=10;
 const clear=at(at(canceled,open,'press'),open+take,'release');
 assert.equal(clear.outcome,'clear');assert.equal(clear.run.wins,1);assert(clear.run.score>0);
 assert.equal(at(clear,open+take+1,'release'),clear,'Completed round cannot score twice');
 if(tier>=2){
   const distractor=r(-1,0).targetIndex===0?.72:.36;
   assert.equal(at(at(live,60,'press'),60+Math.round(distractor/E.cloudRate),'release').round.state[E.S.EVENT],2);
 }
 if(tier>=3){
   let closed=30;while(r(closed,closed+take).roof)closed+=10;
   assert.equal(at(at(live,closed,'press'),closed+take,'release').round.state[E.S.EVENT],3);
 }
}
// A fresh practice cycle cannot inherit a press or score from the previous cycle.
const firstReady=E.start({kind:'practice',entry:e,endless:true},100,7);
let wave=E.step(firstReady,100+E.readyDuration(firstReady));
wave=E.releaseEdge(wave,wave.since+1,'press');
wave=E.releaseEdge(wave,wave.since+784,'release');
assert.equal(wave.outcome,'clear');
const nextReady=E.step(wave,wave.since+E.feedbackDuration(wave)+1);
assert.equal(nextReady.tag,'ready');assert.equal(nextReady.run.number,2);
assert.equal(E.releaseEdge(nextReady,nextReady.since+1,'release'),nextReady);
const secondWave=E.step(nextReady,nextReady.since+E.readyDuration(nextReady));
assert.equal(E.releaseEdge(secondWave,secondWave.since+784,'release').round.state[E.S.STOP],-1);
assert.equal(secondWave.run.wins,1);
console.log('PASS 40 tier/seed cases: hold, no click/READY, empty release, incorrect height/cloud, independent hatch, cancellation, pause, timeout, one score');

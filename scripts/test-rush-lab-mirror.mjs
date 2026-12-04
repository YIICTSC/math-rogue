import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/after-school-rush/catalog';
 export * from './src/mini-games/after-school-rush/engine';
 export * from './src/mini-games/after-school-rush/action/labMirror';
 export * from './src/mini-games/after-school-rush/action/challenge';
 export * from './src/mini-games/after-school-rush/action/physics';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const e=E.CATALOG.find(e=>e.key==='lab/cross-14');
assert.equal(E.CATALOG.length,240);assert.equal(E.RUSH_ENTRIES.length,238);
assert.deepEqual(E.CATALOG.filter(e=>e.game.action.labMirror).map(e=>e.key),[e.key]);
for(const seed of [0,4,10,18,37,53,80,126,9823220,0xffffffff])for(let level=0;level<5;level++){
 const c=E.labMirrorCourse(level,seed);
 assert.equal(c.mirrors.length,level<2?2:level===2?4:5);
 assert.equal(c.sensors.length,level<3?1:2);
 assert.equal(Boolean(c.splitter),level>=3);
 const emissions=Array.from({length:1<<c.mirrors.length},(_,mask)=>E.evaluateBeam(c,mask));
 assert.deepEqual(emissions.flatMap((r,i)=>r.passed?[i]:[]),[c.solution],'Single solution per generated course');
 assert.equal(emissions[c.initial].passed,false);
 const lit=emissions[c.solution];
 assert.deepEqual(lit.hits.map(E.mirrorKey).sort(),c.sensors.map(E.mirrorKey).sort());
 assert.equal(lit.lines.length,level>=3?2:1);
 if(level>=3){
  const wrongBranch=emissions[c.solution^16];
  assert.equal(wrongBranch.hits.length,1,'Other branch still lights');
  assert(wrongBranch.errors.includes('hazard'),'Wrong splitter branch hits the forbidden frame');
 }
 const r=E.start({kind:'practice',entry:e,endless:true},0,seed);
 assert.equal(E.changeLabMirror(r,1,{kind:'emit'}),r);
 let s=E.step(r,E.readyDuration(r));
 const entry=E.challengeEntry(e,level,seed);
 assert.equal(entry.game.action.goal,1,'One successful beam is the shown objective');
 s={...s,round:{...s.round,entry,state:entry.game.mechanic.initialFor(seed,level)}};
 assert.equal(s.round.state[E.S.MASK],c.initial);
 assert.equal(E.control(s,s.now,'a').round.state[E.S.SCORE],0);
 const failed=E.changeLabMirror(s,s.now+15,{kind:'emit'});
 assert.equal(failed.tag,'play');assert.equal(failed.round.state[E.S.SCORE],0);
 assert(failed.round.state[E.S.EVENT]>0);
 assert.equal(E.changeLabMirror(failed,failed.since+failed.round.duration+1,{kind:'emit'}).outcome,'time');
 assert.equal(E.changeLabMirror(s,s.now+1,{kind:'toggle',index:999}).round.state[E.S.MASK],c.initial);
 const paused=E.pause(s,s.now);
 assert.equal(E.changeLabMirror(paused,s.now+100,{kind:'emit'}),paused);
 let arranged=failed;
 for(let i=0;i<c.mirrors.length;i++)if((c.initial^c.solution)&1<<i)arranged=E.changeLabMirror(arranged,arranged.now+10,{kind:'toggle',index:i});
 assert.equal(arranged.tag,'play');assert.equal(arranged.round.state[E.S.EVENT],-1);assert.equal(arranged.round.state[E.S.SCORE],0);
 const clear=E.changeLabMirror(arranged,arranged.now+10,{kind:'emit'});
 assert.equal(clear.outcome,'clear');assert.equal(clear.run.wins,1);assert(clear.run.score>0);
 assert.equal(E.changeLabMirror(clear,clear.now+1,{kind:'emit'}),clear);
 const next=E.step(clear,clear.since+E.feedbackDuration(clear)+1);
 assert.equal(next.tag,'ready');assert.equal(E.changeLabMirror(next,next.since+1,{kind:'emit'}),next);
}
console.log('PASS 50 seed/tier, exhaustive orientations, independent splitter paths, forbidden zone, no auto-clear, retry and timer/READY boundaries');

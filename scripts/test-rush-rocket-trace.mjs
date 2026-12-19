import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/after-school-rush/catalog';
 export * from './src/mini-games/after-school-rush/engine';
 export * from './src/mini-games/after-school-rush/action/rocketTrace';
 export * from './src/mini-games/after-school-rush/action/challenge';
 export * from './src/mini-games/after-school-rush/action/physics';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const e=E.CATALOG.find(e=>e.key==='lab/cross-13');
assert.equal(E.CATALOG.length,240);assert.equal(E.RUSH_ENTRIES.filter(entry=>entry.game.action).length,230);
assert.deepEqual(E.CATALOG.filter(e=>e.game.action.rocketTrace).map(e=>e.key),[e.key]);
for(const seed of [0,4,10,18,37,53,80,126,9823220,0xffffffff])for(let level=0;level<5;level++){
 const c=E.rocketTrace(level,seed),[start,first,third,goal]=c.gates;
 const valid=E.cannedTrace(level,seed);
 assert.equal(E.replayTrace(c,[start]).next,1,'Press alone is not a path');
 assert.equal(E.replayTrace(c,[first]).error,'start');
 assert.equal(E.replayTrace(c,[start,{x:-.01,y:start.y}]).error,'outside');
 assert.equal(E.replayTrace(c,[start, {x:NaN,y:1}]).error,'outside');
 assert.equal(E.replayTrace(c,new Array(E.MAX_TRACE_POINTS+1).fill(start)).error,'limit');
 assert.equal(E.replayTrace(c,valid).next,c.gates.length);
 // Prove the discrete keyboard route with the same segment predicates.
 const discrete=[valid[0]];
 for(const q of valid.slice(1)){
   let p=discrete.at(-1);
   while(p.x!==q.x){p={x:p.x+Math.sign(q.x-p.x),y:p.y};discrete.push(p);}
   while(p.y!==q.y){p={x:p.x,y:p.y+Math.sign(q.y-p.y)};discrete.push(p);}
 }
 assert.equal(E.replayTrace(c,discrete).next,c.gates.length);
 if(level<2)assert.equal(E.replayTrace(c,[start,third]).error,'order','Touching the goal directly cannot skip a gate');
 if(level===2){assert.equal(E.replayTrace(c,[start,third]).error,'order');assert.equal(E.replayTrace(c,[start,first,goal]).error,'order');}
 if(level>=3){
   assert.equal(E.replayTrace(c,[start,first]).error,'wall','Crossing a wall between two valid endpoints fails');
   assert.equal(E.replayTrace(c,[start,{x:.5,y:first.y},{x:3,y:2},{x:4.5,y:2}]).error,'wall','Touching the closed boundary also fails');
 }
 const r=E.start({kind:'practice',entry:e,endless:true},0,seed);
 assert.equal(E.submitRocketTrace(r,1,valid),r);
 let s=E.step(r,E.readyDuration(r));
 const entry=E.challengeEntry(e,level,seed);
 s={...s,round:{...s.round,entry,state:entry.game.mechanic.initialFor(seed,level)}};
 assert.equal(E.control(s,s.now,'a').round.state[E.S.SCORE],0);
 assert.equal(E.submitRocketTrace(s,s.now+40,valid.slice(0,-1)).round.state[E.S.SCORE],0);
 assert.equal(E.submitRocketTrace(s,s.since+s.round.duration+1,valid).outcome,'time');
 const paused=E.pause(s,s.now);
 assert.equal(E.submitRocketTrace(paused,s.now+100,valid),paused);
 const clear=E.submitRocketTrace(s,s.now+100,valid);
 assert.equal(clear.outcome,'clear');assert.equal(clear.run.wins,1);
 assert.equal(E.submitRocketTrace(clear,clear.now+1,valid),clear);
 const next=E.step(clear,clear.since+E.feedbackDuration(clear)+1);
 assert.equal(next.tag,'ready');assert.equal(E.submitRocketTrace(next,next.since+1,valid),next);
}
console.log('PASS 50 tier/seed: continuous segments, order and closed boundaries, keyboard equivalence, timeout, one score, pauses and real READY/next wave');

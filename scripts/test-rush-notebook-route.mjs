import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/after-school-rush/catalog';
 export * from './src/mini-games/after-school-rush/engine';
 export * from './src/mini-games/after-school-rush/action/notebookRoute';
 export * from './src/mini-games/after-school-rush/action/challenge';
 export * from './src/mini-games/after-school-rush/action/physics';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const e=E.CATALOG.find(e=>e.key==='classroom/cross-13');
assert.equal(E.CATALOG.length,240);assert.equal(E.RUSH_ENTRIES.filter(entry=>entry.game.action).length,230);
assert.deepEqual(E.CATALOG.filter(e=>e.game.action.notebookRoute).map(e=>e.key),[e.key]);
for(const seed of [0,4,10,18,37,53,80,126,9823220,0xffffffff])for(let level=0;level<5;level++){
 const route=E.notebookRoute(level,seed);
 assert.equal(route.count,level<2?2:3);
 assert.equal(route.rack.length,level<2?2:4);
 assert.equal(E.routeCompletion(route,[],123,0),1);
 assert.equal(E.routeCompletion(route,[],0,-1),1);
 assert.equal(E.routeCompletion(route,[],0,route.count),1);
 assert.equal(E.routeCompletion(route,[],1,1),2);
 assert.equal(E.routeCompletion(route,[],1,0),3);
 if(level===2)assert.equal(E.routeCompletion(route,[],2,0),5,'Direct shortcut has nowhere to continue');
 if(level>=3)assert.equal(E.routeCompletion(route,[0],3,1),4,'Same ends still cannot fit under a low arch');
 function solve(prefix){
  if(prefix.length===route.count)return [prefix];
  return route.rack.filter(p=>E.routeCompletion(route,prefix,p.id,prefix.length)===0).flatMap(p=>solve([...prefix,p.id]));
 }
 assert.deepEqual(solve([]),[Array.from({length:route.count},(_,i)=>i)]);
 const r=E.start({kind:'practice',entry:e,endless:true},0,seed);
 assert.equal(E.dropNotebookRoute(r,1,0,0),r,'No input can carry from READY');
 let s=E.step(r,E.readyDuration(r));
 const entry=E.challengeEntry(e,level,seed);
 s={...s,round:{...s.round,entry,state:entry.game.mechanic.initialFor(seed,level)}};
 const noScore=E.control(s,s.now,'a');assert.equal(noScore.round.state[E.S.SCORE],0);
 assert.equal(E.dropNotebookRoute(s,s.now,0,-1).round.state[E.S.SCORE],0);
 assert.equal(E.step(s,s.since+s.round.duration+1).outcome,'time');
 const paused=E.pause(s,s.now);
 assert.equal(E.dropNotebookRoute(paused,s.now+100,0,0),paused);
 for(let i=0;i<route.count;i++){
  const src=s;s=E.dropNotebookRoute(s,s.now+30,i,i);assert.equal(src.round.state[E.S.SCORE],i);
  assert.equal(s.round.state[E.S.SCORE],i+1);
  if(i+1<route.count){assert.equal(s.tag,'play');assert.equal(E.dropNotebookRoute(s,s.now,0,0).round.state[E.S.SCORE],i+1);}
 }
 assert.equal(s.outcome,'clear');assert.equal(s.run.wins,1);assert(s.run.score>0);
 const next=E.step(s,s.since+E.feedbackDuration(s)+1);
 assert.equal(next.tag,'ready');assert.equal(E.dropNotebookRoute(next,next.since+1,0,0),next);
 assert.equal(next.round.state[E.S.SCORE],0);
}
console.log('PASS 50 tier/seed conditions, unique solutions, clear and single award, mismatch/order/outside/low arch, READY/pause/timeout and new round');

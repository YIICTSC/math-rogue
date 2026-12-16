import assert from 'node:assert/strict';
import { build } from 'esbuild';
const bundle = await build({stdin:{contents:`
 export * from './src/mini-games/after-school-rush/catalog';
 export * from './src/mini-games/after-school-rush/action/challenge';
 export * from './src/mini-games/after-school-rush/action/physics';
 export * from './src/mini-games/after-school-rush/engine';
`,resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const base=E.CATALOG.find(e=>e.key==='gate/cross-2');
assert.deepEqual(E.CATALOG.filter(e=>e.game.action.courseChoice).map(e=>e.key),[base.key]);
assert.equal(base.game.id,'cross-2');
assert.equal(base.game.action.family,'rally');
assert.equal(base.game.action.axis,'none');
assert.equal(E.CATALOG.find(e=>e.key==='gate/cross-1').game.action.family,'bat');
const at=(now)=>({before:0,now,dt:now});
const press=(e,s,c,t)=>e.game.mechanic.control(s,{kind:'button',button:c},at(t));
const choose=(r)=>r.defender===0?'a':'b';
for(const [tier,waiting,balls] of [[0,400,2],[1,400,2],[2,570,3],[3,780,3],[4,780,3]])for(const seed of [0,1,22,87,0xffffffff]){
 const e=E.challengeEntry(base,tier,seed), m=e.game.mechanic, spec=e.game.action;
 assert.equal(spec.goal,balls);
 let s=m.initialFor(seed,tier);
 const phases=t=>E.courseRallyPhase(spec,s,t);
 assert.equal(phases(waiting-1).phase,'read');assert.equal(phases(waiting).phase,'choose');
 assert.deepEqual(press(e,s,'a',waiting-1),s,'No guessing during guard setup/feint');
 assert.deepEqual(m.control(s,{kind:'stick',x:-1,y:0},at(waiting)),s,'Steering cannot return a shot');
 assert.equal(phases(0).defender===phases(waiting).defender,tier<3,'Only hard has a pre-cue feint');
 assert.equal(phases(waiting).defender,phases(waiting+450).defender,'Guard holds after the cue');
 const guard=phases(waiting).defender;
 const blocked=press(e,s,guard===0?'b':'a',waiting);
 assert.equal(m.result(blocked),'mistake');
 assert.deepEqual(E.courseRallyPhase(spec,blocked,waiting),{phase:'blocked',defender:guard,selected:guard});
 assert.deepEqual(press(e,blocked,choose(phases(waiting)),waiting+1),blocked);
 for(let ball=0,t=waiting+(seed%2?1300:0);ball<balls;ball++,t+=460+waiting){
   const shot=phases(t);
   if(ball===1)assert.notEqual(shot.defender,guard,'Cannot play the same side twice to win');
   s=press(e,s,choose(shot),t);
   assert.equal(s[E.S.SCORE],ball+1);
   assert.equal(phases(t).phase,'scored');
   assert.equal(phases(t).defender,shot.defender);
   assert.deepEqual(press(e,s,'a',t+1),s);
   assert.deepEqual(press(e,s,'b',t+2),s);
 }
 assert.equal(m.result(s),'clear');
}
for(const key of ['gate/cross-1','classroom/cross-2']){
 const entry=E.CATALOG.find(e=>e.key===key);
 assert(!entry.game.action.courseChoice);
 const s=entry.game.mechanic.initialFor(42,0);
 assert(E.actionWorld(entry.game.action,s).targets.length>0,'Baseball and other rally keep moving ball');
}
const run=E.start({kind:'practice',entry:base},0,42);
const live=E.step(run,E.readyDuration(run));
assert.equal(live.tag,'play');
assert.equal(E.step(live,live.since+live.round.duration+1).outcome,'time','Waiting still obeys the round clock');
console.log('PASS gate/cross-2 only: 25 tier/seed combinations, cue boundary, feint, no narrow impact, duplicate edges, blocked result, timeout, Baseball/other rallies');

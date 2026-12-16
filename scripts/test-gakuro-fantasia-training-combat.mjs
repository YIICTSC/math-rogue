import {build} from 'esbuild';
import assert from 'node:assert/strict';

const {outputFiles}=await build({
  entryPoints:['src/mini-games/gakuro-fantasia/fantasiaTrainingCombat.ts'],
  bundle:true,platform:'node',format:'esm',write:false,
});
const {createFantasiaTraining,COMBAT_HZ,COMBAT_ARENA_RADIUS}
  =await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const dt=1/COMBAT_HZ;
const loop=(game,ticks,input={})=>{
  const events=[];
  for(let i=0;i<ticks;i++)events.push(...game.advance(dt,input));
  return events;
};
function until(game,predicate,input={},limit=1000){
  for(let i=0;i<limit;i++){
    const events=game.advance(dt,input);
    if(predicate(game.snapshot(),events))return {state:game.snapshot(),events};
  }
  assert.fail('expected encounter state did not occur: '+JSON.stringify(game.snapshot()));
}
const tell=game=>until(game,s=>s.guardian.phase==='tell');
const facing={aim:{x:0,z:-1}};
const baseline=createFantasiaTraining();
assert(tell(baseline).events.includes('guardian-tell'));
const warning=baseline.snapshot();
assert(warning.guardian.ticksLeft>=35);
assert.equal(baseline.snapshot().player.resolve,3);
assert(!loop(baseline,warning.guardian.ticksLeft-1).includes('guardian-hit'));
assert.deepEqual(baseline.snapshot().guardian.aim,warning.guardian.aim,'warning aim remains fixed');
assert.deepEqual(baseline.advance(dt),['guardian-hit']);
assert.equal(baseline.snapshot().player.resolve,2);
assert(!loop(baseline,3).includes('guardian-hit'));
const recovery=until(baseline,s=>s.guardian.phase==='recover').state;
assert(recovery.guardian.ticksLeft>=30);
assert(!loop(baseline,recovery.guardian.ticksLeft).includes('guardian-hit'));

const defend=createFantasiaTraining();
const warned=tell(defend).state;
const blocked=loop(defend,warned.guardian.ticksLeft,{...facing,guard:true});
assert.deepEqual(blocked,['guarded']);
assert.equal(defend.snapshot().player.resolve,3);
assert(defend.snapshot().player.stamina<90);
const backwards=createFantasiaTraining();
const backwardWarn=tell(backwards).state;
assert.deepEqual(loop(backwards,backwardWarn.guardian.ticksLeft,{aim:{x:0,z:1},guard:true}),['guardian-hit']);
const dodge=createFantasiaTraining();
const dodgeWarn=tell(dodge).state;
loop(dodge,dodgeWarn.guardian.ticksLeft-1);
assert.deepEqual(dodge.advance(dt,{move:{x:1,z:0},action:'dodge'}),['evaded']);
assert.equal(dodge.snapshot().player.resolve,3);
assert(dodge.snapshot().player.stamina<=68);
assert(dodge.snapshot().player.position.x>0);
const early=createFantasiaTraining();
const earlyWarn=tell(early).state;
early.advance(dt,{action:'dodge'});
const ev=loop(early,earlyWarn.guardian.ticksLeft-1);
assert.deepEqual(ev,['guardian-miss'],'a large enough backstep stays outside even after invulnerability ends');

const ranges=createFantasiaTraining();
ranges.advance(0,{...facing,action:'practice'});
assert.deepEqual(loop(ranges,11),['player-practice','player-miss']);
until(ranges,s=>s.guardian.phase==='recover'&&s.player.phase==='ready',{...facing,guard:true});
ranges.advance(0,{...facing,action:'spark'});
assert.deepEqual(loop(ranges,20),['player-spark','player-hit']);
assert.equal(ranges.snapshot().guardian.resolve,4);
const turnAway=createFantasiaTraining();
turnAway.advance(0,{action:'spark'});
assert.deepEqual(loop(turnAway,20,{aim:{x:1,z:0}}),['player-spark','player-miss']);

const victory=createFantasiaTraining();
until(victory,s=>Math.abs(s.player.position.z-s.guardian.position.z)<1.55,{...facing,move:{x:0,z:-1}});
let completed=0, strikes=0;
for(let i=0;i<800&&victory.snapshot().outcome==='active';i++){
  const s=victory.snapshot();
  const input=s.guardian.phase==='tell'?{...facing,guard:true}:
    s.player.phase==='ready'&&s.guardian.phase==='recover'?{...facing,action:'practice'}:facing;
  for(const event of victory.advance(dt,input)){
    if(event==='complete')++completed;
    if(event==='player-hit')++strikes;
  }
}
assert.equal(victory.snapshot().outcome,'complete');
assert.equal(completed,1);assert.equal(strikes,3);
const finished=victory.snapshot();
assert.deepEqual(victory.advance(60,{action:'spark'}),[]);
assert.deepEqual(victory.snapshot(),finished);
const loss=createFantasiaTraining();
assert(until(loss,s=>s.outcome==='try-again').events.includes('try-again'));
assert.equal(loss.snapshot().player.resolve,0);

const freeze=createFantasiaTraining();
tell(freeze);
freeze.advance(0,{action:'spark'});
freeze.pause(true);
const frozen=freeze.snapshot();
assert.deepEqual(freeze.advance(100,{action:'dodge'}),[]);
assert.deepEqual(freeze.snapshot(),frozen);
freeze.pause(false);
assert.deepEqual(freeze.advance(dt/2),[]);
assert.equal(freeze.snapshot().tick,frozen.tick);
freeze.advance(dt/2);
assert.equal(freeze.snapshot().player.phase,'ready','pause cleared pending input');
assert.deepEqual(freeze.leave(),['left']);
assert.deepEqual(freeze.leave(),[]);
const left=freeze.snapshot(); assert.deepEqual(freeze.advance(500),[]);assert.deepEqual(freeze.snapshot(),left);

const equalA=createFantasiaTraining(),equalB=createFantasiaTraining();
const intent={move:{x:.6,z:.07},aim:{x:.3,z:-1},guard:true};
const a=loop(equalA,240,intent);
const b=[];for(let i=0;i<120;i++)b.push(...equalB.advance(dt*2,intent));
assert.deepEqual(equalA.snapshot(),equalB.snapshot());
assert.deepEqual(a,b);
const corner=createFantasiaTraining();
for(let i=0;i<3000;i++){
  corner.advance(dt,{move:{x:i%29>.5?1:-1,z:1},guard:true});
  const s=corner.snapshot();
  assert([s.player,s.guardian].every(a=>Math.hypot(a.position.x,a.position.z)<COMBAT_ARENA_RADIUS));
  assert(Math.hypot(s.player.position.x-s.guardian.position.x,s.player.position.z-s.guardian.position.z)>=.75-1e-9);
}
const stalled=createFantasiaTraining();
stalled.advance(NaN,{action:'spark'});
assert.equal(stalled.snapshot().tick,0);
stalled.advance(5,{move:{x:NaN,z:Infinity}});
assert.equal(stalled.snapshot().tick,6,'hidden or paused games must not catch up from a frame stall');
assert.deepEqual(stalled.snapshot().player.position,{x:0,z:2.65});
const mutable=stalled.snapshot();
mutable.player.position.x=99;
assert.equal(stalled.snapshot().player.position.x,0);
console.log('PASS: fixed-step training route, single hit and tell/recovery, shield direction and stamina, evasive movement, practice/spark arc/range, complete/retry/leave, pause/input, arena and snapshot isolation');

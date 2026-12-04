import assert from 'node:assert/strict';
import {DEFAULT_TRAINING_LOADOUT as defaults,equipTrainingHand as equip,trainingActionFromHands as action} from '../src/mini-games/gakuro-fantasia/fantasiaTrainingHands.ts';

assert(Object.isFrozen(defaults));
assert.equal(equip(defaults,'left','shield'),defaults);
for(const invalid of [0,null,'center','__proto__'])assert.equal(equip(defaults,invalid,'spark'),defaults);
for(const invalid of [null,undefined,'dagger',{},'__proto__'])assert.equal(equip(defaults,'left',invalid),defaults);
assert.deepEqual(action(defaults,{}),{guard:false});
assert.deepEqual(action(defaults,{held:{left:true},pressed:{right:true}}),{guard:true});
assert.deepEqual(action(defaults,{held:{left:true},pressed:{right:true},dodge:true}),{action:'dodge',guard:false});
assert.deepEqual(action(defaults,{held:{right:true}}),{guard:false},'Holding a practice input is not a new attack');
assert.deepEqual(action(defaults,{pressed:{right:true}}),{action:'practice',guard:false});
const choices=['practice','spark','shield','empty'];
for(const left of choices)for(const right of choices){
 const loadout=equip(equip(defaults,'left',left),'right',right);
 assert.deepEqual(loadout,{left,right});
 assert(Object.isFrozen(loadout));
 for(const hand of ['left','right']){
  const item=loadout[hand],strike=item==='spark'||item==='practice';
  assert.deepEqual(action(loadout,{pressed:{[hand]:true}}),strike?{action:item,guard:false}:{guard:false});
  assert.deepEqual(action(loadout,{held:{[hand]:true}}),{guard:item==='shield'});
 }
 assert.deepEqual(action(loadout,{}),{guard:false},'Release/focus reset cannot retain stale input');
}
const mixed=equip(defaults,'left','spark');
assert.deepEqual(action(mixed,{pressed:{left:true,right:true}}),{guard:false},'Do not privilege one of two different simultaneous attacks');
assert.deepEqual(action(equip(mixed,'right','spark'),{pressed:{left:true,right:true}}),{action:'spark',guard:false},'Duplicate strikes still produce only one event');
assert.deepEqual(defaults,{left:'shield',right:'practice'});
console.log('PASS Gakurodia training-only hand bindings: 16 loadouts, 32 per-hand checks, no held attacks, invalid items rejected, guard/dodge, simultaneous edges');

const {createFantasiaTraining}=await import('../src/mini-games/gakuro-fantasia/fantasiaTrainingCombat.ts');
const sparkTrial=createFantasiaTraining();
let events=sparkTrial.advance(1/60,action(mixed,{pressed:{left:true}}));
for(let i=0;i<35;i++)events.push(...sparkTrial.advance(1/60,action(mixed,{held:{left:true}})));
assert.equal(events.filter(e=>e==='player-spark').length,1);
assert.equal(events.filter(e=>e==='player-hit').length,1);
assert.equal(events.filter(e=>e==='player-practice').length,0);
const guardTrial=createFantasiaTraining();
events=[];
const swapped=equip(equip(defaults,'left','practice'),'right','shield');
for(let i=0;i<110;i++)events.push(...guardTrial.advance(1/60,action(swapped,{held:{right:true}})));
assert(events.includes('guarded'));
assert(!events.includes('guardian-hit'));
const dodgeTrial=createFantasiaTraining();
dodgeTrial.advance(1/60,action(defaults,{held:{left:true},dodge:true}));
assert.equal(dodgeTrial.snapshot().player.phase,'dodge');
console.log('PASS shipping training engine: left spell fires once, right shield blocks, dodge takes precedence');

const pressSpark=action(mixed,{pressed:{left:true}});
const stale=createFantasiaTraining();
stale.advance(.008,pressSpark);
assert.equal(stale.snapshot().tick,0,'8ms cannot produce a fixed simulation tick');
stale.advance(.009,{});
assert.equal(stale.snapshot().player.phase,'spark','Control: the old pending edge survives until the next simulation tick');

const aborted=createFantasiaTraining();
aborted.advance(.008,pressSpark);
aborted.cancelQueuedAction('spark');
aborted.advance(.009,{});
assert.equal(aborted.snapshot().tick,1,'Cancel must not discard simulation time');
assert.equal(aborted.snapshot().player.phase,'ready','Cancelled edge must not cast on the next frame');
assert.equal(aborted.snapshot().player.stamina,100);
const keep=createFantasiaTraining();
keep.advance(.008,{action:'dodge'});
keep.cancelQueuedAction('spark');
keep.advance(.009,{});
assert.equal(keep.snapshot().player.phase,'dodge','Only the matching queued action is cancelled');
const begun=createFantasiaTraining();
begun.advance(.017,pressSpark);
begun.cancelQueuedAction('spark');
assert.equal(begun.snapshot().player.phase,'spark','Cannot unwind a move that already started before cancellation');
console.log('PASS pointer cancel: pending 8ms edge removed without advancing or rewinding gameplay; other choices unaffected');

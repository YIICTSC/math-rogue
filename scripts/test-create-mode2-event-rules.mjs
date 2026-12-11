import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evaluateEventRules as run, validateEventRules as verify, newEventBudget} from '../src/rpg/createMode2/eventRules.ts';

const objects=[
  {id:'exit',kind:'door'},{id:'goal',kind:'goal'},{id:'timer',kind:'timer'},
  {id:'nest',kind:'enemy-spawner'},{id:'blue',kind:'team'},{id:'red',kind:'team'},
  {id:'red-base',kind:'area'},{id:'cp1',kind:'checkpoint'},{id:'cp2',kind:'checkpoint'},
];
const rule=(id,kind,guard,actions,objectId)=>({id,when:{kind,...(objectId?{objectId}:{})},...(guard?{if:guard}:{}),do:actions});
const val=(kind,value)=>({kind,value});
const ref=(kind,objectId)=>({kind,objectId});
const all=(...conditions)=>({kind:'all',conditions});
const any=(...conditions)=>({kind:'any',conditions});
const actor='p1';
const cases=[
  rule('quiz-door','answer-correct',val('correct-at-least',3),[{kind:'set-door',objectId:'exit',enabled:true}]),
  rule('diamond-goal','goal-reached', {kind:'holds-item',itemId:'diamond',amount:10},[{kind:'set-winner'}],'goal'),
  rule('timed-enemies','timer-elapsed',null,[{kind:'spawn-enemy',objectId:'nest',amount:8}],'timer'),
  rule('flag-return','area-entered',all(ref('on-team','red'),{kind:'holds-item',itemId:'blue-flag',amount:1}),[{kind:'consume-item',itemId:'blue-flag',amount:1},{kind:'change-score',amount:10}],'red-base'),
  rule('race','goal-reached',all(ref('checkpoint-passed','cp1'),ref('checkpoint-passed','cp2')),[{kind:'set-winner'}],'goal'),
  rule('enemy-reward','enemy-defeated',val('kills-at-least',5),[{kind:'grant-item',itemId:'sword',amount:1}]),
  rule('spectator','player-defeated',val('hp-at-most',0),[{kind:'observe'}]),
  rule('flight-quiz','answer-correct',val('correct-at-least',5),[{kind:'set-permission',permission:'fly',enabled:true,seconds:30}]),
];
const ready=verify(cases,objects);
assert.ok(ready.ok);
test('eight editor examples use declarative events and authority snapshots',()=>{
  const verifyCase=(n,event,context,kinds)=>assert.deepEqual(run([ready.rules[n]],event,context).effects.map(x=>x.effect.kind),kinds);
  verifyCase(0,{kind:'answer-correct',actorId:actor},{actor:{correct:2}},[]);
  verifyCase(0,{kind:'answer-correct',actorId:actor},{actor:{correct:3}},['set-door']);
  verifyCase(1,{kind:'goal-reached',objectId:'goal',actorId:actor},{actor:{items:{diamond:10}}},['set-winner']);
  verifyCase(2,{kind:'timer-elapsed',objectId:'timer'},{},['spawn-enemy']);
  verifyCase(3,{kind:'area-entered',objectId:'red-base',actorId:actor},{actor:{teamId:'red',items:{'blue-flag':1}}},['consume-item','change-score']);
  verifyCase(4,{kind:'goal-reached',objectId:'goal',actorId:actor},{actor:{checkpoints:new Set(['cp1'])}},[]);
  verifyCase(4,{kind:'goal-reached',objectId:'goal',actorId:actor},{actor:{checkpoints:new Set(['cp1','cp2'])}},['set-winner']);
  verifyCase(5,{kind:'enemy-defeated',actorId:actor},{actor:{kills:5}},['grant-item']);
  verifyCase(6,{kind:'player-defeated',actorId:actor},{actor:{hp:0}},['observe']);
  verifyCase(7,{kind:'answer-correct',actorId:actor},{actor:{correct:5}},['set-permission']);
});
test('nested OR / AND are bounded and require an authoritative actor',()=>{
  const v=verify([rule('x','game-started',all(any(val('hp-at-most',2),val('kills-at-least',10)),val('correct-at-least',3)),[{kind:'message',text:'Ready'}])],objects);
  assert.ok(v.ok);
  assert.equal(run(v.rules,{kind:'game-started'},{actor:{hp:1,correct:2}}).effects.length,0);
  assert.equal(run(v.rules,{kind:'game-started'},{actor:{hp:3,kills:10,correct:3}}).effects.length,1);
  assert.equal(run(v.rules,{kind:'game-started'},{actor:{hp:NaN,correct:3}}).effects.length,0);
  assert.equal(run([ready.rules[7]],{kind:'answer-correct'},{actor:{correct:5}}).effects.length,0);
  assert.equal(run(v.rules,{kind:'game-started'},{actor:{hp:1,correct:3}},newEventBudget({steps:2})).exhausted,true);
});
test('invalid data, stale references, kind mismatch, commands, and oversized trees are rejected',()=>{
  const malformed=(x)=>verify([x],objects);
  assert.deepEqual(malformed(rule('r','goal-reached',null,[{kind:'end-game'}],'deleted')),{
    ok:false,issues:[{path:'rules[0].when.objectId',code:'missing-reference'}],
  });
  assert.equal(malformed(rule('r','goal-reached',null,[{kind:'end-game'}],'nest')).issues[0].code,'wrong-object-kind');
  assert.equal(malformed(rule('r','game-started',null,[{kind:'eval',code:'1+1'}])).ok,false);
  assert.equal(malformed(rule('r','game-started',null,[{kind:'sound',soundId:'https://external.test'}])).ok,false);
  assert.equal(malformed(rule('r','game-started',null,[{kind:'heal',amount:Infinity}])).ok,false);
  assert.equal(malformed(rule('r','game-started',null,[{kind:'heal',amount:-2}])).ok,false);
  const cyclic={kind:'all',conditions:[]};cyclic.conditions.push(cyclic);
  assert.equal(malformed(rule('r','game-started',cyclic,[{kind:'end-game'}])).issues[0].code,'limit');
  assert.equal(verify([cases[0],cases[0]],objects).issues[0].code,'duplicate');
});
test('rule budget is atomic and carries forward to stop repeated cascades and spawning',()=>{
  const e={kind:'timer-elapsed',objectId:'timer'};
  const budget=newEventBudget({spawned:9,steps:5});
  const first=run([ready.rules[2]],e,{},budget);
  assert.equal(first.remaining.spawned,1);
  assert.equal(budget.spawned,9);
  const second=run([ready.rules[2]],e,{},first.remaining);
  assert.equal(second.exhausted,true);
  assert.deepEqual(second.effects,[]);
  const flagContext={actor:{teamId:'red',items:{'blue-flag':1}}};
  assert.deepEqual(run([ready.rules[3]],{kind:'area-entered',objectId:'red-base'},flagContext).effects,[]);
  const limited=run([ready.rules[3]],{kind:'area-entered',objectId:'red-base',actorId:actor},
    {actor:{teamId:'red',items:{'blue-flag':1}}},newEventBudget({effects:1}));
  assert.equal(limited.exhausted,true);
  assert.equal(limited.fired,0);
  assert.deepEqual(limited.effects,[]);
  for(const value of Object.values(newEventBudget({steps:9999,fires:9999,effects:9999,spawned:9999})))assert.ok(value<1000);
});
test('actor inventory condition ignores inherited properties and wildcard trigger is explicit',()=>{
  const v=verify([rule('x','item-acquired',{kind:'holds-item',itemId:'wood',amount:1},[{kind:'message',text:'OK'}])],objects);
  assert.ok(v.ok);
  assert.equal(run(v.rules,{kind:'item-acquired',itemId:'ore'},{actor:{items:Object.create({wood:99})}}).effects.length,0);
  assert.equal(run(v.rules,{kind:'item-acquired',itemId:'ore'},{actor:{items:{wood:1}}}).effects.length,1);
});

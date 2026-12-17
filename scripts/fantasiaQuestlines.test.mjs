// node --experimental-strip-types scripts/fantasiaQuestlines.test.mjs
import assert from 'node:assert/strict';
import {advanceQuestlines as step,readQuestlines as read,questJournal as journal} from '../src/mini-games/gakuro-fantasia/fantasiaQuestlines.ts';
const root=read(undefined);
const ends=new Set();
function explore(s) {
  const j=journal(s);
  assert.deepEqual(j,journal(read(JSON.parse(JSON.stringify(s)))));
  assert.equal(j.consequences.length,s.decisions.length);
  assert.equal(step(s,'no-such-id','village'),s);
  if(j.completed){
    assert.equal(j.choices.length,0);
    assert.equal(s.decisions.length,5);
    ends.add(s.decisions.join('/'));
  }
  for(const c of j.choices){
    assert.equal(step(s,c.id,'field'),s);
    const next=step(s,c.id,c.site);
    assert.equal(step(next,c.id,c.site),next);
    assert.equal(s.decisions.length+1,next.decisions.length);
    explore(next);
  }
}
explore(root);
assert.equal(ends.size,10);
for(const invalid of [null,[],{version:2,decisions:[]},{version:1,decisions:['begin','wind','mill','grove']},{version:1,decisions:['begin','moss','mill','courier']},{version:1,decisions:['begin','begin']},{version:1,decisions:Array(6).fill('begin')}]) assert.equal(read(invalid),null);
assert.equal(journal(read({version:1,decisions:['begin','moss','orchard'],reputation:999})).reputation.wardens,4);
console.log('PASS: 10 valid routes, location checks, affiliation locks, immutable replay and save rejection');

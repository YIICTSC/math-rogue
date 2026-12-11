import assert from 'node:assert/strict';
import test from 'node:test';
import { parseWorkshopLedger, recordIslandProgram, runIslandWorkshop } from '../src/mini-games/gakuro-island/islandCodeWorkshopRules.ts';
test('in-order watering reaches marker, reversed order leaves a dry plot', () => {
 assert.equal(runIslandWorkshop('water',['water','step','step']).status,'complete');
 assert.equal(runIslandWorkshop('water',['step','step','water']).status,'not-yet');
});
test('light conditional skips on wet ground and runs on dry ground', () => {
 const r=runIslandWorkshop('light',['ifDry','light','step','ifDry','light']);
 assert.equal(r.status,'complete');
 assert.equal(r.trace[1].skipped,true);
 assert.deepEqual(r.lit,[false,true,false,false]);
 assert.equal(runIslandWorkshop('light',['step','light']).status,'not-yet');
});
test('repeat steps and waters two independent plots with step trace', () => {
 const r=runIslandWorkshop('robot',['repeat2','step','water']);
 assert.equal(r.status,'complete');
 assert.deepEqual(r.trace.map(t=>t.position),[0,1,1,2,2]);
 assert.deepEqual(r.trace[2].dry,[false,false,true,false]);
 assert.equal(runIslandWorkshop('robot',['step','water','step','water']).status,'not-yet');
});
test('rejects malformed, nested, out-of-topic and unbounded programs before any action', () => {
 for (const program of [[],['step','repeat2','step'],['repeat2','repeat2','water'],['step','light'],Array(13).fill('step')]) {
  const r=runIslandWorkshop('robot',program);
  assert.equal(r.status,'invalid');
  assert.equal(r.trace.length,0);
  assert.equal(r.position,0);
 }
});

test('an explicit lesson-clear record persists only successful programs, without inventing progress',()=>{
 const untouched={energy:10,inventory:{water:1}};
 assert.equal(recordIslandProgram(untouched,'water',['step','step','water']),null);
 const next=recordIslandProgram(untouched,'water',['water','step','step']);
 assert.deepEqual(next.workshopLessons,{version:1,completed:['water']});
 assert.equal(next.energy,untouched.energy);
 assert.equal(next.inventory,untouched.inventory);
 assert.equal(untouched.workshopLessons,undefined);
 assert.equal(recordIslandProgram(next,'water',['water','step','step']),null);
 assert.equal(parseWorkshopLedger({version:1,completed:['missing']}),undefined);
 assert.deepEqual(parseWorkshopLedger(next.workshopLessons),next.workshopLessons);
});

import assert from 'node:assert/strict';
import * as R from '../src/mini-games/school-clash/schoolRpg.ts';
const serialized=s=>JSON.parse(JSON.stringify(s));
const open=(mode,seed=77)=>{const s=R.createSchoolRpg(mode,seed);R.getSchoolDistrict(s);assert.ok(R.completeChapter(s,0));for(const area of ['road','station','arcade'])assert.ok(R.moveRpg(s,area));return s;};
const input=(s,i)=>{if(s.arcade.mode==='sequence'&&!s.arcade.revealed)assert.ok(R.hideRpgArcadePattern(s));if(s.arcade.mode==='prize')for(let n=0;n<5&&s.arcade.current!==i;n++)assert.ok(R.advanceRpgArcadeMarker(s));assert.ok(R.stepRpgArcade(s,i));};
let rejected=0,restored=0,cancelled=0,completed=0,repaired=0,malformed=0;
for(const mode of ['story','rogue'])for(const game of ['sequence','prize','reflection']){
 for(let progress=0;progress<5;progress++){
  const s=open(mode,100+progress);assert.ok(R.startRpgArcade(s,game));for(let n=0;n<progress;n++)input(s,s.arcade.pattern[n]);
  const before=serialized(s);assert.equal(R.rpgReturnBlock(s),'arcade');assert.equal(R.useRpgItem(s,'pass'),false);assert.equal(R.useRpgItem(s,'pass',true),false);assert.deepEqual(serialized(s),before);rejected+=2;
  const reload=R.readSchoolRpg(JSON.stringify(s));assert.deepEqual(reload,s);restored++;
  assert.ok(R.closeRpgArcade(reload));const returned=serialized(reload);assert.equal(R.rpgReturnBlock(reload),null);assert.ok(R.useRpgItem(reload,'pass'));assert.equal(reload.area,'club');assert.ok(!reload.items.pass);assert.equal(reload.arcade,null);assert.equal(reload.xp,returned.xp);assert.equal(reload.credits,returned.credits);assert.equal(reload.collectibles.length,returned.collectibles.length);assert.ok(R.moveRpg(reload,'road'));assert.deepEqual(R.readSchoolRpg(JSON.stringify(reload)),reload);cancelled++;
  // Create the exact former return-pass corruption: execute the normal valid
  // return operation after detaching only the active arcade, and then restore
  // its stale object, which the former implementation incorrectly retained.
  const legacy=serialized(before),stale=legacy.arcade;legacy.arcade=null;assert.ok(R.useRpgItem(legacy,'pass'));legacy.arcade=stale;
  const expected=serialized(legacy);expected.arcade=null;const fixed=R.readSchoolRpg(JSON.stringify(legacy));assert.deepEqual(fixed,expected);assert.ok(!fixed.items.pass);assert.ok(R.moveRpg(fixed,'road'));repaired++;
  for(const bad of [
   a=>{a.arcade.pattern[0]=7;},a=>{a.arcade.cursor=7;},a=>{a.arcade.attempts=9;},a=>{a.arcade.hits=6;},a=>{a.arcade.rewarded=true;},a=>{a.arcade.done=true;},a=>{delete a.arcade.done;},a=>{a.arcade.rewarded=null;},a=>{a.arcade.revealed=0;},a=>{a.arcade.mode='x';},a=>{a.visited=a.visited.filter(x=>x!=='arcade');},a=>{a.area='road';},a=>{a.checkpointArea='station';},a=>{a.checkpointArea='bad';}
  ]){const badState=serialized(legacy);bad(badState);assert.equal(R.readSchoolRpg(JSON.stringify(badState)),null);malformed++;}
 }
 const s=open(mode);assert.ok(R.startRpgArcade(s,game));for(const mark of s.arcade.pattern)input(s,mark);assert.equal(s.arcade.done,true);assert.equal(s.arcade.rewarded,true);const old=serialized(s);assert.equal(R.rpgReturnBlock(s),null);assert.ok(R.useRpgItem(s,'pass'));assert.equal(s.arcade,null);assert.equal(s.area,'club');assert.equal(s.xp,old.xp);assert.equal(s.credits,old.credits);assert.deepEqual(s.collectibles,old.collectibles);assert.deepEqual(R.readSchoolRpg(JSON.stringify(s)),s);completed++;
 const badCompleted=serialized(s);badCompleted.arcade=old.arcade;assert.equal(R.readSchoolRpg(JSON.stringify(badCompleted)),null);malformed++;
}
const s=R.createSchoolRpg('story');assert.equal(R.rpgReturnBlock(s),'already-there');assert.equal(R.useRpgItem(s,'pass'),false);assert.equal(s.items.pass,1);assert.ok(R.moveRpg(s,'road'));assert.ok(R.startEncounter(s));const combat=serialized(s);assert.equal(R.rpgReturnBlock(s),'combat');assert.equal(R.useRpgItem(s,'pass'),false);assert.deepEqual(serialized(s),combat);
console.log(JSON.stringify({activeReturnDenied:rejected,reloadActive:restored,cancelThenReturn:cancelled,completedThenReturn:completed,legacyRecovery:repaired,malformedRefused:malformed,passUnchanged:true,rewardsUnchanged:true,combatAndAlreadyThere:true}));

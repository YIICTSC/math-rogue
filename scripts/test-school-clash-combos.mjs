import assert from 'node:assert/strict';
import {createMatch,step,chainStep,attackData,ROSTER} from '../src/mini-games/school-clash/engine.ts';
import {createStory,advanceStory,stepStory,createRogueStory,chooseRogueRoute,chooseRogueReward} from '../src/mini-games/school-clash/storyEngine.ts';
import {emptyCareer,routeOptions} from '../src/mini-games/school-clash/rogueEngine.ts';
import {readRogueCheckpoint} from '../src/mini-games/school-clash/rogueSave.ts';
function duel(hero,dist=.9){const s=createMatch([hero,(hero+1)%6],[2,3],1,true);for(let i=0;i<90;i++)step(s);s.fighters[0].x=-dist/2;s.fighters[1].x=dist/2;return {s,p:s.fighters[0],enemy:s.fighters[1],tick:i=>step(s,i)};}
function belt(hero,dist=55,rogue=false){const s=rogue?createRogueStory(hero,(hero+1)%6,0,5,'combo',emptyCareer()):createStory(hero,(hero+1)%6,1);advanceStory(s);if(rogue)chooseRogueRoute(s,'street');for(let i=0;i<150&&!s.lock;i++)stepStory(s,{right:true});const p=s.player,e=s.foes[0];s.foes=[e];e.x=p.x+dist;e.z=p.z;e.hp=e.maxHp=1000;e.cooldown=999;return{s,p,enemy:e,tick:i=>stepStory(s,i)};}
function until(tick,check,limit=180){for(let i=0;i<limit;i++){if(check())return;tick({});}assert.ok(check(),'condition timed out');}
function chain(factory,hero,move,stages,rogue){const {s,p,enemy,tick}=factory(hero,undefined,rogue);const before=enemy.hp,damages=[],indices=[];
 tick({[move]:true});for(let n=0;n<stages;n++){
  if(n>0){tick({});tick({[move]:true});until(tick,()=>chainStep(p)===n);}
  until(tick,()=>p.confirmed===true);indices.push(chainStep(p));damages.push(enemy.hp);
  assert.ok(n===0?enemy.hp<before:enemy.hp<damages[n-1]);
 }
 assert.deepEqual(indices,Array.from({length:stages},(_,i)=>i));tick({});tick({[move]:true});until(tick,()=>!p.move);
 assert.equal(chainStep(p),0);assert.equal(!!p.confirmed,false);assert.equal(enemy.hp,damages.at(-1));
 console.log('HIT CONFIRMED',factory.name,rogue?'rogue':'',ROSTER[hero].name,move,indices,damages);
}
for(let hero=0;hero<12;hero++)for(const [move,count] of [['light',3],['heavy',2]]){chain(duel,hero,move,count);chain(belt,hero,move,count,false);chain(belt,hero,move,count,true);}
for(const factory of [duel,belt])for(const move of ['light','heavy']){
 const f=factory(0,factory===duel?5:200);f.tick({[move]:true});for(let i=0;i<attackData(f.p).wind;i++)f.tick({});f.tick({[move]:true});for(let i=0;i<90;i++){f.tick({});assert.equal(chainStep(f.p),0);}assert.equal(!!f.p.confirmed,false);
 const held=factory(0);for(let i=0;i<75;i++){held.tick({[move]:true});assert.equal(chainStep(held.p),0);} 
}
for(const move of ['light','heavy']){
 const s=createMatch([0,1],[2,3],1,false);for(let i=0;i<90;i++)step(s);s.training=true;const [p,e]=s.fighters;p.x=-.4;e.x=.4;
 // Simulate a held guard at contact by the actual guard input on the player side, rival attack.
 e.move=move;e.age=attackData(e).wind-1;step(s,{guard:true});assert.equal(s.event.kind,'parry');assert.equal(!!e.confirmed,false);assert.equal(chainStep(e),0);
 const s2=createMatch([0,1],[2,3],1,true);for(let i=0;i<90;i++)step(s2);const [a,b]=s2.fighters;a.x=-.4;b.x=.4;a.guard=true;a.guardAge=15;b.move=move;b.age=attackData(b).wind-1;step(s2,{guard:true});assert.equal(s2.event.kind,'block');assert.equal(!!b.confirmed,false);assert.equal(chainStep(b),0);
}
// New cadence: actual clearing two encounters before first perk, then boss. Safe checkpoints and legacy path.
const career=emptyCareer();
function simulate(cadence){const s=createRogueStory(0,1,0,19,'cadence-'+cadence,career);if(cadence)s.rogue.cadence='chapter';else delete s.rogue.cadence;advanceStory(s);let routes=0,rewards=0,waves=0,lastChoiceTick=0;const transitions=[],checkpoints=[],combatIntervals=[];
 for(let t=0;t<15000&&!['win','lose'].includes(s.phase);t++){
  if(s.phase==='route'){routes++;assert.ok(chooseRogueRoute(s,'street'));continue;}
  if(s.phase==='reward'){rewards++;combatIntervals.push(s.tick-lastChoiceTick);lastChoiceTick=s.tick;assert.ok(chooseRogueReward(s,s.rogue.offers[0]));continue;}
  if(s.phase==='clear'||s.phase==='intro'){advanceStory(s);continue;}
  const p=s.player,foes=s.foes.filter(e=>e.hp>0);const e=foes.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)*170-(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)*170))[0];
  const dir=e?.x<p.x?{left:true}:{right:true};let input=!e?{right:true}:p.move||p.stun>0?{}:Math.abs(e.z-p.z)>.105?{...(Math.abs(e.x-p.x)>75?dir:{}),[e.z>p.z?'down':'up']:true}:Math.abs(e.x-p.x)>73||Math.sign(e.x-p.x)!==p.face?dir:p.meter>=40&&foes.length>1?{skill:true}:{light:true};
  const prev=s.wave;stepStory(s,input);if(s.wave!==prev){waves++;transitions.push([s.stage,s.wave,s.phase]);if(s.phase==='play'){const cp=readRogueCheckpoint(JSON.stringify(s),career);assert.ok(cp);assert.equal(cp.wave,s.wave);checkpoints.push(cp);}}
 }
 assert.equal(s.phase,'win');assert.equal(waves,9);assert.equal(routes,cadence?3:9);assert.equal(rewards,cadence?6:9);
 if(cadence){assert.deepEqual(transitions.map(x=>x[2]),['play','reward','reward','play','reward','reward','play','reward','reward']);assert.equal(checkpoints.length,3);const corrupt=structuredClone(checkpoints[0]);corrupt.lock=true;assert.equal(readRogueCheckpoint(JSON.stringify(corrupt),career),null);const active=structuredClone(checkpoints[0]);active.foes=[{hp:10}];assert.equal(readRogueCheckpoint(JSON.stringify(active),career),null);}
 console.log('CADENCE',cadence?'chapter':'legacy',routes,'routes',rewards,'perks',waves,'completed waves','active combat intervals',combatIntervals,transitions);return combatIntervals.reduce((a,b)=>a+b,0)/combatIntervals.length;
}
const chapterMean=simulate(true),legacyMean=simulate(false);assert.ok(chapterMean>legacyMean*1.35,{chapterMean,legacyMean});console.log('Mean active engine ticks between rewards',chapterMean.toFixed(1),legacyMean.toFixed(1));
console.log('PASS 72 actual normal chains, missed/held/blocked/parried negatives, original 9 waves, new/legacy choice cadence and safe restores');

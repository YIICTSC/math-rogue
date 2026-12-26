import assert from 'node:assert/strict';
import {unpackBuzzAttrs,oracleBuzz,assertBuzz,beginBuzz,restoreOracle,READ,RACE,ANSWER,RESULT,A,B,U,D} from './quick-buzz-quiz-meet-driver.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const ties=[[1,0,1,0,0],[2,1,0,0,0],[0,1,1,0,0],[2,1,0,0,0],[2,1,0,0,0],[2,0,1,0,0],[1,1,0,0,0],[1,0,0,0,0]];
export function buzzAdapter(o){
 const read=k=>o.host.getAttribute('data-buzz-'+k.toLowerCase()),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'buzz '+k+'='+v);
 const snapshot=()=>o.host.evaluate(el=>Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-buzz-')).map(a=>[a.name.slice('data-buzz-'.length),a.value]))).then(unpackBuzzAttrs);
 async function tap(k){const off=await o.hold(k);await off();}
 async function advanceTo(goal){
  for(let i=0;i<1800;i++){
   const s=await snapshot();if(s.ticks===goal)return s;
   assert(s.ticks<goal&&!s.phase,'exact native buzz frame '+s.ticks+'/'+goal+' phase '+s.phase);
   await o.advance(Math.max(17,Math.min(2000,100*(goal-s.ticks-1))));
  }throw Error('no native buzz clock progress '+goal);
 }
 async function step(k=0,count=1){
  if(!count)return snapshot();const before=await snapshot();assert.equal(before.phase,0);let expected=before;
  for(let j=0;j<count;j++)expected=oracleBuzz(expected,j?0:k);
  if(k)await tap(k);const after=await advanceTo(expected.ticks);
  assert.deepEqual(after,expected,'exact native race / score / possession for real input '+k+' at '+before.ticks+' +'+count);assertBuzz(after,assert);return after;
 }
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);}else return step(k);}
 const parameters=seed=>want('level',(seed+2)&7);
 async function race(s=undefined){s=s??await snapshot();if(s.step===0)s=await step(0,READ-s.age);assert.equal(s.step,1);return s;}
 async function claim(){let s=await race();s=await step(A);assert.equal(s.owner,1);assert.equal(s.step,2);return s;}
 async function choose(s,wrong=false){
  assert.equal(s.owner,1);assert.equal(s.step,2);const target=wrong?(s.correct+1)%3:s.correct;
  while(s.selection!==target)s=await step((s.selection+1)%3===target?D:U);
  return s;
 }
 async function answer(s,wait=0,wrong=false){
  s=await choose(s,wrong);if(s.age<wait)s=await step(0,wait-s.age);
  s=await step(B);assert.equal(s.result,wrong?4:3);assert.equal(s.step,3);return s;
 }
 async function next(s){assert.equal(s.step,3);return step(0,RESULT-s.age);}
 async function humanRound(wait=0,wrong=false){
  let s=await snapshot();if(s.step===0||s.step===1)s=await claim();assert.equal(s.owner,1);
  return next(await answer(s,wait,wrong));
 }
 async function rivalRound(trySteal=false){
  let s=await snapshot();if(s.step===0){
   // Correct option navigation and confirm before the buzz race never acquires a right.
   s=await step(trySteal?B:0,READ-s.age);assert.equal(s.owner,0);if(trySteal)assert.equal(s.started,0);
  }else assert.equal(s.step,1);
  if(s.cpubuzz<0){s=await step(trySteal?B:0,RACE-s.age);assert.equal(s.result,8);}
  else {
   if(trySteal){if(s.age<s.cpubuzz-1)s=await step(B,s.cpubuzz-1-s.age);assert.equal(s.owner,0);
    // On the independent rival's exact scheduled tick, even A cannot steal.
    s=await step(A);assert.equal(s.owner,2);assert.equal(s.humanright,0);assert.equal(s.started,0);
    s=await step(B,s.cpudelay-s.age);
   }else {s=await step(0,s.cpubuzz-s.age);assert.equal(s.owner,2);s=await step(0,s.cpudelay-s.age);}
   assert.equal(s.result,s.cpugood?6:7);
  }
  return next(s);
 }
 function assertWin(s){assert.equal(s.phase,1);assert.equal(s.committed,s.length);assert(s.player>0&&s.player>s.cpu&&s.humancorrect>0);assert.equal(s.score,Math.max(0,s.player)*100+s.humancorrect*50);return s;}
 async function win(index,wait=0){
  let s=await snapshot();if(!s.trial&&Number.isInteger(index))assert.equal(s.level,index);
  if(s.step===3)s=await next(s);
  while(!s.phase){assert(s.step!==2||s.owner===1);s=await humanRound(wait);}
  return assertWin(s);
 }
 async function lose(kind='cpu'){
  let s=await snapshot();
  if(kind==='cpu'||kind==='no-right'){
   while(!s.phase)s=await rivalRound(kind==='no-right');
   assert.equal(s.started,0);assert.equal(s.humanright,0);assert.equal(s.humancorrect,0);assert(s.cpucorrect>=1&&s.cpuright>=1);assert(s.mutual>=1);
   // With stage 1 or 3 the rival may have fewer points, but the player
   // has no correct responses or positive score. This is genuine no-clear,
   // not a fabricated CPU victory. At other stages the CPU wins on points.
   if(s.level!==1&&s.level!==3)assert(s.cpu>s.player);
  }else if(kind==='tie'){
   const plan=ties[s.level];assert(s.trial);
   while(!s.phase){const action=plan[s.question];s=action===0?await rivalRound(false):await humanRound(0,action===2);}
   assert.equal(s.player,s.cpu);assert(s.humancorrect>0&&s.cpucorrect>0);
  }else if(kind==='wrong'){
   while(!s.phase)s=await humanRound(0,true);
   assert.equal(s.humanwrong,s.length);assert.equal(s.humancorrect,0);
  }else if(kind==='timeout'){
   // One genuine answer timeout + four promptly incorrect responses.
   // Five answer expiries would outlast ordinary host 60s, so don't fake a verdict.
   s=await claim();s=await step(0,ANSWER-s.age);assert.equal(s.result,5);s=await next(s);
   while(!s.phase)s=await humanRound(0,true);
   assert.equal(s.timeouts,1);assert.equal(s.humanwrong,5);assert.equal(s.humancorrect,0);
  }else throw Error('unknown buzz loss '+kind);
  assert.equal(s.phase,2);assert.equal(s.committed,s.length);assert(!(s.player>0&&s.player>s.cpu));assert(s.ticks<600,'true native failure before normal host cutoff');return s;
 }
 async function partial(){let s=await snapshot();if(!s.committed)s=await humanRound();assert.equal(s.phase,0);assert.equal(s.committed,1);assert.equal(s.humancorrect,1);assert.equal(s.player,2);return s;}
 async function hostClockProgress(){
  // 3 slow successes, then take the 4th right and leave it unconfirmed.
  // Across all seeds at tick443, the fastest future natural terminal is
  // tick622; the true 60-second host deadline therefore wins the race.
  let s=await snapshot();while(s.committed<3)s=await humanRound(77);
  s=await claim();assert.equal(s.question,3);assert.equal(s.step,2);assert.equal(s.owner,1);assert.equal(s.humancorrect,3);assert.equal(s.started,1);assert.equal(s.ticks,443);assert.equal(s.phase,0);return s;
 }
 async function negative(kind){if(kind==='partial')return partial();throw Error('unknown buzz negative '+kind);}
 async function lateHold(){
  // Untimed host still has genuine independent CPU and per-question deadline.
  // A 49-second idle wait would lose. Play four slow valid answers, then
  // use lateWin to answer the fifth equally slowly, crossing 64.1 seconds.
  let s=await snapshot();assert.equal(s.untimed,1);
  while(s.committed<4)s=await humanRound(77);
  assert.equal(s.phase,0);assert.equal(s.question,4);assert.equal(s.step,0);assert.equal(s.humancorrect,4);assert(s.ticks>=530);return s;
 }
 async function lateWin(){const s=await win(8,77);assert(s.ticks>=660&&s.humancorrect===5);return s;}
 async function canonicalFrame(){
  let s=await snapshot();assert.equal(s.level,0);assert.equal(s.trial,1);assert.equal(s.untimed,1);assert.equal(s.question,0);assert.equal(s.started,0);
  s=await rivalRound(false);assert.equal(s.cpu,2);assert.equal(s.started,0);s=await humanRound();assert.equal(s.player,2);
  s=await claim();s=await choose(s,false);
  assert.equal(s.ticks,183);assert.equal(s.question,2);assert.equal(s.step,2);assert.equal(s.owner,1);assert.equal(s.age,1);
  assert.equal(s.player,2);assert.equal(s.cpu,2);assert.equal(s.humancorrect,1);assert.equal(s.cpucorrect,1);assert.equal(s.selection,2);assert.equal(s.correct,2);assert.equal(s.committed,2);
  return s;
 }
 async function finishCanonical(){const start=await snapshot();assert.equal(start.question,2);assert.equal(start.owner,1);assert.equal(start.player,2);assert.equal(start.cpu,2);return win(8);}
 return {read,n,want,press,step,snapshot,advanceTo,claim,choose,answer,next,humanRound,rivalRound,partial,hostClockProgress,win,lose,negative,lateHold,lateWin,canonicalFrame,finishCanonical,parameters};
}
export const buzzMode={
 shell:'.quick-buzz-quiz-meet',attr:'data-buzz-',control:'data-buzz-control',title:'[data-buzz-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'lab/pocket-quick-buzz-quiz-meet',type:'quickbuzz',titleName:'FrankenMacCharDeeDen Level 1: MIND (rules reference)',author:'poevoid',titleDisplay:'Quick-Buzz Quiz Meet',
 driver:buzzAdapter,save:'learning-rogue:quick-buzz-quiz-meet:v1',seeded:true,shortMs:60_000,lateMs:64_100,lateMinMs:64_100,fullKind:'buzz',progressBeforeWait:true,
 trials:['cpu','wrong','timeout','tie','no-right','host-clock'],nativeFails:['cpu','wrong','timeout','tie','no-right'],qualifiedTests:['wrong','timeout','tie','host-clock'],
 ready:async g=>{await g.want('stage',8);await g.want('trial',1);await g.want('phase',0);await g.want('question',0);await g.want('started',0);},
 quiet:async g=>{await g.want('untimed',1);await g.want('left',0);},ordinaryQuiet:async g=>{await g.want('untimed',1);await g.want('left',0);},
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.hostClockProgress(),negative:(g,k)=>g.negative(k),lateHold:g=>g.lateHold(),lateWin:g=>g.lateWin(),
 canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertBuzzPartialSave(save,s){
 assert.equal(save.v,1);assert.equal(save.open,1);assert.equal(save.best,0);assert.deepEqual(save.records,Array(8).fill(0));
 assert.deepEqual(save.resume,{stage:s.level,completed:s.committed,humanright:s.humanright,humancorrect:s.humancorrect,cpuright:s.cpuright,cpucorrect:s.cpucorrect,mutual:s.mutual,timeouts:s.timeouts});
}
export function assertBuzzFullSave(save,s){
 assert.equal(save.v,1);assert.equal(save.open,Math.min(8,s.level+2));assert.equal(save.best,s.score);assert.equal(save.records[s.level],s.score);assert.equal(save.resume,null);
}
export function assertBuzzRestored(s,previous){
 // Resume always discards the active unresolved possession and starts the
 // next question from its saved scoring ledger, not previous transient age.
 const expected=restoreOracle(previous.level,previous.committed,previous.humanright,previous.humancorrect,previous.cpuright,previous.cpucorrect,previous.mutual,previous.timeouts);
 assert(expected);assert.equal(s.phase,0);assert.equal(s.step,0);assert.equal(s.owner,0);assert.equal(s.question,expected.question);
 for(const k of ['level','length','question','player','cpu','humanright','cpuright','humancorrect','cpucorrect','mutual','timeouts','humanwrong','cpuwrong','committed','score','correct'])assert.equal(s[k],expected[k],k);
}

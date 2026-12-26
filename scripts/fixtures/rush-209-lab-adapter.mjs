import assert from 'node:assert/strict';
import {unpackLabAttrs,oracleLab,assertLab,winningPlan,losingPlan,tyingPlan,plans,restoreOracle,CHOOSE,REPORT,A,B} from './two-stage-lab-contest-driver.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function labAdapter(o){
 const read=k=>o.host.getAttribute('data-lab-'+k.toLowerCase()),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'lab '+k+'='+v);
 const snapshot=()=>o.host.evaluate(el=>Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-lab-')).map(a=>[a.name.slice('data-lab-'.length),a.value]))).then(unpackLabAttrs);
 async function tap(k){const off=await o.hold(k);await off();}
 async function advanceTo(goal){for(let i=0;i<1800;i++){const s=await snapshot();if(s.ticks===goal)return s;assert(s.ticks<goal&&!s.phase,'exact lab frame '+s.ticks+'/'+goal);await o.advance(Math.max(17,Math.min(2000,100*(goal-s.ticks-1))));}throw Error('no native lab clock progress '+goal);}
 async function step(k=0,count=1){
  if(!count)return snapshot();const before=await snapshot();assert.equal(before.phase,0);let expected=before;
  for(let i=0;i<count;i++)expected=oracleLab(expected,i?0:k);
  if(k)await tap(k);const after=await advanceTo(expected.ticks);assert.deepEqual(after,expected,'actual lab state native/readings guard '+k+' tick '+before.ticks+' +'+count);assertLab(after,assert);return after;
 }
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);}else return step(k);}
 // The natural common host supplies runSeed; actual round two passes runSeed+2.
 const parameters=seed=>want('level',((seed+2)%8+8)%8);
 async function report(key,delay=0){
  let s=await snapshot();assert.equal(s.step,CHOOSE);if(delay)s=await step(0,delay);
  const energy=s.henergy;s=await step(key);assert.equal(s.step,1);assert.equal(s.cfirst,0);assert.equal(s.hguard,+(key===B));assert.equal(s.henergy,energy- +(key===B));assert.equal(s.hsecond===0,key===B);
  s=await step(0,8);assert.equal(s.step,2);assert(s.cfirst>0&&s.csecond===0);
  s=await step(0,8);assert.equal(s.step,REPORT);return s;
 }
 async function next(){const s=await snapshot();assert.equal(s.step,REPORT);return step(0,18-s.age);}
 async function execute(plan,delay=0,stop=Infinity){
  let s=await snapshot();if(s.step===REPORT)s=await next();
  while(!s.phase&&s.committed<stop){
   assert.equal(s.step,CHOOSE);s=await report((plan.history>>s.round)&1?B:A,delay);
   const expected=plan.reports[s.round];for(const k of ['hfirst','hsecond','cfirst','csecond','henergy','cenergy','hguard','cguard','hvalue','cvalue','result','hseals','cseals','committed','history'])assert.equal(s[k],expected[k],k);
   s=await next();
  }
  if(s.phase){assert.equal(s.hseals,plan.hseals);assert.equal(s.cseals,plan.cseals);assert.equal(s.phase,plan.phase);assert.equal(s.committed,s.length);}
  return s;
 }
 async function win(index,delay=0){const s=await snapshot();if(!s.trial&&Number.isInteger(index))assert.equal(s.level,index);const result=await execute(winningPlan(s.level,!!s.trial,true),delay);assert.equal(result.phase,1);assert(result.hseals>result.cseals&&result.started);return result;}
 async function lose(kind='cpu'){
  const s=await snapshot();assert(s.trial);const candidates=plans(s.level,true);let p;
  if(kind==='cpu')p=losingPlan(s.level,true);
  else if(kind==='tie')p=tyingPlan(s.level,true);
  else if(kind==='guard-loss')p=candidates.find(x=>x.cseals>x.hseals&&x.reports.some(r=>r.result===4));
  else throw Error('unknown native lab loss '+kind);
  assert(p);const result=await execute(p);assert.equal(result.phase,2);assert.equal(result.started,1);assert(result.ticks<600);
  if(kind==='tie')assert.equal(result.cseals,result.hseals);else assert(result.cseals>result.hseals);
  return result;
 }
 async function partial(){const s=await snapshot();assert.equal(s.committed,0);const result=await execute(winningPlan(s.level,!!s.trial,true),0,1);assert.equal(result.phase,0);assert.equal(result.committed,1);return result;}
 async function hostClockProgress(){const s=await partial();assert.equal(s.step,CHOOSE);assert(s.started);return s;}
 async function negative(kind,playAt){
  if(kind==='idle-clock'||kind==='irrelevant-clock'){
   // The host's real clock includes mounting time; native ticks do not.
   // Exercise actual irrelevant/idle input, with independent state comparison,
   // until 57 actual host seconds, then require the same genuine 60s cut.
   let s=await step(kind==='irrelevant-clock'?4:0,1);
   if(Number.isFinite(playAt)){
    const elapsed=async()=>(await o.page.evaluate(()=>performance.now()))-playAt;
    while(await elapsed()<57_000){const left=57_000-await elapsed();s=await step(0,Math.max(1,Math.min(10,Math.floor(left/100))));assert.equal(s.started,0);assert.equal(s.committed,0);}
    assert(await elapsed()>=57_000&&await elapsed()<59_000);
   }else s=await step(0,569);
   assert.equal(s.phase,0);assert.equal(s.step,CHOOSE);assert.equal(s.started,0);assert.equal(s.committed,0);return s;
  }throw Error('unknown lab negative '+kind);
 }
 async function lateHold(){const s=await snapshot();assert(s.untimed);const r=await execute(winningPlan(s.level,true,true),138,4);assert.equal(r.phase,0);assert.equal(r.committed,4);assert.equal(r.ticks,692);return r;}
 async function lateWin(){const s=await snapshot();const r=await execute(winningPlan(s.level,true,true),138);assert.equal(r.phase,1);assert.equal(r.ticks,865);return r;}
 async function canonicalFrame(){const s=await snapshot();assert.equal(s.level,0);assert(s.trial&&s.untimed);assert.equal((await report(A)).result,1);await next();const r=await report(A);assert.equal(r.ticks,52);assert.equal(r.result,5);assert.equal(r.hseals,1);assert.equal(r.cseals,0);assert.equal(r.hvalue,6);assert.equal(r.cvalue,4);assert.equal(r.henergy,4);assert.equal(r.cenergy,3);assert.equal(r.cguard,1);return r;}
 async function finishCanonical(){const s=await snapshot();assert.equal(s.result,5);const r=await execute(winningPlan(0,true,false));assert.equal(r.phase,1);return r;}
 return {read,n,want,press,step,snapshot,advanceTo,report,next,execute,partial,hostClockProgress,win,lose,negative,lateHold,lateWin,canonicalFrame,finishCanonical,parameters};
}
export const labMode={
 shell:'.two-stage-lab-contest',attr:'data-lab-',control:'data-lab-control',title:'[data-lab-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'lab/pocket-two-stage-lab-contest',type:'twostagelab',titleName:'Tunnel Terror (rules reference)',author:'Tom Millichamp & Jamie Millichamp',titleDisplay:'Two-Stage Lab Contest',
 driver:labAdapter,save:'learning-rogue:two-stage-lab-contest:v1',seeded:true,shortMs:60_000,lateMs:64_100,lateMinMs:64_100,fullKind:'lab',progressBeforeWait:true,
 trials:['cpu','tie','guard-loss','host-clock','idle-clock','irrelevant-clock'],nativeFails:['cpu','tie','guard-loss'],qualifiedTests:['cpu','tie','guard-loss','host-clock'],
 ready:async g=>{await g.want('stage',8);await g.want('trial',1);await g.want('phase',0);await g.want('round',0);await g.want('started',0);},
 quiet:async g=>{await g.want('untimed',1);await g.want('left',0);},ordinaryQuiet:async g=>{await g.want('untimed',1);await g.want('left',0);},
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.hostClockProgress(),negative:(g,k,playAt)=>g.negative(k,playAt),lateHold:g=>g.lateHold(),lateWin:g=>g.lateWin(),
 canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertLabPartialSave(save,s){assert.equal(save.v,1);assert.deepEqual(save.resume,{stage:s.level,completed:s.committed,history:s.history});}
export function assertLabFullSave(save,s){assert.equal(save.v,1);assert.equal(save.open,Math.min(8,s.level+2));assert.equal(save.best,s.score);assert.equal(save.records[s.level],s.score);assert.equal(save.resume,null);}
export function assertLabRestored(s,previous){const expected=restoreOracle(previous.level,previous.committed,previous.history);assert(expected);assert.deepEqual(s,expected);}

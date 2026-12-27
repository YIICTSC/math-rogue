import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fields,beginLab,oracleLab,restoreOracle,vector,readLabCore,assertLab,plans,winningPlan,losingPlan,tyingPlan,A,B,CHOOSE,REPORT} from './fixtures/two-stage-lab-contest-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance}=await WebAssembly.instantiate(await readFile(wasm));const core=instance.exports;let model,observations=0;const commands=[],rows=[];
function check(){const actual=readLabCore(core);assert.deepEqual(actual,model,'WASM/reference tick '+model.ticks);assertLab(model,assert);rows.push(vector(model).join(' '));observations++;return model;}
function start(stage,trial,untimed){commands.push('B '+stage+' '+Number(trial)+' '+Number(untimed));core.lab_begin(stage,+trial,+untimed);model=beginLab(stage,trial,untimed);return check();}
function tick(mask=0){commands.push('T '+mask);core.lab_tick(mask);model=oracleLab(model,mask);return check();}
function idle(n){for(let i=0;i<n;i++)tick();return model;}
function play(plan,waiting=0){let i=0;while(!model.phase){assert(++i<4000);tick(model.step===CHOOSE&&model.age>=waiting?((plan.history>>model.round)&1?B:A):0);}assert.equal(model.phase,plan.phase);assert.equal(model.hseals,plan.hseals);assert.equal(model.cseals,plan.cseals);return model;}
let alternatives=0,blocks=0,opponentBlocks=0,ties=0;
for(let st=0;st<8;st++)for(const short of [true,false]){
 const all=plans(st,short),good=winningPlan(st,short,true),bad=losingPlan(st,short),tie=tyingPlan(st,short);
 assert(good&&bad&&tie,'all three legal outcomes '+st+'/'+short);alternatives+=all.length;
 for(const p of [good,bad,tie]){
  start(st,short,true);
  for(const expected of p.reports){tick(expected.hguard?B:A);assert.equal(model.cfirst,0);idle(8);assert(model.cfirst>0);assert.equal(model.csecond,0);idle(8);assert.equal(model.step,REPORT);
   for(const k of fields.filter(k=>!['ticks','age','left','score','event'].includes(k)))assert.equal(model[k],expected[k],k);
   if(model.result===4)blocks++;if(model.result===5)opponentBlocks++;if(model.result===3)ties++;idle(18);
  }assert.equal(model.phase,p.phase);assert.equal(model.hseals,p.hseals);assert.equal(model.cseals,p.cseals);
 }
}
assert(blocks>0&&opponentBlocks>0&&ties>0);
// Same first readings, different branch and actual CPU score stopped by protection.
start(3,true,true);const a0=model;tick(A);idle(16);const aReport=model;assert.equal(aReport.result,2);assert.equal(aReport.cseals,1);
start(3,true,true);assert.equal(model.hfirst,a0.hfirst);tick(B);assert.equal(model.henergy,a0.henergy-1);assert.equal(model.hsecond,0);idle(16);assert.equal(model.cfirst,aReport.cfirst);assert.equal(model.csecond,aReport.csecond);assert.equal(model.cvalue,aReport.cvalue);assert.equal(model.result,4);assert.equal(model.cseals,0);
// A real CPU guard, preventing a human seal despite the higher actual total.
start(0,true,true);tick(A);idle(34);tick(A);idle(16);assert.equal(model.cguard,1);assert.equal(model.result,5);assert(model.hvalue>model.cvalue);assert.equal(model.hseals,1);
// Tie independently consumes both energy, bounded at zero.
start(0,true,true);tick(A);idle(34);const tieH=model.henergy,tieC=model.cenergy;tick(B);idle(16);assert.equal(model.result,3);assert.equal(model.henergy,tieH-2);assert.equal(model.cenergy,tieC-2);
// Repeated legitimate guards consume energy, zero B is rejected and never qualifies anew.
start(3,true,true);while(model.step!==CHOOSE||model.henergy>0){if(model.step===CHOOSE)tick(B);else tick();assert.equal(model.phase,0);}const empty=model;tick(B);assert.equal(model.step,0);assert.equal(model.event,7);assert.equal(model.henergy,0);assert.equal(model.history,empty.history);assert.equal(model.hfirst,empty.hfirst);assert.equal(model.committed,empty.committed);tick(A);assert.equal(model.step,1);assert(model.hsecond>0);
// Delayed Jikkuri, true result without overall deadline.
start(6,true,true);const late=play(winningPlan(6,true,true),138);assert(late.ticks>650&&late.phase===1);
start(6,true,true);assert.equal(play(losingPlan(6,true),138).phase,2);
start(0,true,false);idle(650);assert.equal(model.phase,3);assert.equal(model.started,0);assert.equal(model.committed,0);const frozen=model;tick(A|B);assert.deepEqual(model,frozen);
start(0,true,true);idle(800);assert.equal(model.phase,0);assert.equal(model.started,0);tick(A|B);assert.equal(model.step,0);
// Exact checkpoint replays only actual completed decisions, not arbitrary state.
start(3,false,true);tick(A);idle(34);tick(B);idle(34);const committed=model;tick(A);idle(2);
const args=[committed.level,committed.committed,committed.history];commands.push('R '+args.join(' '));assert.equal(core.lab_restore(...args),1);model=restoreOracle(...args);check();for(const k of ['henergy','cenergy','hseals','cseals','hfirst','history','round','committed'])assert.equal(model[k],committed[k]);
const p=vector(model);commands.push('R 3 2 4');assert.equal(core.lab_restore(3,2,4),0);assert.deepEqual(vector(readLabCore(core)),p);check();
commands.push('R 3 7 127');assert.equal(core.lab_restore(3,7,127),0);check();
// A broad independent sequence of actual discrete legal and irrelevant inputs.
let seed=0x208bad01;
for(let r=0;r<100;r++){start(r%8,r%3!==0,r%2===0);for(let t=0;t<800&&!model.phase;t++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick([0,0,0,0,A,B,4,8,1,2,A|B,63][seed%12]);}if(model.phase){const s=model;tick(63);assert.deepEqual(model,s);}}
const out=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(out.status,0,out.stderr);const actual=out.stdout.trim().split('\n');assert.equal(actual.length,rows.length);for(let i=0;i<rows.length;i++)assert.equal(actual[i],rows[i],'native/reference '+i);
console.log('Two-stage native/WASM/reference',observations,'x',fields.length,'legal game alternatives',alternatives,'qualified wins, real CPU wins and ties across all 8 short/full profiles; actual H blocks',blocks,'CPU blocks',opponentBlocks,'ties',ties,'zero B, repeat guard, late, normal clock, restore.');

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fields,questions,beginBuzz,restoreOracle,oracleBuzz,vector,readBuzzCore,assertBuzz,correctMask,runBuzzPlan,A,B,D,READ} from './fixtures/quick-buzz-quiz-meet-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
assert.equal(questions.length,120);
assert.equal(new Set(questions.map(q=>q.q[0])).size,120);
for(const [i,q] of questions.entries()){
 assert.equal(q.q.length,3);assert.equal(q.options.length,3);assert(q.correct>=0&&q.correct<3);
 assert(!/[一-龯]/u.test(q.q[2]));for(const o of q.options){assert.equal(o.length,3);assert(!/[一-龯]/u.test(o[2]));}
 for(let l=0;l<3;l++){assert.equal(new Set(q.options.map(o=>o[l])).size,3);assert(q.q[l].length>0);}
}
assert.deepEqual([0,1,2].map(n=>questions.filter(q=>q.correct===n).length),[40,40,40]);
const header='/* Generated from independently authored questions.json. */\nstatic const unsigned char answers[120]={\n'+Array.from({length:8},(_,s)=>'  '+questions.slice(s*15,s*15+15).map(q=>q.correct).join(',')+',').join('\n')+'\n};\n';
assert.equal(await readFile('vendor/learning-rogue-quick-buzz/answers.h','utf8'),header);
const {instance}=await WebAssembly.instantiate(await readFile(wasm));const core=instance.exports;let model,observations=0;const commands=[],rows=[];
const check=()=>{const current=readBuzzCore(core);assert.deepEqual(current,model,'wasm/reference tick '+model.ticks);assertBuzz(model,assert);rows.push(vector(model).join(' '));observations++;return model;};
function start(stage,trial,untimed){commands.push('B '+stage+' '+Number(trial)+' '+Number(untimed));core.buzz_begin(stage,+trial,+untimed);model=beginBuzz(stage,trial,untimed);return check();}
function tick(mask=0){commands.push('T '+mask);core.buzz_tick(mask);model=oracleBuzz(model,mask);return check();}
function idle(n){for(let i=0;i<n;i++)tick(0);return model;}
function drive(mode){let guard=0;while(!model.phase){assert(++guard<3000);let key=0;if(mode==='correct')key=correctMask(model);else if(mode==='late')key=correctMask(model,77);else if(mode==='tie'&&[2,4].includes(model.question))key=correctMask(model);else if(mode==='partial'&&[1,2,4].includes(model.question))key=correctMask(model);else if(mode==='wrong'){key=model.step===1?A:model.step===2&&model.owner===1?(model.selection===model.correct?D:B):0;}else if(mode==='timeout'&&model.step===1)key=A;tick(key);}return model;}
for(let stage=0;stage<8;stage++){
 start(stage,true,true);let s=drive('correct');assert.equal(s.phase,1);assert.equal(s.humancorrect,5);assert.equal(s.cpu,0);assert.equal(s.humanright,5);
 start(stage,false,true);s=drive('correct');assert.equal(s.phase,1);assert.equal(s.humancorrect,15);assert.equal(s.player,30);
}
// Early buzz plus correct selection and confirmation does not earn a right.
start(0,true,true);for(let i=0;i<READ;i++)tick(A|D|B);assert.equal(model.step,1);assert.equal(model.started,0);assert.equal(model.player,0);
for(let i=0;i<model.cpubuzz-1;i++)tick(D|B);assert.equal(model.owner,0);assert.equal(model.humanright,0);
// Simultaneous due-tick human attempt loses to existing CPU schedule.
tick(A|B|D);assert.equal(model.owner,2);assert.equal(model.humanright,0);assert.equal(model.started,0);
while(model.step===2)tick(A|D|B);assert.equal(model.result,6);assert.equal(model.cpu,2);assert.equal(model.player,0);
idle(15);assert.equal(model.question,1);idle(40+38);assert.equal(model.result,8);assert.equal(model.mutual,1);assert.equal(model.player,-1);assert.equal(model.cpu,1);
start(0,true,true);let s=drive('idle');assert.equal(s.phase,2);assert(s.cpucorrect>0&&s.cpu>s.player&&s.started===0);
start(0,true,true);s=drive('tie');assert.equal(s.player,s.cpu);assert.equal(s.phase,2);assert(s.humancorrect>0&&s.cpucorrect>0);
start(0,true,true);s=drive('partial');assert.equal(s.phase,1);assert.equal(s.humancorrect,3);assert.equal(s.cpucorrect,2);assert.equal(s.player,6);assert.equal(s.cpu,4);
start(0,true,true);s=drive('wrong');assert.equal(s.phase,2);assert.equal(s.humanwrong,5);assert.equal(s.humancorrect,0);
start(0,true,true);s=drive('timeout');assert.equal(s.phase,2);assert.equal(s.timeouts,5);
start(0,true,true);s=drive('late');assert.equal(s.phase,1);assert(s.ticks>450);assert(s.humancorrect===5);
start(0,true,false);
// A slow but valid player exceeds the overall stand-alone timer.
while(!model.phase){const wait=model.step===1?(model.cpubuzz<0?35:model.cpubuzz-2):0;let k=0;if(model.step===1&&model.age>=wait)k=A;else if(model.step===2&&model.owner===1)k=correctMask(model,78);tick(k);}
assert.equal(model.phase,3);assert.equal(model.ticks,650);
start(3,false,true);while(model.committed<4)tick(correctMask(model));let saved=model;
let args=[saved.level,saved.committed,saved.humanright,saved.humancorrect,saved.cpuright,saved.cpucorrect,saved.mutual,saved.timeouts];
commands.push('R '+args.join(' '));assert.equal(core.buzz_restore(...args),1);model=restoreOracle(...args);check();assert.equal(model.question,4);assert.equal(model.step,0);assert.equal(model.player,8);const prior=vector(model);
commands.push('R 3 4 4 5 0 0 0 0');assert.equal(core.buzz_restore(3,4,4,5,0,0,0,0),0);assert.deepEqual(vector(readBuzzCore(core)),prior);check();s=drive('correct');assert.equal(s.humancorrect,15);
// Independently scheduled varied random legal/irrelevant/combined actions.
let seed=0xb2042601;
for(let r=0;r<110;r++){
 start(r%8,r%3!==0,r%2!==0);
 for(let t=0;t<1000&&!model.phase;t++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const k=[0,0,A,B,D,4,1,2,A|B,D|B,63][seed%11];tick(k);}
 if(model.phase){const locked={...model};tick(63);assert.deepEqual(model,locked);}
}
const run=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(run.status,0,run.stderr);
const actual=run.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<rows.length;i++)assert.equal(actual[i],rows[i],'native/reference '+i);
assert.equal(runBuzzPlan(0,true,'late').state.phase,1);
console.log('quick buzz native/WASM/independent event oracle',observations,'x',fields.length,'all 8 full+short; pre-buzz/CPU possession/tie/wrong/timeout/mutual/late/clock/restore passed.');

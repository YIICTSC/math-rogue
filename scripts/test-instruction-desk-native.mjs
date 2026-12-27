import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {DeskReference,fields,module} from './fixtures/instruction-desk-reference.mjs';
import {choice,history,page} from './fixtures/instruction-desk-driver.mjs';
const [bin,wasm]=process.argv.slice(2),e=(await WebAssembly.instantiate(readFileSync(wasm))).instance.exports;
assert.equal(e.desk_fields(),187);const ref=new DeskReference(),lines=[],states=[];
const state=()=>Object.fromEntries(fields.map((k,i)=>[k,e.desk_get(i)]));
function compare(){const a=fields.map((_,i)=>e.desk_get(i));assert.deepEqual(a,ref.values());states.push(a.join(' '));}
function begin(stage,short=0,host=1){lines.push('B '+stage+' '+short+' '+host);e.desk_begin(stage,short,host);ref.begin(stage,short,host);compare();return state();}
function step(held=0,edge=0){
 const before=state();lines.push('T '+held+' '+edge);e.desk_tick(held,edge);ref.tick(held,edge);compare();const s=state();
 assert.equal(s.seals,4+2*s.correct-s.missed);assert.equal(s.integrity,3-s.wrong);assert.equal(s.corruption,s.wrong);
 assert.equal(s.loads,s.autoLoads+s.passLoads+s.rejectLoads);assert.equal(s.missed,s.autoLoads);assert(s.correct+s.wrong<=s.accepted);assert(s.pageCount<=s.capacity);
 if(s.loads>before.loads){
  assert.equal(before.state,0);assert.equal(s.lastSlot,before.slot);assert.equal(s.lastLane,before.lane);assert.equal(s['head'+before.lane],before['head'+before.lane]+1);
  const t=before.tray,i=before.position;assert.equal(history(s,t,i,'Id'),before.slot);assert.equal(history(s,t,i,'Lane'),before.lane);assert.equal(history(s,t,i,'Goal'),before.goal);
  const k=history(s,t,i,'Page');if(k>=0){assert.equal(page(s,t,k,'Id'),before.slot);if(history(s,t,i,'Result')===5){assert.equal(page(s,t,k,'A'),0);assert.equal(page(s,t,k,'B'),0);assert.equal(page(s,t,k,'Kind'),4);}else{assert.equal(page(s,t,k,'A'),s.lastA);assert.equal(page(s,t,k,'B'),s.lastB);}}
 }
 if(before.state!==0&&edge&(4|8)&&!(edge&16)){assert.equal(s.accepted,before.accepted);}
 return s;
}
function until(pred,limit=1800){for(let n=0;n<limit;n++){const s=state();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));step();}throw Error('No next state');}
function one(k){let s=state();if(s.state===1)s=until(q=>q.state===0);assert.equal(s.state,0);const id=s.slot,old=s.loads;if(k===undefined)k=choice(s);if(k)step(k,k);s=until(q=>q.loads>old||q.phase);assert.equal(s.lastSlot,id);return s;}
function tray(){let s=state();for(let i=0;i<12&&!s.phase&&s.state!==2;i++)s=one();return s;}
function solve(stage,short=0,late=0){
 begin(stage,short,1);const first=tray();assert.equal(first.state,2);assert.equal(first.completed,1);assert.equal(first.valid0,short?2:3);
 const f=first.age;const before=first;
 if(late){for(let n=0;n<late;n++)step();assert.equal(state().loads,before.loads);assert.equal(state().seals,before.seals);assert.equal(state().valid0,before.valid0);assert.equal(state().state,2);assert.equal(state().phase,0);}
 step(16,16);assert.notEqual(state().goal,before.goal);const end=tray();assert.equal(end.phase,1);assert.equal(end.completed,2);assert.equal(end.correct,end.count*2);assert.equal(end.wrong,0);assert.equal(end.missed,0);assert.equal(end.valid0,short?2:3);assert.equal(end.valid1,end.valid0);
 for(let i=0;i<end.count;i++){
  const ix=[0,1].map(t=>Array.from({length:end.count},(_,n)=>n).find(n=>history(end,t,n,'Id')===i));
  assert(ix.every(n=>n!==undefined));assert.notEqual(history(end,0,ix[0],'Compatible'),history(end,1,ix[1],'Compatible'));
  assert.notEqual(history(end,0,ix[0],'Mark'),history(end,1,ix[1],'Mark'));
 }
 return {end,firstAge:f};
}
const moduleLines=[],moduleExpected=[];
for(let st=0;st<9;st++)for(let id=-1;id<=6;id++){const actual=Array.from({length:5},(_,i)=>e.desk_module(st,id,i));assert.deepEqual(actual,module(st,id));moduleLines.push('M '+st+' '+id);moduleExpected.push(actual.join(' '));}
const ages=[];for(let n=0;n<8;n++)ages.push(solve(n).end.age);const short=solve(0,1),late=solve(0,1,1250);assert(late.end.age>1200);
begin(0,1,1);let first=state();assert.equal(first.slot,0);assert.equal(choice(first),4);const omitted=one(0);assert.equal(omitted.missed,1);assert.equal(omitted.autoLoads,1);assert.equal(omitted.seals,3);assert.equal(omitted.integrity,3);assert.equal(omitted.wrong,0);assert.equal(omitted.accepted,0);assert.equal(page(omitted,0,0,'Kind'),2);assert.equal(page(omitted,0,0,'Id'),0);
begin(0,1,1);assert.deepEqual([state().moduleA,state().moduleB,state().op],[first.moduleA,first.moduleB,first.op]);
const wrongDown=one(8);assert.equal(wrongDown.wrong,1);assert.equal(wrongDown.integrity,2);assert.equal(wrongDown.seals,4);assert.equal(wrongDown.missed,0);assert.equal(page(wrongDown,0,0,'Kind'),4);assert.equal(page(wrongDown,0,0,'A'),0);assert.equal(page(wrongDown,0,0,'B'),0);
const wrongUp=one(4);assert.equal(wrongUp.wrong,2);assert.equal(wrongUp.integrity,1);assert.equal(page(wrongUp,0,1,'Kind'),3);assert(page(wrongUp,0,1,'A')>page(wrongUp,0,1,'B'));assert.equal(wrongUp.seals,4);
let loss=one(4);assert.equal(loss.phase,2);assert.equal(loss.reason,1);assert.equal(loss.wrong,3);assert.equal(loss.integrity,0);assert.equal(loss.missed,0);
begin(0,1,1);step(4,4);const initial=state();assert.equal(initial.mark,1);assert.equal(initial.markedSlot,0);assert.equal(initial.accepted,1);assert.equal(initial.loads,0);assert.equal(initial.pageCount,0);
step(8,8);step(4,4);assert.equal(state().accepted,1);assert.equal(state().duplicate,2);assert.equal(state().mark,1);assert.equal(state().seals,4);
const firstLoad=until(q=>q.loads===1);assert.equal(firstLoad.correct,1);assert.equal(firstLoad.seals,6);assert.equal(firstLoad.valid,1);assert.equal(firstLoad.state,1);
step(4,4);assert.equal(state().late,1);assert.equal(state().accepted,1);assert.equal(history(state(),0,0,'Mark'),1);
until(q=>q.state===0);assert.equal(state().slot,1);assert.equal(state().mark,0);assert.equal(state().accepted,1);assert.equal(history(state(),0,0,'Result'),1);
begin(0,1,1);step(4,4);for(let i=0;i<74;i++)step(4,0);assert.equal(state().accepted,1);assert.equal(state().loads,1);assert.equal(state().slot,1);assert.equal(state().mark,0);assert.equal(state().duplicate,0);
begin(0,1,1);step(32,32);assert.equal(state().preview,1);assert.equal(state().remaining,first.window-1);assert.equal(state().accepted,0);step(12,12);assert.equal(state().accepted,0);step(16,16);assert.equal(state().accepted,0);const previewLoad=until(q=>q.loads===1);assert.equal(previewLoad.autoLoads,1);assert.equal(previewLoad.preview,1);
begin(0,1,1);for(let i=0;i<3;i++)one(0);const filled=state();assert.equal(filled.pageCount,3);assert.equal(filled.missed,3);assert.equal(page(filled,0,2,'Id'),3);
const jam=one(8);assert.equal(jam.overflow,1);assert.equal(jam.wrong,1);assert.equal(jam.integrity,2);assert.equal(jam.pageCount,3);assert.equal(page(jam,0,2,'Id'),2);assert.equal(page(jam,0,2,'Kind'),4);assert.equal(jam.valid,1);assert.equal(jam.phase,2);
begin(0,1,1);const idle=until(q=>q.phase!==0);assert.equal(idle.phase,2);assert.equal(idle.reason,2);assert.equal(idle.integrity,3);assert.equal(idle.wrong,0);assert.equal(idle.accepted,0);assert.equal(idle.missed,4);assert.equal(idle.seals,0);assert.equal(idle.pageCount,3);assert.equal(idle.overflow,1);
begin(0,1,0);tray();while(!state().phase)step();assert.equal(state().reason,3);assert.equal(state().completed,1);
let seed=0x8c15b41d;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let n=0;n<100;n++){begin(n%8,n%4===0?1:0,n%3!==0?1:0);for(let i=0;i<320&&!state().phase;i++){const r=rng();step((r>>>12)&63,(r>>>24)&63);}}
const r=spawnSync(bin,{input:moduleLines.concat(lines).join('\n')+'\n',encoding:'utf8',maxBuffer:100*1024*1024});assert.equal(r.status,0,r.stderr);assert.deepEqual(r.stdout.trim().split('\n'),moduleExpected.concat(states));
console.log('PASS '+states.length+' native/WASM/independent FIFO frames x '+fields.length+' fields and '+moduleExpected.length+' immutable module descriptors; distinct actual omission/load vs wrong corrupt/jam/integrity, duplicate and late, goal-flip, finite report loss and actual output; all8 '+ages.join(',')+' short '+short.end.age+' late '+late.end.age+' first report '+short.firstAge+' score '+short.end.score);

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {AirTagReference,fields} from './fixtures/air-tag-reference.mjs';
import {inputFor,rival} from './fixtures/air-tag-driver.mjs';
const [bin,wasm]=process.argv.slice(2),e=(await WebAssembly.instantiate(readFileSync(wasm))).instance.exports;
assert.equal(e.tag_fields(),58);const ref=new AirTagReference(),lines=[],states=[];
const state=()=>Object.fromEntries(fields.map((k,i)=>[k,e.tag_get(i)]));
function compare(){const a=fields.map((_,i)=>e.tag_get(i));assert.deepEqual(a,ref.values());states.push(a.join(' '));}
function begin(stage,short=0,host=1){lines.push('B '+stage+' '+short+' '+host);e.tag_begin(stage,short,host);ref.begin(stage,short,host);compare();return state();}
function step(held=0,edge=0){
 const before=state();lines.push('T '+held+' '+edge);e.tag_tick(held,edge);ref.tick(held,edge);compare();const s=state();
 assert.equal(s.marks,+!!s.r0Collected + +!!s.r1Collected);
 assert.equal(s.tags,s.r0Tags+s.r1Tags);assert.equal(s.tags,s.releases);assert.equal(s.revives,s.r0Revived+s.r1Revived);
 assert.equal(s.contacts,s.tags+s.misses);assert.equal(s.misses,s.lowHits+s.equalHits);assert.equal(s.flaps,s.maxWind-s.wind);assert.equal(s.attempts,s.maxAttempts-s.misses);
 if(s.tags>before.tags){assert(s.lastGap>=6&&s.lastGap<=26&&s.lastDx<=20&&s.lastDy<=26);assert(s.marks===before.marks||s.marks===before.marks+1);}
 if(s.misses>before.misses){assert(s.lastGap<6&&s.lastDx<=20&&s.lastDy<=26);assert.equal(s.tags,before.tags);}
 for(let i=0;i<2;i++)if(rival(s,i,'Collected')>rival(before,i,'Collected')){
  assert.equal(rival(before,i,'State'),2);assert(s.py<=16&&Math.abs(s.px-rival(s,i,'X'))<=20);assert.equal(rival(s,i,'State'),3);
 }
 if(s.revives>before.revives){assert.equal(s.marks,before.marks);assert([0,1].some(i=>rival(before,i,'State')===2&&rival(s,i,'State')===0&&rival(before,i,'Life')===1));}
 return s;
}
function until(pred,mask=0,limit=1200){for(let i=0;i<limit;i++){const s=state();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));step(mask,0);}throw Error('No state');}
function play(pred,limit=800){let lastA=false;for(let i=0;i<limit;i++){const s=state();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));const a=inputFor(s,lastA);step(a,a&16);lastA=!!(a&16);}throw Error('No route');}
function solve(stage,short=0,late=0){
 begin(stage,short,1);if(late){for(let i=0;i<late;i++)step(32);assert.equal(state().ready,40);assert.equal(state().tags,0);assert.equal(state().marks,0);}
 const tag=play(s=>s.tags===1);assert.equal(tag.marks,0);assert.equal(tag.phase,0);assert.equal(tag.r0State,1);assert(tag.r0Y>0&&tag.r0Vy<0);
 const mark=play(s=>s.marks===1);assert.equal(mark.r0State,3);assert.equal(mark.phase,0);assert.equal(mark.markerBits,1);assert.equal(mark.r0Collected,1);
 const end=play(s=>s.phase!==0);assert.equal(end.phase,1);assert.equal(end.marks,2);assert.equal(end.tags,2);assert.equal(end.markerBits,3);assert.equal(end.settles,2);assert.equal(end.misses,0);assert(end.lastGap>=6&&end.r1Collected===1);
 return end;
}
const ages=[];for(let i=0;i<8;i++)ages.push(solve(i).age);const short=solve(0,1),late=solve(0,1,1250);assert(late.age>1200);
begin(0,1,1);const idle=until(s=>s.phase!==0);assert.equal(idle.phase,2);assert.equal(idle.reason,1);assert.equal(idle.attempts,0);assert(idle.lowHits>0&&idle.equalHits>0);assert.equal(idle.tags,0);assert.equal(idle.marks,0);
begin(0,1,1);until(s=>!s.ready);for(let i=0;i<7;i++)step(1);const equal=until(s=>s.misses>0);assert.equal(equal.lastGap,0);assert.equal(equal.lastDy,0);assert.equal(equal.equalHits,1);assert.equal(equal.tags,0);assert.equal(equal.marks,0);
begin(0,1,1);until(s=>!s.ready);step(16,16);for(let i=0;i<16;i++)step(16,0);assert.equal(state().flaps,1);assert.equal(state().wind,state().maxWind-1);assert.equal(state().tags,0);
begin(0,1,1);const t=play(s=>s.tags===1);assert.equal(t.marks,0);const falling=step(34);assert.equal(falling.r0State,1);assert(falling.r0Y<t.r0Y);assert.equal(falling.r0X,t.r0X+t.r0Vx);
const settled=until(s=>s.r0State===2,34);assert.equal(settled.r0Y,0);assert.equal(settled.r0Life,92);assert.equal(settled.marks,0);assert.equal(settled.phase,0);
const revived=until(s=>s.revives===1,34);assert.equal(revived.r0State,0);assert.equal(revived.r0Revived,1);assert.equal(revived.r0Collected,0);assert.equal(revived.marks,0);assert.equal(revived.tags,1);const rx=revived.r0X;step(0);assert.notEqual(state().r0X,rx,'actual returned rival resumes movement');
const recovered=play(s=>s.phase!==0);assert.equal(recovered.phase,1);assert.equal(recovered.marks,2);assert.equal(recovered.tags,3);assert.equal(recovered.revives,1);assert.equal(recovered.r0Collected,1);
begin(0,1,1);until(s=>!s.ready);for(let i=0;i<60;i++)step(2);assert.equal(state().px,472);assert.equal(state().tags,0);
for(let i=0;i<90&&!state().phase&&state().wind;i++)step(i%2?0:16,i%2?0:16);
const exhausted=until(s=>s.phase!==0,32);assert.equal(exhausted.reason,2);assert.equal(exhausted.wind,0);assert.equal(exhausted.attempts,3);assert.equal(exhausted.marks,0);assert.equal(exhausted.tags,0);assert(exhausted.peakY>100);
begin(0,1,0);for(let i=0;i<1200;i++)step(32);assert.equal(state().reason,4);
begin(0,1,1);const a=state().age;step(0,64);assert.equal(state().age,a);
let rand=0x953e44f1;const rng=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand;};
for(let n=0;n<180;n++){begin(n%8,n%4===0?1:0,n%5!==0?1:0);for(let i=0;i<185&&!state().phase;i++){const p=rng();step((p>>>16)&63,(p>>>24)&63);}}
const r=spawnSync(bin,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(r.status,0,r.stderr);assert.deepEqual(r.stdout.trim().split('\n'),states);
console.log('PASS '+states.length+' native/WASM/independent oracle frames x '+fields.length+' fields, true high contact and separate settled pickup; exact equal/lower fail; idle/finite wind loss, hold A exactly once, visible drop/expiry/revival and real movement; 8 full '+ages.join(',')+'; short '+short.age+' / late Jikkuri '+late.age+'; score '+short.score);

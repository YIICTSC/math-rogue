import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Reference,fields} from './fixtures/stack-leap-reference.mjs';
import {recommended} from './fixtures/stack-leap-driver.mjs';
const [bin,wasm,disabled]=process.argv.slice(2),e=(await WebAssembly.instantiate(readFileSync(wasm))).instance.exports;
assert.equal(e.stack_fields(),59);const ref=new Reference(),lines=[],states=[];
let state=()=>Object.fromEntries(fields.map((k,i)=>[k,e.stack_get(i)]));
function compare(){const actual=fields.map((_,i)=>e.stack_get(i));assert.deepEqual(actual,ref.values());states.push(actual.join(' '));}
function begin(stage,short=0,host=1){lines.push('B '+stage+' '+short+' '+host);e.stack_begin(stage,short,host);ref.begin(stage,short,host);compare();return state();}
function step(held=0,edge=0){lines.push('T '+held+' '+edge);e.stack_tick(held,edge);ref.tick(held,edge);compare();const s=state();
 for(let i=0;i<4;i++){const k=s['r'+i+'Support'];if(s['r'+i+'Alive']&&k>=0){assert.ok(s['r'+k+'Alive']);assert.equal(s['r'+i+'Feet'],s['r'+k+'Feet']+40);assert.ok(Math.abs(s['r'+i+'X']-s['r'+k+'X'])<=18);}}
 return s;}
function until(pred,limit=400){let s=state();for(let t=0;t<limit;t++){if(pred(s))return s;if(s.phase)throw Error('unexpected terminal '+JSON.stringify(s));s=step();}throw Error('unreachable');}
function solve(stage,short=0,late=0){
 begin(stage,short,1);
 if(late){for(let t=0;t<late;t++)step(32,t===0?32:0);assert.equal(state().ready,44);assert.equal(state().passed,0);assert.equal(state().launches,0);}
 until(s=>s.gate===0&&recommended(s));const pre=state();step(16,16);assert.equal(state().launches,4);assert.equal(state().supportedJumps,0);
 const stable=until(s=>s.passed===1&&s.supportCount===2);assert.equal(stable.alive,4);assert.equal(stable.r1Support,0);assert.equal(stable.r3Support,2);assert.equal(stable.r1Feet,40);
 until(s=>s.gate===1&&recommended(s));const second=step(16,16);assert.equal(second.supportedJumps,2);assert.equal(second.highestOrigin,40);assert.equal(second.launches,8);
 const end=until(s=>s.phase!==0);assert.equal(end.phase,1);assert.equal(end.alive,2);assert.equal(end.passed,2);assert.ok(end.maxAltitude>end.isolatedMax);assert.ok(end.age>pre.age+20);return end;
}
const results=[];for(let i=0;i<8;i++)results.push(solve(i).age);
for(let i=0;i<9;i++){
 begin(i,+(i===8),1);until(s=>s.hint===1);step(16,16);until(s=>s.gate===1&&s.hint===1);step(16,16);
 assert.equal(until(s=>s.phase!==0).phase,1,'calculated actual leap cue must work in every course');
}
const short=solve(0,1),late=solve(0,1,1250);assert.ok(late.age>1200);assert.equal(late.alive,2);
begin(0,1,0);for(let t=0;t<1200;t++)step(32,t===0?32:0);assert.equal(state().reason,3);
begin(0,1,1);const idle=until(s=>s.phase!==0);assert.equal(idle.reason,1);assert.equal(idle.alive,0);assert.equal(idle.supportedJumps,0);
begin(0,1,1);step(16,16);for(let i=0;i<40;i++)step(16,0);assert.equal(state().launches,4,'held A cannot repeatedly launch');
const before=state().age;step(0,64);assert.equal(state().age,before,'control clear does not tick');
begin(0,1,1);for(let i=0;i<20;i++)step(2,i===0?2:0);assert.equal(state().offset,24);for(let i=0;i<48;i++)step(1,i===0?1:0);assert.equal(state().offset,-24);
let insufficient=false;
for(let lateBy=-5;lateBy<=8;lateBy++){begin(0,1,1);until(s=>s.gate===0&&recommended(s));step(16,16);until(s=>s.gate===1&&!s.delay);let s=state(),threshold=108+lateBy*12;while(s.gateX>Math.max(s.r0X,s.r1X,s.r2X,s.r3X)+threshold&&!s.phase)s=step();if(!s.phase)step(16,16);while(!state().phase)step();s=state();if(s.phase===2&&s.reason===2&&s.alive===1)insufficient=true;}
assert.ok(insufficient,'bad high timing can leave one actual survivor, distinct from all lost');
const rng=(()=>{let a=0x7145abc2;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a;};})();
for(let n=0;n<160;n++){begin(n%8,n%5===0?1:0,n%3!==0?1:0);for(let i=0;i<175;i++){let p=rng(),held=(p>>>15)&63,edge=(p>>>22)&63;step(held,edge);if(state().phase)break;}}
const result=spawnSync(bin,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trim().split('\n'),states);
assert.ok(disabled,'Require an independently compiled support-disabled negative');
const disabledWasm=new Reference(true),commands=[],expected=[];
function db(lev,short,host){commands.push('B '+lev+' '+short+' '+host);disabledWasm.begin(lev,short,host);expected.push(disabledWasm.values().join(' '));}
function dt(held=0,edge=0){commands.push('T '+held+' '+edge);disabledWasm.tick(held,edge);expected.push(disabledWasm.values().join(' '));return disabledWasm.s;}
let highAttempts=0;
for(let stage=0;stage<9;stage++)for(let threshold=16;threshold<=172;threshold+=4){
 db(stage,+(stage===8),1);let jumped=[false,false],s=disabledWasm.s;
 for(let i=0;i<450&&!s.phase;i++){
  const g=s.gate,dist=s.gateX-disabledWasm.rightmost(),a=!s.ready&&!s.delay&&!jumped[g]&&dist<=(g?threshold:48)?16:0;
  if(a)jumped[g]=true;s=dt(a,a);
 }
 assert.equal(s.phase,2,'isolated jumper must not clear high gate');assert.equal(s.supportedJumps,0);assert.ok(s.maxAltitude<=90);assert.equal(s.passed,1);highAttempts++;
}
const d=spawnSync(disabled,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(d.status,0,d.stderr);assert.deepEqual(d.stdout.trim().split('\n'),expected);
console.log('PASS '+states.length+' native/WASM/independent oracle traces x '+fields.length+' fields; '+highAttempts+' support-disabled high launches all failed; '+expected.length+' negative native/reference frames. All 8 full '+results.join(',')+'; short '+short.age+' / late Jikkuri '+late.age+'; true all lost and insufficient; A edge, drift, physical support IDs; peak '+short.maxAltitude+' > solo '+short.isolatedMax+'.');

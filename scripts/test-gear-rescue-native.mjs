import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {decideGear,snapshot,L,R,A,B} from './fixtures/gear-rescue-driver.mjs';
const [exe,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=(await WebAssembly.instantiate(mod)).exports;
function replay(stage,trial,host,solver,limit=3000){
 e.gear_begin(stage,trial,host);
 let previous=0;const input=[],frames=[];
 for(let i=0;i<limit;i++){
  const s=snapshot(e);
  if(i&&s.outcome)break;
  const mask=solver(s,previous,i);previous=mask;
  input.push(mask);e.gear_tick(mask);
  frames.push(Array.from({length:101},(_,j)=>e.gear_get(j)).join(' '));
 }
 const cmd=input.map(n=>n+' 1').join('\n')+'\n';
 const actual=spawnSync(exe,[stage,trial,host].map(String),{input:cmd,encoding:'utf8',maxBuffer:24*1024*1024});
 assert.equal(actual.status,0,actual.stderr);
 assert.equal(actual.stdout.trim(),frames.join('\n'),'native/WASM trace mismatch');
 return {final:snapshot(e),states:frames.map(line=>line.split(' ').map(Number)),input};
}
const opens=[], patterns=[];
for(let s=0;s<6;s++){
 const test=replay(s,0,1,decideGear,5000);
 assert.equal(test.final.outcome,1,'six-course completion '+s+' '+JSON.stringify(test.final));
 assert.equal(test.final.fixed,[3,3,3,4,4,5][s]);
 assert(test.states.some(f=>f[3]<53),'jump included');
 assert(test.states.some(f=>f[7]===1),'real attack');
 assert(test.states.some(f=>f[14]===8),'attack signal');
 assert.equal(test.final.event,6);
 assert(test.final.score>=300);
 const types=new Set();const firstBySlot=new Set();
 for(const frame of test.states)for(let i=32;i<92;i+=6)if(frame[i]>0){
  types.add(frame[i+5]);
  if(!firstBySlot.has(i)){firstBySlot.add(i);opens.push([s,frame[8],frame[i+2],frame[i+5]]);}
 }
 patterns.push([s,Array.from(types),test.final.cycle,test.final.damage]);
 if(s===3||s===5)assert.deepEqual([...new Set(test.states.filter(f=>f[7]===2).map(f=>f[5]))].sort(),[102,26].sort(),'opposite repair approaches');
 if(s===1||s===4||s===5)assert(test.states.some(f=>f[7]===2&&f[6]<40),'different receiver height');
 console.log('PASS station',s+1,'moves/repair/points',test.final.ticks,test.final.fixed,test.final.score,'damage',test.final.damage);
}
assert(patterns.some(p=>p[1].includes(1)&&p[1].includes(0)));
assert.equal(opens.filter(x=>x[0]===0&&x[2]>=49).length,1,'first robot has one low lane');
const win=replay(0,1,0,decideGear,960);
assert.equal(win.final.outcome,1);assert.equal(win.final.fixed,2);
const fail=replay(0,1,1,()=>0,1000);
assert.equal(fail.final.outcome,2);assert.equal(fail.final.damage,3);
const nofire=(s,p)=>decideGear(s,p,false)&~A;
const time=replay(0,1,0,nofire,980);
assert.equal(time.final.outcome,3);assert.equal(time.final.ticks,960);
const untimed=replay(0,1,1,nofire,1050);
assert.equal(untimed.final.outcome,0);assert.equal(untimed.final.left,-1);assert.equal(untimed.final.fixed,0);
const aim=replay(0,1,1,(s,p,i)=>i===0?L:i===8?A:0,120);
assert.equal(aim.final.fixed,0);
assert(aim.states.some(f=>f[14]===2),'repair pulses exist even when not aligned');
assert(aim.states.some(f=>f[4]===-1),'face follows horizontal input');
const frozen=win.final;e.gear_begin(0,1,1);
let p=0;for(let i=0;i<1000&&!e.gear_get(0);i++){p=decideGear(snapshot(e),p);e.gear_tick(p);}
assert.equal(e.gear_get(0),1);
const tick=e.gear_get(18),pt=e.gear_get(12);for(let i=0;i<90;i++)e.gear_tick(R|A|B);
assert.deepEqual([e.gear_get(18),e.gear_get(12),e.gear_get(0)],[tick,pt,frozen.outcome]);
console.log('PASS true full wins, short win, three collision loss, finite 960f, host untimed >960f, wrong facing, no mutation after results; native/WASM frame equality');

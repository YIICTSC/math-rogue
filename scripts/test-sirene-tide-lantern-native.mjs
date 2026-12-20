import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

const [native,wasm,pinned]=process.argv.slice(2);
const kernel=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(kernel),[]);
const q=(await WebAssembly.instantiate(kernel)).exports;
const tape=[],states=[];
function push(c,a=0,b=0){
 if(c==='B')q.si_begin(a,b);
 else if(c==='T')for(let i=0;i<b;i++)q.si_tick(a);
 else if(c==='C')q.si_cancel();
 tape.push([c,a,b].join(' '));
 const snap=[...Array.from({length:28},(_,i)=>q.si_get(i)),
  ...Array.from({length:4},(_,i)=>Array.from({length:3},(_,k)=>q.si_gate(i,k))).flat(),
  ...Array.from({length:3},(_,i)=>Array.from({length:3},(_,k)=>q.si_hazard(i,k))).flat()];
 states.push(snap.join(' '));
}
for(const file of ['vendor/team-arg-sirene/LICENSE','public/arcade/sirene-tide-lantern/COPYING.txt'])
 assert.deepEqual(await readFile(file),await readFile(pinned+'/LICENSE'));
assert.match(await readFile(pinned+'/SRN_AB.ino','utf8'),/arduboy\.setFrameRate\(60\)/);
const rules=(await readFile(pinned+'/inputs.h','utf8')).split(/\r?\n/).slice(54,74).join('\n');
assert(rules.includes('arduboy.everyXFrames(30)')&&rules.includes('mermaid.chargeBarFrame < 4'));
assert(rules.indexOf('shootWeapon();')<rules.indexOf('mermaid.chargeBarFrame = 0;'));
const get=q.si_get,tick=(keys,n=1)=>push('T',keys,n);
for(let offset=0;offset<30;offset++)for(const time of [1,4,29,30,31,89,119,121,140]){
 push('B',0,1);tick(16,offset);
 const expected=Math.min(4,Math.floor((offset+time)*2/30)-Math.floor(offset*2/30));
 tick(48,time);
 assert.equal(get(6),expected);assert.equal(get(7),1);assert.equal(get(8),0);
 tick(16,1);
 assert.equal(get(9),expected);assert.equal(get(6),0);assert.equal(get(7),0);assert.equal(get(8),1);
 tick(16);assert.equal(get(8),1);
}
push('B',0,1);tick(48,66);push('C');tick(16,9);assert.equal(get(8),0);assert.equal(get(23),1);assert.equal(get(20),0);
const swim=(key,amount)=>tick(16|key,amount);
function shift(pos,keyA,keyB,target){
 for(let i=0;i<150&&get(0)===0;i++){
  const d=target-get(pos);if(Math.abs(d)<=1)return;
  swim(d>0?keyB:keyA,1);
 }
 if(get(0)===0)throw Error('Blocked route to '+target+' at '+get(pos)+' level '+get(25));
}
const rounds=[];
for(let trial=-1;trial<9;trial++){
 push('B',Math.max(0,trial),+(trial===-1));
 for(let i=0;i<4;i++){
  const x=q.si_gate(i,0),y=q.si_gate(i,1),need=q.si_gate(i,2);if(!need)continue;
  shift(3,4,8,y);shift(2,1,2,x-11);
  assert.equal(get(20),i!==0?1:0);
  // Use two tangible failures in the tutorial: weak and misaligned.
  if(trial===-1&&i===0){
   if((get(1)+1)%15===0)tick(16);
   tick(48);tick(16,24);
   assert.equal(get(5),0);assert.equal(get(8),1);assert(get(11)>0);assert.equal(get(20),0);
  }
  for(let n=0;n<124&&get(6)<need;n++)tick(48);
  assert.equal(get(7),1);assert.equal(get(6),need);assert.equal(get(5)&(1<<i),0);
  tick(16,14);
  assert.equal(get(5)&(1<<i),1<<i,'aligned release lights its gate');
  assert.equal(get(9),need);assert.equal(get(20),1);
 }
 shift(3,4,8,get(26));shift(2,1,2,115);
 assert.equal(get(0),1,'clear level '+trial+' — pos '+get(2)+','+get(3)+' hp '+get(4));
 rounds.push({trial,elapsed:get(1),score:get(12),hp:get(4),gates:get(10)});
}
assert.equal(new Set(rounds.slice(1).map(r=>r.elapsed)).size,9);
push('B',0,1);shift(3,4,8,55);shift(2,1,2,26);tick(16,127);
assert.equal(get(0),2);assert.equal(get(4),0);assert.equal(get(20),0,'hazard defeat does not qualify');
push('B',0,1);tick(0,540);assert.equal(get(0),2);assert.equal(get(1),540);assert.equal(get(20),0,'idle loss does not qualify');

let seed=0x5f33c2ab;
for(let board=0;board<9;board++){
 push('B',board,0);
 for(let step=0;step<480;step++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  if(step%33===0)push('C');else tick(seed>>>26,1+seed%4);
  if(get(0)!==0)push('B',board,0);
 }
}
const out=spawnSync(native,{input:tape.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(out.status,0,out.stderr);
assert.equal(out.stdout.trim(),states.join('\n'),'exact native/WASM state after every command');
console.log(JSON.stringify(rounds));
console.log('Sirène: '+states.length+' exact native/WASM mirrors; 270 independent global-tick/cap cases; 9 original dives and trial, coast/brace, charged hit, release/cancel, actual hazard loss and true idle time-out.');

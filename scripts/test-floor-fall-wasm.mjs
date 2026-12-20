import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const bytes=await readFile(process.argv[2]??'public/arcade/floor-fall-pilot/core.wasm');
const module=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const w=(await WebAssembly.instantiate(module)).exports;
const q=(n)=>w.floor_read(n);
const tap=(n)=>{w.floor_tick(n);w.floor_tick(0);};
const key={L:1,R:2,U:4,D:8};
const path=(s)=>{for(const ch of s) tap(key[ch]);};
const reset=(unlocked=1, trial=1)=>w.floor_reset(unlocked,trial);
const at=(x,y)=>q(16+y*8+x);
const solutions=['RRRDL','LURULLL','ULLULDD','LRDRURLU','RRRDLLLDD','DRRRUULLLL','DDRRLUUURRD','LRUUUDLLULLD','RUUULDLDLLDUUUR','ULRRLDDLDRRURRLU','RDDDLRUDUULLDLLLU','LLLLRRRLRRRUULLULDL'];

reset();
assert.deepEqual([q(0),q(3),q(4),q(7),q(8),q(13),q(14)],[2,2,1,0,2,8,4]);
w.floor_tick(2);assert.equal(at(3,1),6);
for(let i=0;i<90;i++)w.floor_tick(2);
assert.deepEqual([q(3),q(5),q(7)],[3,1,1],'direction uses press edge, not a held repeat');
w.floor_tick(0);tap(1);assert.equal(at(3,1),6,'leaving switch does not toggle it');
tap(2);assert.equal(at(3,1),5,'landing again turns a switch off');
tap(2);assert.equal(at(4,1),1,'landing on fragile floor does not wear it');
tap(1);assert.equal(at(4,1),0,'departure consumes the last use');
tap(2);assert.equal(q(0),4,'landing on a spent tile falls');
assert.equal(q(7),1);assert.equal(q(2),1,'trial never raises full unlock count');
reset();path('RRR');
assert.deepEqual([q(0),q(5),q(7),q(8),at(4,1),q(2)],[3,3,2,2,0,1]);
reset();tap(1|8);assert.deepEqual([q(0),q(3),q(4)],[4,1,2],'simultaneous directions land without an intermediate on/off');
reset(1,0);tap(16);tap(16);
assert.equal(at(3,1),2);path('RRR');assert.equal(at(3,1),1,'a reinforced floor wears one use per departure');
tap(1);assert.equal(at(3,1),1,'landing leaves the remaining use intact');
tap(2);assert.equal(at(3,1),0);
tap(16);assert.equal(at(3,1),2,'A restores all tile values on retry');
for(let i=0;i<solutions.length;i++){
 reset(1,0);tap(16);
 tap(2);assert.equal(q(1),0,'locked stages cannot be selected');
 reset(i+1,0);tap(16);
 for(let j=0;j<i;j++)tap(2);
 tap(16);
 assert.equal(q(1),i);
 path(solutions[i]);
 assert.equal(q(0),3,'entire floor '+(i+1)+' must be winnable');
 assert.equal(q(7),q(8));
 assert.equal(q(2),Math.min(i+2,12));
 tap(16);
 assert.equal(q(0),i<11?2:5,'advance or show ending');
 if(i<11)assert.equal(q(1),i+1);
 else{tap(16);assert.equal(q(0),1);}
}

const native=process.argv[3];
if(native){
 let state=0x384ced01, frames=0;
 const random=()=>state=(Math.imul(state,1664525)+1013904223)>>>0;
 const vector=[], expected=[];
 for(let scenario=0;scenario<48;scenario++){
  const unlocked=scenario%13,trial=scenario%3===0?1:0;
  const inputs=[16,0,...Array(150).fill(0).map((_,i)=>i%2?0:(random()>>>16)&63)];
  reset(unlocked,trial);vector.push(unlocked+' '+trial+' '+inputs.length+' '+inputs.join(' '));
  for(const mask of inputs){w.floor_tick(mask);expected.push(Array.from({length:48},(_,i)=>q(i)).join(' '));++frames;}
 }
 const r=spawnSync(native,[],{input:vector.join('\n'),encoding:'utf8',maxBuffer:3_000_000});
 assert.equal(r.status,0,r.stderr);assert.deepEqual(r.stdout.trimEnd().split('\n'),expected);
 console.log('PASS native C++ and WASM '+frames+' identical frames, 48 fields each.');
}
console.log('PASS Apache FloorFall rules: edge input, toggles, durability, holes, restart, isolated trial and all 12 full boards.');

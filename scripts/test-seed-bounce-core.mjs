import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {reference,nextTarget,L,R,A,B} from './fixtures/seed-bounce-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm),{});
let m,s,commands=[],expected=[];
function record(line){commands.push(line);const a=m.snapshot();expected.push(a.join(','));assert.deepEqual(Array.from({length:52},(_,i)=>e.seed_get(i)),a,'WASM state '+commands.length);}
function begin(i,trial,untimed){m=reference(i,trial,untimed);s=m.s;e.seed_begin(i,trial,untimed);record('0 '+[i,trial,untimed].join(' '));}
function tick(h=0,edge=0){assert.equal(e.seed_tick(h,edge),m.tick(h,edge));record('1 '+h+' '+edge);}
function until(test,action,max=2400){for(let i=0;i<max&&!test();i++)action();assert.ok(test(),'genuine endpoint');}
function relay(){until(()=>s.phase!==0||s.mode===1,()=>{const target=nextTarget(s.seeds);tick(s.net<target?R:s.net>target?L:0)});}
let totalHits=0;
for(let i=0;i<9;i++){
 begin(i,+(i===8),1);relay();assert.equal(s.delivered,s.quota);assert.equal(s.deliveredHits,s.quota*3);assert.equal(s.hits,s.quota*3);assert.equal(s.misses,0);assert.ok(s.peak>=2);
 totalHits+=s.hits;
 if(i!==8){assert.equal(s.phase,0);assert.equal(s.mode,1);assert.equal(s.basket,s.quota);const x=s.cartX;for(let j=0;j<1400;j++)tick();assert.equal(s.phase,0);assert.equal(s.cartX,x);
  tick(0,A);assert.equal(s.loaded,1);assert.equal(s.cargo,s.quota);assert.equal(s.basket,0);
  until(()=>s.cartX===12,()=>tick(L|B));assert.equal(s.misses,0);assert.equal(s.passed,i>=4?7:3);assert.equal(s.phase,0);
  tick(0,A);assert.equal(s.cartDelivered,s.quota);assert.equal(s.cargo,0);
 }
 assert.equal(s.phase,1);assert.ok(s.score>=250);const frozen=m.snapshot();tick(R|A,A);assert.deepEqual(m.snapshot(),frozen);
 begin(i,+(i===8),0);
 // Natural misses, no terminal manufactured by a clock.
 until(()=>s.phase!==0,()=>tick(L));assert.equal(s.phase,2);assert.equal(s.misses,3);assert.equal(s.reason,1);
}
begin(0,0,1);until(()=>s.misses>=2,()=>tick(L));assert.equal(s.phase,0);relay();assert.equal(s.mode,1);assert.equal(s.misses,2);
 tick(0,A);const cargo=s.cargo;until(()=>s.phase===2,()=>tick(L));assert.equal(s.misses,3);assert.equal(s.cargo,cargo-1);assert.ok(s.roughMask>0);assert.equal(s.score,0);
let seed=0x169;function rng(n){seed=(Math.imul(seed,1103515245)+12345)>>>0;return (seed>>>9)%n;}
for(let k=0;k<240;k++){begin(rng(8),+(k%13===0),k%2);for(let i=0;i<75;i++)tick([0,L,R,A,B,L|B,R|B,L|R][rng(8)],[0,0,A,B][rng(4)]);}
const run=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(run.status,0,run.stderr);const rows=run.stdout.trim().split('\n');assert.equal(rows.length,expected.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],'native state '+i);
console.log('Seed Bounce: '+rows.length+' exact native/WASM/independent 52-field states; '+totalHits+' actual bounces, eight complete carts, nine natural three-drop failures, shared relay/cart durability, no time-only failure.');

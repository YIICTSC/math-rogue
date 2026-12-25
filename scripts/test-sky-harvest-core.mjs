import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {reference,nextLeaf,planCapture,quotas,L,R,A,B} from './fixtures/sky-harvest-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm),{});
let m,s,commands=[],expected=[];
function record(line){commands.push(line);const a=m.snapshot();expected.push(a.join(','));assert.deepEqual(Array.from({length:48},(_,i)=>e.harvest_get(i)),a,'WASM state '+commands.length);}
function begin(i,trial,untimed){m=reference(i,trial,untimed);s=m.s;e.harvest_begin(i,trial,untimed);record('0 '+[i,trial,untimed].join(' '));}
function tick(h=0,edge=0){assert.equal(e.harvest_tick(h,edge),m.tick(h));record('1 '+h+' '+edge);}
function until(test,action,max=2400){for(let i=0;i<max&&!test();i++)action();assert.ok(test(),'genuine endpoint');}
let heights=[],caught=0,blocked=0;
function play(){
 for(let k=0;k<1000&&!s.phase;k++){
  const target=nextLeaf(s);
  if(!target){tick();continue;}
  const p=planCapture(s,target);
  if(!p){tick();continue;}
  for(const mask of p){
   const n=s.caught;tick(mask);
   if(s.caught>n){heights.push(s.lastHeight);assert.equal(s.lastScore,10+2*s.lastHeight);break;}
   if(s.phase)break;
  }
 }
 assert.ok(s.phase);
}
const scores=[286,402,432,468,538,544,668,654,246];
let reasons=new Set();
for(let i=0;i<=8;i++){
 begin(i,+(i===8),1);play();assert.equal(s.phase,1);assert.equal(s.caught,quotas[i]);assert.equal(s.score,scores[i]);assert.equal(s.left,-1);caught+=s.caught;
 const frozen=m.snapshot();tick(R|B,B);assert.deepEqual(m.snapshot(),frozen);
 begin(i,+(i===8),0);until(()=>s.phase!==0,()=>tick());assert.equal(s.phase,2);assert.ok(s.misses>=1);assert.ok(s.panelMask<32767);reasons.add(s.reason);
}
assert.deepEqual([...reasons].sort(),[1,2]);
function oneAt(delay){begin(0,1,1);while(s.age<delay)tick();const p=planCapture(s,nextLeaf(s));assert.ok(p);for(const mask of p)tick(mask);assert.equal(s.caught,1);assert.equal(s.lastCatch,1);return {score:s.lastScore,height:s.lastHeight};}
const early=oneAt(1),late=oneAt(33);assert.equal(early.score,82);assert.equal(late.score,28);assert.ok(early.height>late.height);
begin(0,0,1);until(()=>s.misses===1,()=>tick());assert.equal(s.age,46);assert.equal(s.lastDrop,9);assert.equal(s.panelMask,32255);assert.equal(s.hi,8);
for(let i=0;i<8;i++){tick(R);if(s.blocked===9)blocked++;}
assert.ok(blocked>0);assert.equal(s.col,8);assert.equal(s.phase,0);
const before=s.panelMask;play();assert.equal(s.phase,1);assert.ok(s.panelMask<=before);assert.equal(s.caught,4);
let seed=172;const rng=n=>(seed=(Math.imul(seed,1103515245)+12345)>>>0,(seed>>>9)%n);
for(let k=0;k<240;k++){begin(rng(8),+(k%13===0),k%2);for(let i=0;i<95;i++)tick([0,L,R,A,B,L|B,R|B,L|A,R|A,L|R][rng(10)],[0,0,A,B][rng(4)]);}
const run=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});assert.equal(run.status,0,run.stderr);
const rows=run.stdout.trim().split('\n');assert.equal(rows.length,expected.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],'native state '+i);
console.log('Sky Harvest: '+rows.length+' exact native/WASM/independent 48-field states; '+caught+' actual catches over nine cleared quotas; nine natural impact/isolation losses; panel removal + crossing blocked; high 82 vs low 28 points; no timer-only failure.');

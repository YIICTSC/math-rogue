import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {layouts,moves} from './fixtures/prism-seal-bench-boards.mjs';
const binary=process.argv[2], file=process.argv[3];
const mod=await WebAssembly.compile(await readFile(file));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:c}=await WebAssembly.instantiate(mod);
const cmd=[],results=[],state=()=>Array.from({length:19},(_,i)=>c.prism_get(i));
const start=(s,t=0)=>{cmd.push('0 '+s+' '+t);c.prism_begin(s,t);results.push(state());};
const hit=n=>{cmd.push('1 '+n+' 0');c.prism_tick(n);const s=state();results.push(s);return s;};
const path=r=>{for(const ch of r)hit(moves[ch]);};
const expectedTrip=(arr,dir)=>{
 // Six named opposing faces, represented independently of the production game's three integers.
 const [u,n,e,d,s,w]=arr;
 return ({L:[e,n,d,w,s,u],R:[w,n,u,e,s,d],U:[s,u,e,n,d,w],D:[n,d,e,s,u,w]})[dir];
};
for(let i=0;i<layouts.length;i++){
 const l=layouts[i];start(i,i===8?1:0);assert.equal(state()[3],l.start);
 let at=l.start, trip=[...l.faces,...l.faces.map(n=>7-n)],stamps=0;
 for(const [j,segment] of l.route.entries()){
  for(const ch of segment){
   const step={L:-1,R:1,U:-6,D:6}[ch];at+=step;
   assert.equal(l.layout[at],'.');trip=expectedTrip(trip,ch);path(ch);
   assert.deepEqual(state().slice(3,7),[at,...trip.slice(0,3)]);
  }
  const [px,py,top,north]=l.pads[j];assert.deepEqual(state().slice(7,10),[px+6*py,top,north]);
  assert.equal(state()[10],stamps);assert.equal(hit(16)[10],++stamps);
 }
 assert.equal(state()[0],1, 'each independent authored board can be completed');
}
start(0,1);const before=state();hit(16);assert.equal(state()[10],0);assert.deepEqual(state().slice(3,7),before.slice(3,7));
// Reach the first pad by a different valid orientation, then demonstrate the wrong face is rejected.
path('URRD');assert.equal(state()[3],state()[7]);assert.notDeepEqual(state().slice(4,6),state().slice(8,10));hit(16);assert.equal(state()[10],0);
const old=state();hit(32);assert.notEqual(state()[3],old[3]);assert.equal(state()[12],old[12]); // the undo does not mint moves
start(0,1);path('RR');hit(16);assert.equal(state()[10],1);
for(let i=0;i<700;i++)hit(0);
assert.equal(state()[0],2);assert.equal(state()[2],0);assert.equal(state()[10],1); // earned then deadline
start(0,1);for(let i=0;i<670;i++)hit(0);assert.equal(state()[0],2);assert.equal(state()[10],0);
start(0);path('RL'.repeat(7));assert.equal(state()[0],3);
let seed=101;
for(let k=0;k<30;k++){start(k%8,k%2);for(let i=0;i<144;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;hit([0,0,1,2,4,8,16,32][seed>>>29]);}}
const native=spawnSync(binary,[],{input:cmd.join('\n')+'\n',encoding:'utf8',maxBuffer:1024*1024*8});
assert.equal(native.status,0,native.stderr);
const actual=native.stdout.trim().split('\n').map(l=>l.split(' ').map(Number));
assert.deepEqual(actual,results);
console.log('PASS',results.length,'native/WASM states, eight full tables and short, real wrong-shape stamp and undo, empty/qualified timeout and full move exhaustion');

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const binary=await readFile(process.argv[2]??'public/arcade/waterline-pilot/core.wasm');
const module=await WebAssembly.compile(binary);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:c}=await WebAssembly.instantiate(module);
const r=c.waternet_read,tap=k=>{c.waternet_tick(k);c.waternet_tick(0);};
const original=[[13,5,1,7,9,5,7,13,1,6,13,2,9,7,13,0,7,9,6,8,7,13,0,5,0,5,4,7,13,4,3,12,1,1,7,9,5,4,3,14,8,7,12,7,13,4,7,12,7],[11,9,3,9,3,11,11,8,6,10,10,12,2,10,14,11,8,0,3,14,10,11,8,6,10,14,9,2,8,2,11,10,9,2,14,14,10,8,0,2,8,3,13,6,14,14,14,14,14],[13,5,5,5,5,5,3,9,5,5,5,5,3,10,10,9,5,5,3,10,10,10,10,9,7,10,10,10,10,10,12,5,6,10,10,10,12,5,5,5,6,10,12,5,5,5,5,5,6]];
const play=(seed=31)=>{c.waternet_reset(seed);for(let i=0;i<4;i++)tap(16);assert.deepEqual([r(0),r(1),r(2),r(3),r(6)],[4,7,7,1,0]);assert(r(7)<49);};
const cells=()=>Array.from({length:49},(_,i)=>r(32+i));
function solve(n){
 const movesBefore=r(6);
 for(let i=0;i<49&&r(0)===4;i++){
  for(let step=0;r(4)!==i%7&&step<7;step++)tap(2);
  for(let step=0;r(5)!==Math.floor(i/7)&&step<7;step++)tap(8);
  for(let rot=0;rot<4&&r(0)===4&&(r(32+i)&15)!==original[n][i];rot++)tap(16);
 }
 assert.deepEqual([r(0),r(7),r(9)],[6,49,n+1]);assert(r(6)>movesBefore);
}
play();
c.waternet_tick(16);c.waternet_tick(16);assert.equal(r(6),0);
c.waternet_tick(0);assert.equal(r(6),1);
c.waternet_tick(16);c.waternet_cancel_input();c.waternet_tick(0);assert.equal(r(6),1);
for(let i=0;i<4;i++)tap(1);assert.equal(r(4),6);
const before=cells();tap(32);assert.equal(r(0),5);tap(16);assert.equal(r(0),4);assert.deepEqual(cells(),before);
tap(32);tap(32);assert.equal(r(0),3);tap(16);assert.equal(r(6),0);
let variations=new Set();
for(let seed=0;seed<128;seed++){
 play(seed);
 variations.add(cells().join());
 for(let n=0;n<3;n++){solve(n);assert.equal(r(8),Math.min(3,n+2));tap(16);assert.equal(r(0),n<2?4:7);}
}
assert(variations.size>110,'independent original scramble varies across seeds');
c.waternet_reset(31);c.waternet_restore(2);for(let i=0;i<3;i++)tap(16);tap(2);tap(2);assert.equal(r(3),2);
tap(16);assert.deepEqual([r(0),r(3),r(6)],[4,2,0]);
console.log('PASS Waterline 384 real WASM solutions via original controls, cancel/quit/wrap, next-stage progress, scramble variation',binary.length);

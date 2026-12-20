import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {archiveRoute} from './fixtures/escaper-droid-archive-route.mjs';
const m=await WebAssembly.compile(await readFile(process.argv[2]??'public/arcade/escaper-droid-mirror-archive/core.wasm'));
assert.deepEqual(WebAssembly.Module.imports(m),[]);
const {ed_reset:reset,ed_tick:step,ed_read:r}=new WebAssembly.Instance(m).exports;
const rows=()=>Array.from({length:r(19)},(_,y)=>Array.from({length:r(18)},(_,x)=>String.fromCharCode(r(40+x+y*13))).join(''));
const seed=()=>({x:r(4),y:r(5),ordinary:r(6),exitKey:r(7),ordinaryOpened:r(8),exitOpened:r(9)});
const tap=mask=>{step(mask);step(0);};
function solve(which='exit'){const path=archiveRoute(rows(),seed(),which);for(const v of path)tap(v);return path;}
function openRoom(i){reset(8,0,0);tap(16);for(let s=0;s<i;s++)tap(2);assert.equal(r(2),i);tap(16);}
const distinct=new Set();
for(let i=0;i<9;i++){
 if(i===8)reset(1,1,1);else openRoom(i);
 assert.equal(r(0),2);distinct.add(rows().join('/'));assert.equal(r(11),0);
 const route=solve();assert(route.length>=10);assert.equal(r(0),4);
 assert.equal(r(8),1);assert.equal(r(9),1);assert.equal(r(6),0);assert.equal(r(7),0);assert.equal(r(11),1);
}
assert.equal(distinct.size,9);
reset(1,1,1);for(const v of [2,2,8,8,2])tap(v);
assert.equal(r(14),1);assert.equal(r(17),-1);assert.equal(r(8),0);assert.equal(r(11),0);
solve('diamond');assert.equal(r(6),0);assert.equal(r(7),1);
if(r(4)===6)tap(1);tap(1);
assert.equal(r(17),-1);assert.equal(r(7),1,'wrong key never gets consumed');assert.equal(r(11),0);
const frame0=r(12);tap(16);tap(32);assert(r(12)>frame0);assert.equal(r(16),1);assert.equal(r(11),0);
solve('round');assert.equal(r(6),1);assert.equal(r(11),0,'collection alone does not discover an encounter');
solve('door');assert.equal(r(6),0);assert.equal(r(8),1);assert.equal(r(11),1,'matched door is actionable');
const frame1=r(12);tap(32);assert(r(12)>frame1);assert.equal(r(11),1,'resetting after a real discovery does not erase it');
assert.equal(r(8),0);assert.equal(r(9),0);
reset(1,1,0);for(let i=0;i<1321;i++)step(0);assert.equal(r(0),5);assert.equal(r(11),0);
reset(1,1,1);for(let i=0;i<1400;i++)step(0);assert.equal(r(0),2);assert.equal(r(12),1400);
reset(1,0,0);tap(16);tap(16);solve();assert.equal(r(3),2);tap(16);assert.equal(r(0),2);assert.equal(r(1),1);
console.log('PASS Escaper Droid 9 unique rooms, matched stock consumption/wrong key rejection, genuine encounter only, clock/reset, next-room unlock');

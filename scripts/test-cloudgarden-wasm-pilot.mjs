import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const file=process.argv[2]??'public/arcade/cloudgarden-pilot/core.wasm';
const bytes=await readFile(file);
const mod=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:c}=await WebAssembly.instantiate(mod);
const r=c.toyokumono_read,tick=(k=0)=>c.toyokumono_tick(k);
const many=(n,k=0)=>{for(let i=0;i<n;i++)tick(k)};
const start=()=>{c.toyokumono_reset(31);tick(16);many(3,1);many(117);assert.deepEqual([r(0),r(3),r(4),r(2)],[2,3782,768,100]);};
const route=frame=>([1,3,5,875,1325,1760,2140,2585,3005].includes(frame)?32:0)|
 ([90,335,885,1335,1770,2150,2595,3015].some(t=>frame>=t&&frame<t+(t===90?2:20))?2:0)|
 ([820,1270,1705,2085,2530,2950].some(t=>frame>=t&&frame<t+20)?1:0);
start();many(100,32);assert.equal(r(2),99);many(81,32);assert.equal(r(2),98);
tick(16);const froze=[r(7),r(2),r(3),r(60)];many(70);assert.deepEqual([r(7),r(2),r(3),r(60)],froze);
tick(32);assert.equal(r(0),2);
start();const trace=[];
for(let i=1;i<=3410;i++){
 const reserve=r(2);tick(route(i));
 if(i===120)assert.deepEqual([r(60),r(2)],[1079,97]);
 if(r(12)&4)trace.push(['germinate',i,r(10)]);
 if(r(12)&32){
   trace.push(['bloom',i,r(1),r(2)-reserve]);
   assert(Array.from({length:32},(_,i)=>r(145+i*2)).filter(n=>n>0).length>=3);
 }
}
assert(trace.some(x=>x.join()==='germinate,324,1'),trace);
assert(trace.some(x=>x.join()==='bloom,3409,3,6'),trace);
start();many(640,2);assert(r(3)>=0&&r(3)<8192);many(150,4);assert.equal(r(4),0);many(160,8);assert.equal(r(4),1599);
for(let j=0;j<18000&&r(0)===2;j++)tick(j%2?0:32);
assert.deepEqual([r(0),r(2)],[3,0]);many(60);tick(32);assert.deepEqual([r(0),r(2)],[1,100]);
c.toyokumono_reset(8);c.toyokumono_restore_best(92);assert.equal(r(11),92);
console.log('PASS exact source WASM, cloud edge/auto, wet limits, pause, sprout → real bloom score, resource regain, loss and retry',bytes.length,JSON.stringify(trace));

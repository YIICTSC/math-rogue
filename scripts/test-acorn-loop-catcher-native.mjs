import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {acornRoutes as routes} from './fixtures/acorn-loop-routes.mjs';
const [wasm,oracle]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:e}=await WebAssembly.instantiate(mod),commands=[],frames=[],v=k=>e.acorn_get(k);
function go(c,a=0,b=0){
 commands.push([c,a,b].join(' '));if(c==='B')e.acorn_begin(a,b);else e.acorn_tick(a,b);
 frames.push(Array.from({length:23},(_,k)=>v(k)).join(' '));
}
const pass=n=>{for(let i=0;i<n;i++)go('T');};
function align(){
 const desired=v(18);let count=0;
 while(v(3)!==desired){
  const distance=(desired-v(3)+8)%8,bit=distance>4?1:2;
  const prev=v(3);go('T',bit,bit);assert.equal(v(3),(prev+(bit===1?7:1))%8);++count;pass(1);
 }
 assert(count<=4);
}
function doCatch(){
 align();if(v(4)!==v(19)){go('T',32,32);pass(1);}
 if(v(7)>9)pass(v(7)-9);
 const power=v(5),old=v(9),target=v(3);assert(power>0&&v(3)===v(18));
 for(let i=0;i<8;i++)go('T',16,i?0:16);
 assert.equal(v(9),old,'standing aligned with open basket before landing does not count');
 assert.equal(v(12),1);assert.equal(v(3),target);go('T',16,0);
 assert.equal(v(9),old+1);assert.equal(v(5),Math.min(14,power-1+6));pass(1);
}
for(const [i,a] of routes.entries()){
 const short=i===8;go('B',short?0:i,+short);
 const goal=v(20),count=v(21);assert.equal(count,a.length);
 if(short)assert.equal(a.reduce((s,r)=>s+r[2],0),660,'the complete short carousel has 22 seconds of native opportunities');
 for(let n=0;n<goal;n++){
  assert.deepEqual([v(18),v(19),v(8)],a[n]);doCatch();
 }
 assert.equal(v(0),1);assert.equal(v(9),goal);assert(v(17)>110*goal);assert.equal(v(11),0);
}
assert.equal(new Set(routes.map(r=>JSON.stringify(r))).size,9);
// Both edges are adjacent, not an out-of-bounds teleport; pressing A anchors on the edge.
go('B',0,1);go('T',1,1);assert.equal(v(3),7);assert.equal(v(22),1);pass(2);
go('T',16|2,16|2);assert.equal(v(3),7);assert.equal(v(12),1);pass(2);
go('T',2,2);assert.equal(v(3),0);assert.equal(v(22),2);
// Correct location/shape with basket closed, or open at the wrong location, cannot discover.
go('B',0,1);align();go('T',32,32);assert.equal(v(4),v(19));
pass(v(7));assert.equal(v(9),0);assert.equal(v(10),1);assert.equal(v(11),0);
if(v(7)>8)pass(v(7)-8);for(let i=0;i<8;i++)go('T',16,i?0:16);
assert.equal(v(9),0);assert.equal(v(10),2);
// Two actual mismatched shapes while open and aligned use the independent damage result.
go('B',0,1);
for(let j=0;j<2;j++){
 align();if(v(4)===v(19)){go('T',32,32);pass(1);}
 pass(v(7)-8);for(let i=0;i<8;i++)go('T',16,i?0:16);pass(1);assert.equal(v(11),j+1);
}
assert.equal(v(9),0);assert.equal(v(0),2);
// Resting until the clock ends is not a catch; sustained early hold exhausts the limited energy and still misses.
go('B',0,1);pass(660);assert.equal(v(0),3);assert.equal(v(9),0);assert.equal(v(10),5);
go('B',0,1);for(let i=0;i<660;i++)go('T',16,i?0:16);assert.equal(v(0),3);assert.equal(v(9),0);assert.equal(v(5),0);
// First real catch and no others: timeout does not revoke discovery.
go('B',0,1);doCatch();pass(660);assert.equal(v(0),3);assert.equal(v(9),1);
let pr=67821;const bits=[0,0,0,1,2,16,32,16,17,18,48];
for(let j=0;j<14;j++){go('B',j%8,j%3===0?1:0);let prev=0;
 for(let i=0;i<780;i++){
  pr=(Math.imul(pr,1664525)+1013904223)>>>0;const h=bits[(pr>>>10)%bits.length];
  go('T',h,h&~prev);prev=h;assert(v(5)>=0&&v(5)<=14&&v(3)>=0&&v(3)<=7);
 }}
const p=spawnSync(oracle,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:17e6});
assert.equal(p.status,0,p.stderr);assert.deepEqual(p.stdout.trim().split('\n'),frames);
console.log('PASS',frames.length,'identical native/WASM frames: eight distinct garden schedules, both wraps, anchor, genuine kind-and-slot catches, bounded power, wrong shape, closed/idle/exhausted remain locked');

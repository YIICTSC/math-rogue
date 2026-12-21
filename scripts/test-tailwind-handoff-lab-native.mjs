import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {courses} from './fixtures/tailwind-handoff-lab-courses.mjs';
const [native,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const g=(await WebAssembly.instantiate(mod)).exports,v=n=>g.tailwind_get(n);
const rows=[],states=[],pace=[1,4,8],cost=[0,1,3];
const act=(o,x,y=0)=>{rows.push(o+' '+x+' '+y);if(!o)g.tailwind_begin(x,y);else g.tailwind_tick(x);states.push(Array.from({length:22},(_,i)=>v(i)).join(' '));};
const tap=x=>act(1,x);
const choose=x=>{while(v(3)!==x)tap(2);};
for(const [n,c] of courses.entries()){
 act(0,n===8?0:n,n===8?1:0);
 assert.equal(v(5),c.charge);assert.equal(v(6),c.charge);assert.equal(v(8),c.need);assert.equal(v(9),c.gates.length);
 assert.equal(v(7),0);let step=0,battery=c.charge,rested=0;
 for(const card of c.input){
  if(card==='B'){tap(32);battery=Math.min(c.charge,battery+2);rested=1;assert.equal(v(5),battery);assert.equal(v(15),1);continue;}
  const [peer,wind,lo,hi]=c.gates[step];
  assert.deepEqual([v(10),v(11),v(12),v(13)],[peer,wind,lo,hi]);
  const which=Number(card),gap=pace[which]+wind-peer;choose(which);
  assert.equal(v(14),gap);assert(gap>=lo&&gap<=hi);assert(cost[which]<=battery);
  assert.equal(v(7),step,'preview is not a pass');
  tap(16);battery-=cost[which];step++;assert.equal(v(7),step);assert.equal(v(5),battery);assert.equal(v(17),gap);
  assert.equal(v(19),step===c.gates.length?4:2);assert.equal(v(4),step);
 }
 assert.equal(v(0),1);assert.equal(v(15),rested);assert.equal(v(20),c.score);
}
act(0,0,1);tap(32);assert.equal(v(15),0);assert.equal(v(7),0);assert.equal(v(5),4);
choose(2);assert.equal(v(14),5);tap(16);assert.equal(v(7),0);assert.equal(v(0),3);assert.equal(v(5),1);
act(0,0,0);choose(2);tap(16);assert.equal(v(7),0);assert.equal(v(4),1);assert.equal(v(5),2);
tap(16);assert.equal(v(7),0);assert.equal(v(4),1);assert.equal(v(16),3,'unaffordable pace never advances a station');
tap(32);assert.equal(v(4),1);assert.equal(v(5),4);tap(32);assert.equal(v(5),4);choose(1);tap(16);assert.equal(v(7),1);
act(0,0,1);choose(1);for(let i=0;i<580;i++)tap(0);assert.equal(v(0),2);assert.equal(v(7),0);
act(0,0,1);choose(1);tap(16);for(let i=0;i<580;i++)tap(0);assert.equal(v(0),2);assert.equal(v(7),1);
act(0,0,1);choose(1);tap(16);choose(1);tap(16);assert.equal(v(0),3);assert.equal(v(7),1);
let s=63146;
for(let n=0;n<22;n++){act(0,n%8,n%3===0?1:0);for(let i=0;i<290;i++){
 s=(Math.imul(s,1664525)+1013904223)>>>0;tap([0,1,2,4,8,16,32][(s>>>11)%7]);}}
const r=spawnSync(native,[],{input:rows.join('\n')+'\n',encoding:'utf8',maxBuffer:6_000_000});
assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),states.join('\n'));
console.log('PASS '+states.length+' native/WASM exact state frames, nine original verified pace courses, true window, charge/rest, wrong/idle and timeout');

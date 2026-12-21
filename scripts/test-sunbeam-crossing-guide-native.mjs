import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {guideCourses,guideTrial,safeGuide} from './fixtures/sunbeam-crossing-guide.mjs';
const [exe,file]=process.argv.slice(2),bytes=await readFile(file);
const mod=new WebAssembly.Module(bytes);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const core=new WebAssembly.Instance(mod).exports;
const queue=[],result=[],g=core.guide_get;
function record(v){result.push([v,...Array.from({length:35},(_,i)=>g(i))].join(' '));}
function begin(i=0,short=0,host=0){queue.push('b '+[i,short,host].join(' '));core.guide_begin(i,short,host);record(0);}
function tick(x=0){queue.push('t '+x);const v=core.guide_tick(x);record(v);return v;}
function idle(n){for(let i=0;i<n;i++)tick();}
function select(j){while(g(2)!==j)tick(8);let k=g(20+j),t=g(17+j);while(k!==t){tick(1);k=g(20+j);}}
function gap(j,expected=true){let i=0,l=j%2;while(g(29+j)||safeGuide(g(13+l),g(15+l),g(20+j),g(32)===l?g(7):0)!==expected){assert(i++<200,'reachable physical gap');tick();}}
function send(j,expected=true){select(j);gap(j,expected);tick(16);assert(g(23+j)>0);}
for(const [i,course] of guideCourses.entries()){
 begin(i);assert.equal(g(4),3);
 for(const [j,target] of course.marks.entries()){
  assert.equal(g(17+j),target);
  send(j);idle(14);assert.equal(g(26+j),1);assert.equal(g(3),j+1);
 }
 assert.equal(g(0),2);assert.equal(g(10),390);assert.equal(g(33),0);
}
begin(0,1);assert.equal(g(4),2);assert.equal(g(20),1);tick(16);
assert.equal(g(34),1);assert.equal(g(3),0);assert.equal(g(5),3);
send(0);idle(14);assert.equal(g(3),1);assert.equal(g(0),1);send(1);idle(14);assert.equal(g(0),2);assert.equal(g(10),260);
begin(0,1);for(let i=1;i<=3;i++){send(0,false);idle(12);assert.equal(g(33),i);assert.equal(g(3),0);}assert.equal(g(0),3);
begin(0,1);idle(269);assert.equal(g(0),1);idle(1);assert.equal(g(0),4);
begin(0,1,1);idle(440);assert.equal(g(0),1);assert.equal(g(11),-1);assert.equal(g(3),0);
begin(0,1);
select(0);select(1);select(0);
for(let i=0;!safeGuide(g(13),g(15),g(20),28)||!safeGuide(g(14),g(16),g(21));i++){assert(i<170);tick();}
const x=g(13),x1=g(14);tick(32);assert.equal(g(13),x);assert.notEqual(g(14),x1);assert.equal(g(6),0);
assert(safeGuide(g(13),g(15),g(20),g(7)));
tick(16);const first=g(23);tick(10); // Down + Right: a new selection doesn't steer traveller 0
assert.equal(g(20),guideTrial.marks[0]);assert(g(23)>first);
select(1);gap(1);if(g(23)===0)throw Error('fixture missed simultaneous dispatch');tick(16);
assert(g(23)>0&&g(24)>0,'independent guests simultaneously walking');idle(15);assert.equal(g(0),2);
let seed=47019;
for(let i=0;i<44;i++){begin(i%8,i%5===0?1:0,i%3===0?1:0);for(let f=0;f<351;f++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)%64);}}
const native=spawnSync(exe,[],{input:queue.join('\n')+'\n',encoding:'utf8',maxBuffer:48*1024*1024});
assert.equal(native.status,0,native.stderr);const lines=native.stdout.trim().split('\n');assert.equal(lines.length,result.length);
for(let i=0;i<result.length;i++)assert.equal(lines[i],result[i],'native/WASM frame '+i);
console.log('Exact native / WASM '+result.length+' transitions, eight courses, concurrent dispatch, hold, collision, wait, and two clocks.');

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms,start,simulate,planLander} from './fixtures/quiet-moon-landing.mjs';
const [native,wasm]=process.argv.slice(2),mod=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const c=new WebAssembly.Instance(mod).exports,commands=[],frames=[];
const frame=out=>[out,...Array.from({length:23},(_,i)=>c.moon_get(i))];
function begin(i,short=0,host=0){c.moon_begin(i,short,host);commands.push('b '+[i,short,host].join(' '));frames.push(frame(0));}
function tick(mask=0){const o=c.moon_tick(mask);commands.push('t '+mask);frames.push(frame(o));return o;}
function state(){const f=i=>c.moon_get(i);return {x:f(2),h:f(3),sx:f(4),sy:f(5),a:f(6),f:f(7),t:f(8),p:f(0),r:f(9)};}
for(const [i,r] of rooms.entries()){
 begin(i,+(i===8),1);
 let pos=start(r),done=0;assert.deepEqual(state(),pos);
 const {seq}=planLander(r,pos);
 for(const [n,k] of seq.entries()){
  pos=simulate(r,pos,k);done=tick(k);assert.deepEqual(state(),pos,r.en+' independent fictional motion at tick '+n);
  if(n+1<seq.length)assert.equal(done,0,'airborne never qualifies');
 }
 assert.equal(done,1,r.en+' true pad touchdown');
 assert.equal(c.moon_get(21),1);assert(Math.abs(pos.sx)<=r.slide&&pos.sy<=r.drop&&Math.abs(pos.a)<=1);
 assert(c.moon_get(12)>220);assert.equal(tick(16),0,'win is emitted once');
}
begin(0,1,1);
for(let i=0;i<100&&c.moon_get(0)===0;i++)tick();
assert.equal(c.moon_get(9),2,'aligned but unbraked free fall is rejected');
assert.equal(c.moon_get(21),1);assert.equal(c.moon_get(12),0);
begin(1);
for(let i=0;i<100&&c.moon_get(0)===0;i++)tick();
assert.equal(c.moon_get(9),1,'off-pad terrain is not the goal');
begin(0,1,1);
const seq=planLander(rooms[8]).seq;
for(const [n,k] of seq.entries())tick(n+2>=seq.length?k&16|2:k);
assert.equal(c.moon_get(9),3,'slow travel and correct pad do not excuse tilted contact');
assert.equal(c.moon_get(21),1);assert.equal(c.moon_get(12),0);
begin(0,1,0);
for(let i=0;i<360;i++){const s=state(),aim=Math.round((s.h-25*12)/16);const end=tick(s.sy>aim?16:0);assert.equal(end,i===359?3:0);}
assert.equal(c.moon_get(18),0);assert.equal(c.moon_get(12),0);
begin(0,1,1);
for(let i=0;i<400;i++){const s=state(),aim=Math.round((s.h-25*12)/16);assert.equal(tick(s.sy>aim?16:0),0);}
assert.equal(c.moon_get(18),-1);assert(c.moon_get(3)>240,'true flying at time beyond external limit');
for(let i=0,n=47033;i<21000;i++){
 n=(Math.imul(1664525,n)+1013904223)>>>0;
 if(i%97===0)begin((n>>>14)%8,+(i%194===0),+(n&1));
 else tick((n>>>19)&63);
}
const p=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:1<<23});
assert.equal(p.status,0,p.stderr);const lines=p.stdout.trim().split('\n');assert.equal(lines.length,frames.length);
for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(' ').map(Number),frames[i],'exact native/WASM motion '+i);
console.log('8 authored sites + short touchdown, off-pad/speed/tilt rejected, two clock authorities incl long powered hover');
console.log(frames.length+' exact native/WASM transitions and zero imports');

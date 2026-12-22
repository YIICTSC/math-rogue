import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {hatchRoute} from './fixtures/water-stop-hatches-rush-driver.mjs';
const [bin,wasm]=process.argv.slice(2);
const bytes=await readFile(wasm),module=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const core=(await WebAssembly.instantiate(module)).exports,cmds=[],expected=[];
const read=()=>Array.from({length:27},(_,i)=>core.hatch_get(i)),samples=()=>expected.push(read());
const begin=(stage,short,host)=>{cmds.push([1,stage,short,host]);core.hatch_begin(stage,short,host);samples();};
const step=(edge=0,held=0)=>{cmds.push([0,edge,held,0]);core.hatch_tick(edge,held);samples();return read();};
const run=(n,edge=0,held=0)=>{for(let i=0;i<n;i++)step(edge,held);};
function park(){
 const f=read();
 for(const node of hatchRoute(f[2],f[3],f[17],f[18],f.slice(21,26))){
  step(node.mask);
  assert.deepEqual(read().slice(2,4),[node.x,node.y]);
 }
 step(16);
 assert.equal(read()[5],1);
}
const fullLayouts=new Set;
for(let stage=0;stage<9;stage++){
 begin(stage,+(stage===8),1);
 const docks=[];
 const count=read()[10];
 for(let n=0;n<count;n++){
  const before=read();
  docks.push(before.slice(17,26).join('/'));
  park();step(32);
  const original=read().slice(2,4);
  for(let f=0;f<100&&read()[9]===n;f++){
   const now=step(f%14===0?2:0,2);
   assert.deepEqual(now.slice(2,4),original,'cannot steer while chocked');
  }
  assert.equal(read()[9],n+1,'two tanks required at stop '+n);
 }
 if(stage<8)fullLayouts.add(docks.join(':'));
 const final=read();
 assert.equal(final[0],1,'route '+stage);
 assert.equal(final[9],count);
 assert.equal(final[7],final[19]);assert.equal(final[8],final[20]);
 assert.ok(final[13]>=count*100);
 step(2,2);assert.deepEqual(read(),final,'terminal result remains stable');
}
assert.equal(fullLayouts.size,8);
begin(0,1,1);assert.equal(read()[12],-1);
run(1500);assert.equal(read()[0],0);assert.equal(read()[9],0,'waiting does not discover');
step(16);step(32);run(300);assert.equal(read()[9],0,'wrong-position actions cannot discover');
park();
step(32);run(5);assert.equal(read()[5],1);assert.equal(read()[6],1);
const partly=read();assert.ok(partly[7]>0);assert.equal(partly[9],0);
step(32);run(60,0,2);assert.deepEqual(read().slice(2,10),[partly[2],partly[3],partly[4],1,0,partly[7],partly[8],0],'paused valve keeps partial load, blocks steering');
step(16);assert.equal(read()[11],1);assert.deepEqual(read().slice(5,10),[0,0,0,0,0]);
for(let n=1;n<3;n++){park();step(32);run(6);step(16);assert.equal(read()[11],n+1);}
assert.equal(read()[0],2);assert.equal(read()[9],0,'three spills is real untimed loss');
begin(0,1,0);run(1349);assert.equal(read()[12],1);step();assert.equal(read()[0],3);
let s=419807;
for(let q=0;q<55;q++){begin(q%8,+(q%5===0),+(q%2===0));for(let i=0;i<390;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;step((s>>>26)&63,(s>>>16)&15);}}
const n=spawnSync(bin,{input:cmds.map(c=>c.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:10*1024*1024});
assert.equal(n.status,0,n.stderr);
assert.deepEqual(n.stdout.trimEnd().split('\n').map(x=>x.split(',').map(Number)),expected);
console.log('Water Stop Hatches native/WASM exact for '+expected.length+' transitions; 8 distinct full clears + trial; chocked movement, paused partial, spill loss, no-clock and timeout; '+bytes.length+' byte import-free WASM.');

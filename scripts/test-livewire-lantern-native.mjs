import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms} from './fixtures/livewire-lantern.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {wire_begin:b,wire_tick:t,wire_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:31},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function cell(d,to,start=false){
 const old=g(3),turn=d|(start?16:0),left=g(14)-g(6);
 tick(turn,turn);for(let j=1;j<left;j++)tick();
 assert.equal(g(3),to);assert.equal(g(16),old);assert.equal(g(4),d);
}
for(const [ri,r] of rooms.entries()){
 begin(ri);assert.equal(g(3),r.start);assert.equal(g(12),r.beacons.length);
 let p=0;
 for(const [i,[d,to]] of r.route.entries()){
  assert(!r.walls.includes(to));cell(d,to,i===0);
  if(r.beacons[p]===to)p++;
  assert.equal(g(7),p);
 }
 assert.equal(g(0),1);assert.equal(g(13),3);assert(g(8)>220);
}
begin(8);
for(const [i,[d,c]] of [[4,21],[4,11],[4,1],[2,2],[2,3],[2,4],[2,5],[8,15]].entries())cell(d,c,i===0);
assert.equal(g(7),0,'second lantern reached too early is not counted');
tick(32,32);assert.equal(g(0),0);assert.equal(g(5),0);assert.equal(g(13),2);
for(const [i,[d,c]] of rooms[8].route.slice(0,4).entries())cell(d,c,i===0);
assert.equal(g(7),1);tick(32,32);assert.equal(g(7),0);assert.equal(g(8),0);
tick(4|16,4|16);for(let k=0;k<200&&!g(0);k++)tick();assert.equal(g(0),2);
begin(8);for(let k=0;k<363;k++)tick(4,k===0?4:0);assert.equal(g(0),3);assert.equal(g(8),0);
begin(8,1);for(let k=0;k<401;k++)tick();assert.equal(g(0),0);assert.equal(g(11),-1);
for(const [i,[d,c]] of rooms[8].route.entries())cell(d,c,i===0);
assert.equal(g(0),1);
let seed=0x4703;
for(let r=0;r<9;r++){
 for(let j=0;j<20;j++){begin(r,j%2);let last=0;
  for(let k=0;k<160;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,8,16,32,6][seed>>>29];tick(now,now&~last);last=now;}
  assert(g(13)>=0&&g(13)<=3);assert(g(7)>=0&&g(7)<=g(12));assert(g(3)>=0&&g(3)<50);
 }
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native vs WASM state at each transition');
console.log('PASS all eight original rooms + short, in-flight turns, wall/recall/ordered contact and dual clock; '+rows.length+' native/WASM transitions');

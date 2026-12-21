import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms,plan,center} from './fixtures/starlit-parcel-deck.mjs';
const [native,wasm]=process.argv.slice(2);
const mod=new WebAssembly.Module(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const c=new WebAssembly.Instance(mod).exports,commands=[],frames=[];
const row=out=>[out,...Array.from({length:25},(_,i)=>c.parcel_get(i))];
function begin(stage,trial=0,host=0){c.parcel_begin(stage,trial,host);commands.push('b '+[stage,trial,host].join(' '));frames.push(row(0));}
function tick(m=0,e=0){const o=c.parcel_tick(m,e);commands.push('t '+m+' '+e);frames.push(row(o));return o;}
for(const [i,r] of rooms.entries()){
 begin(i,+(i===8),1);const guide=plan(r);
 let result=0,px=8,py=r.start;
 for(const [step,k] of guide.entries()){
  result=tick(k,k);const t=step+1;
  px+=(k&2?1:0)-(k&1?1:0);py+=(k&8?1:0)-(k&4?1:0);
  assert.equal(c.parcel_get(2),px);assert.equal(c.parcel_get(3),py);assert.equal(c.parcel_get(4),t);
  for(let j=0;j<3;j++){
   assert.equal(c.parcel_get(16+j),center(r,j,t));
   assert.equal(c.parcel_get(19+j),r.extra[j]?center(r,j,t,true):-40);
  }
  if(t<guide.length)assert.equal(result,0,'cannot finish from the partial route '+r.en);
 }
 assert.equal(result,1,r.en);assert.equal(c.parcel_get(5),3,'both parcel scanners really reached');
 assert.equal(c.parcel_get(9),240+Math.max(0,180-guide.length));assert.equal(tick(2,16),0,'finished rooms emit once');
}
begin(0,1,1);for(const k of plan({...rooms[8],bays:[17,17]}))assert.equal(tick(k,k),0);
assert.equal(c.parcel_get(2),116);assert.equal(c.parcel_get(3),34);
assert.equal(c.parcel_get(5),0);assert.equal(c.parcel_get(0),0,'reaching the true exit without cargo never counts');
begin(0,1,1);let crashed=0;for(let i=0;i<114&&!crashed;i++)crashed=tick(2);
assert.equal(crashed,2,'holding R without respecting the moving window hits real traffic');
assert.equal(c.parcel_get(5),1,'the first scan survives until a distinct hazard');
begin(0,1,1);
for(let i=0;i<4;i++)tick(2|32,16);
assert.equal(c.parcel_get(2),8,'B is a brake, not game pause');
assert.equal(c.parcel_get(4),4,'traffic keeps moving when B brakes');
assert.equal(c.parcel_get(10),0);
tick(2|16,16);assert.equal(c.parcel_get(2),15);assert.equal(c.parcel_get(10),1);
tick(2|16,16);assert.equal(c.parcel_get(2),16);assert.equal(c.parcel_get(10),1,'a second edge during recharge is refused');
begin(0,1,0);for(let i=0;i<359;i++)assert.equal(tick(),0);assert.equal(c.parcel_get(11),1);assert.equal(tick(2,16),3);
begin(0,1,1);for(let i=0;i<480;i++)assert.equal(tick(),0);assert.equal(c.parcel_get(11),-1);assert.equal(c.parcel_get(0),0);
for(let i=0,u=9031;i<20000;i++){
 u=(Math.imul(1664525,u)+1013904223)>>>0;
 if(i%91===0)begin((u>>>13)%8,+(i%182===0),+(u&1));
 else tick((u>>>19)&63,(u>>>17)&63);
}
const check=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:1<<23});assert.equal(check.status,0,check.stderr);
const nativeRows=check.stdout.trim().split('\n');assert.equal(nativeRows.length,frames.length);
for(let i=0;i<nativeRows.length;i++)assert.deepEqual(nativeRows[i].split(' ').map(Number),frames[i],'native / WASM transition '+i);
console.log('8 authored full courses + short independently driven; bypass, traffic impact, true brake, dash recharge and two clocks validated');
console.log(frames.length+' exact native / WebAssembly transitions; zero imports');

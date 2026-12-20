import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [program,wasm]=process.argv.slice(2);
const bytes=await readFile(wasm),mod=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
assert(bytes.length<10000);
const {exports:g}=await WebAssembly.instantiate(mod),get=g.sm_get;
const lines=[],states=[];
function record(line){
 lines.push(line);
 const snap=Array.from({length:21},(_,i)=>get(i)).concat(Array.from({length:get(8)+1},(_,i)=>g.sm_route(i)));
 states.push(snap.join(','));
}
function begin(s=0,trial=0){g.sm_start(s,trial);record('0 '+s+' '+trial);}
function doTick(k=0){g.sm_tick(k);record(String(k+1));}
function peek(){
 assert.equal(get(0),0);
 const c=get(4);
 for(let i=0;i<c-1;i++)doTick(2);
 assert.equal(get(7),0);assert.equal(get(0),0);
 doTick(2);
 assert.equal(get(0),1);assert.equal(get(7),0,'held preview must not walk');
}
const direction={'1':2,'-1':1,'9':8,'-9':4};
function walk(){
 const n=get(8);
 const route=Array.from({length:n+1},(_,i)=>g.sm_route(i));
 assert.equal(new Set(route).size,route.length);
 assert(route.every(p=>p>=0&&p<36));
 for(let i=1;i<=n;i++){
  const next=route[i],prev=route[i-1],diff=next-prev,k=direction[diff];
  assert(k,route.join(' '));if(Math.abs(diff)===1)assert.equal(Math.floor(next/9),Math.floor(prev/9));
  doTick(k);assert.equal(get(7),i);
 }
}
for(let board=0;board<10;board++){
 begin(board);peek();walk();assert.equal(get(0),2);assert.equal(get(10),1);
 assert(get(14)>=15&&get(14)<150);
 for(let i=0;i<90;i++)doTick(2);assert.equal(get(10),1);assert.equal(get(1),board);
}
begin(0,1);peek();const start=g.sm_route(0);assert.equal(get(10),0);
doTick(2);assert.equal(get(7),1);doTick(1);assert.equal(get(7),0);assert.equal(get(9),1);doTick(32);
assert.equal(get(12),1);assert.equal(get(10),0);peek();walk();assert.equal(get(10),1);assert.equal(get(0),2);
for(let i=0;i<39;i++)doTick();
assert.equal(get(1),1);peek();walk();assert.equal(get(10),2);assert.equal(get(0),3);assert(start===19);
begin(0,1);peek();for(let i=1;i<=4;i++){doTick(1);assert.equal(get(11),i);assert.equal(get(10),0);}
assert.equal(get(0),5);assert.equal(get(7),0);
begin(0,1);while(get(0)<3)doTick();assert.equal(get(0),4);assert.equal(get(10),0);assert.equal(get(20),0);
begin(0,1);peek();walk();while(get(0)<3)doTick();assert.equal(get(0),4);assert.equal(get(10),1);
begin(0,1);peek();doTick(1|8);assert.equal(get(11),0);assert.equal(get(7),0);
const result=spawnSync(program,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:16e6});
assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trimEnd().split('\n'),states);
console.log('Starlight Memory Post: '+states.length+' byte-exact native/WASM states; all 10 authored routes, both trial deliveries, wrong turns, own deadline, backtrack, preview suppression, no pre-delivery qualification, replay, no imports; '+bytes.length+' B');

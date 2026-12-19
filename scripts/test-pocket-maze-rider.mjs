import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const [native,wasm,author]=process.argv.slice(2);
const root='vendor/maze-rider/';
const manifest=JSON.parse(await readFile(root+'UPSTREAM.json','utf8'));
for(const [file,{source,lines,sha256}] of Object.entries(manifest.extracts)){
 const real=await readFile(root+file,'utf8');
 assert.equal(createHash('sha256').update(real).digest('hex'),sha256,file);
 if(author){
  const text=await readFile(author+'/'+source,'utf8');
  assert.equal(real,lines?lines.flatMap(([a,b])=>text.split('\n').slice(a-1,b)).join('\n')+'\n':text,file);
 }
}
assert.equal(await readFile(root+'LICENSE','utf8'),await readFile('public/licenses/freezingsnail-maze-rider-MIT.txt','utf8'));
const mod=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=(await WebAssembly.instantiate(mod)).exports;
const D={U:1,L:2,D:4,R:8},ranks=[1,2,4,8,16];
const vars=Array.from({length:222},(_,i)=>i),cmd=[],wat=[];
const capture=()=>{const a=vars.map(i=>e.mr_read(i));wat.push(a);return a;};
const boot=()=>{cmd.push('-1');e.mr_boot();return capture();};
const start=(i=0)=>{cmd.push('-2 '+i);e.mr_start(i);return capture();};
const tick=(n=0)=>{cmd.push(String(n));e.mr_tick(n);return capture();};
const step=k=>{tick(0);return tick(D[k]);};
const at=(f,x,y)=>String.fromCharCode(f[24+x+21*y]);
let f=boot();assert.equal(f[0],2);
assert.equal(start(1)[0],2,'unopened stages cannot be started');
f=start(0);assert.equal(f[0],3);
assert.equal(f[3],73);assert.equal(f[12],2);
f=step('R');assert.deepEqual([f[3],f[4]],[74,1]);assert.equal(tick(8)[4],1,'D-pad hold does not repeat the original edge');
f=step('R');assert.equal(f[5],1,'wheel is collected');
f=step('L');assert.deepEqual([f[3],f[4]],[75,2],'the same one-way gate rejects backtracking');
f=step('R');assert.equal(at(f,13,4),'*');
f=step('D');assert.deepEqual([f[3],f[4]],[76,3],'the closed gate does not consume a step');
step('L');f=step('D');assert.equal(at(f,13,4),'#');
for(let i=0;i<12;i++)f=tick();assert.equal(at(f,13,4),'#','standing on a button does not repeatedly toggle');
step('U');f=step('D');assert.equal(at(f,13,4),'*','returning toggles it closed');
step('U');f=step('D');assert.equal(at(f,13,4),'#');
step('R');step('R');f=step('U');
assert.equal(f[2],1);assert.equal(f[6],0,'loading the lower floor resets the gate switch');
assert.equal(f[5],5,'already taken parts persist across floors');
const lower=f[3];assert.equal(tick(0)[3],lower,'no stair bounce on entry');
tick(16);assert.equal(tick(0)[0],4,'A pauses');
tick(32);assert.equal(tick(0)[0],3,'B resumes');
f=tick(48);assert.equal(f[0],2,'A+B matches original return to select');
assert.equal(start(0)[5],0);

const courses=JSON.parse(await readFile('scripts/fixtures/pocket-maze-rider-routes.json','utf8'));
const firstMaps=new Set(),floorKinds=new Set();
boot();f=start();
for(const [id,stage] of courses.entries()){
 assert.equal(f[1],id);
 floorKinds.add(f[12]);assert.equal(f[12],stage.floors);
 const map=f.slice(24,213).join(',');assert(!firstMaps.has(map),stage.name+' board unique');firstMaps.add(map);
 for(const d of stage.route){
  f=step(d);
  if(f[8]>id)break;
 }
 assert.equal(f[8],id+1,stage.name+' reached real five-part completion');
 assert(f[9]>=9&&f[214+id]===f[9]);
 if(id<7){assert.equal(f[0],7);tick(0);f=tick(16);assert.equal(f[0],3);assert.equal(f[1],id+1);}
 else assert.equal(f[10],1);
}
assert.deepEqual([...floorKinds].sort(),[1,2,3,4]);
assert.equal(f[7],7);assert.equal(f[8],8);
let seed=0x5912116d;
for(let j=0;j<6;j++){
 boot();f=start();
 for(let k=0;k<360;k++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  f=tick(ranks[(seed>>>24)%ranks.length]);
  assert(f[3]>=21&&f[3]<168,'authored playable locations keep the exact source reader inside the board');
  if(f[0]===4)f=tick(32);
 }
}
const a=spawnSync(native,{input:cmd.join('\n')+'\n',maxBuffer:20*1024*1024,encoding:'utf8'});
assert.equal(a.status,0,a.stderr);
const actual=a.stdout.trim().split('\n');assert.equal(actual.length,wat.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],wat[i].join(' '),'native/WASM parity '+i);
console.log('PASS: MIT bytes, blocked direction and gates, real double-floor first clear, all 8 authored stages, '+actual.length+' native/WASM snapshots.');

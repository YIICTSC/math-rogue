import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {end,plan,route} from './fixtures/catacomb-archive-route.mjs';

const [exe,wasm,up]=process.argv.slice(2), root='public/arcade/catacomb-archive/';
const rules=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(rules),[]);
const q=(await WebAssembly.instantiate(rules)).exports;
const log=[],commands=[];
const state=()=>Array.from({length:23},(_,i)=>q.ca_get(i));
const make=(cmd,a=0,b=0)=>{
 commands.push([cmd,a,b].join(' '));
 if(cmd==='S')q.ca_begin(a,b); else if(cmd==='T')q.ca_tick(a); else if(cmd==='X')q.ca_cancel();
 const z=state();log.push(cmd==='G'?String(q.ca_cell(a,b)):cmd==='F'?String(q.ca_find(a,b)):z.join(','));return z;
};
const grid=()=>Array.from({length:9},(_,y)=>Array.from({length:15},(_,x)=>{make('G',x,y);return q.ca_cell(x,y);}).join(''));
const finds=()=>Array.from({length:q.ca_get(14)},(_,i)=>[0,1,2,3].map(j=>{make('F',i,j);return q.ca_find(i,j);}));
const tap=(n)=>{make('T',n);return make('T',0);};
const walk=path=>{assert(path);for(const {dir,x,y} of path){const a=tap(dir);assert.deepEqual(a.slice(2,4),[x,y]);}};
const gap=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
const checked=new Set();
for(const trial of [0,1])for(let level=0;level<(trial?1:8);level++){
 make('S',level,trial);
 const b=grid(),p=finds();
 const n=trial?2:3+Number(level>=2)+Number(level>=5);
 assert.equal(p.length,n,'quota filled for every map');
 assert(!checked.has(b.map(x=>[...x].map(c=>Number(c)&1).join('')).join('')));checked.add(b.map(x=>[...x].map(c=>Number(c)&1).join('')).join(''));
 for(const [i,xy]of p.entries()){
  const [x,y]=xy;
  assert.equal([[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([x,y])=>!(Number(b[y][x])&1)).length,1);
  assert(gap(xy,[1,1])>2&&gap(xy,end)>2);
  assert(p.every((o,j)=>i===j|| (gap(xy,o)>0&&(xy[2]!==o[2]||gap(xy,o)>2))));
 }
 assert.equal(tap(16)[7],1);
 let s=tap(32);assert.equal(s[17],1);s=tap(2);assert.deepEqual(s.slice(2,4),[1,1]);s=tap(32);assert.equal(s[17],0);
 const {order,length}=plan(b,[1,1],p);
 if(trial)assert(length<=30,'trial route is comfortably playable');
 // Separate actual rejected exit case on full stage one.
 if(!trial&&level===0){
  walk(route(b,[1,1],end));assert.equal(q.ca_get(0),0);assert.equal(q.ca_get(19),1);
  walk(route(b,end,[1,1]));
 }
 for(const f of order){
  walk(route(b,state().slice(2,4),f));const prev=q.ca_get(6);s=tap(16);assert.equal(s[6],prev+1);s=tap(16);assert.equal(s[6],prev+1);
 }
 assert.equal(q.ca_get(0),0);walk(route(b,state().slice(2,4),end));
 assert.equal(q.ca_get(0),1);assert(q.ca_get(12)>0);
 if(!trial){
  const save=state(),rep=make('T',2);assert.deepEqual(rep,save,'clear is terminal');
 }
}
make('S',0,1);
for(let i=0;i<800;i++)make('T',0);
assert.equal(q.ca_get(0),2);assert.equal(q.ca_get(1),780);assert.equal(q.ca_get(6),0);
make('S',0,1);
for(const e of route(grid(),[1,1],finds()[0]))tap(e.dir);
assert.equal(tap(16)[6],1);
for(let i=0;i<790;i++)make('T',0);
assert.equal(q.ca_get(0),2);assert.equal(q.ca_get(6),1);
for(let n=1,z=8;n<=1500;n++){
 if(n%71===0)make('S',n%8,n%3===0?1:0);
 z=(Math.imul(z,1664525)+1013904223)>>>0;make('T',z>>>26);if(n%43===0)make('X');
}
const native=spawnSync(exe,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});assert.equal(native.status,0,native.stderr);
assert.deepEqual(native.stdout.trimEnd().split('\n'),log);
assert.deepEqual(await readFile(root+'COPYING.txt'),await readFile(up+'/LICENSE'));
const notice=await readFile(root+'SOURCE.txt','utf8');
for(const label of ['James Howard','929db9f3429cc20a318934099d992f1219a081bd','L592-L604','L7-L37','not present'])assert(notice.includes(label));
console.log('PASS Catacomb Archive '+log.length+' native/WASM snapshots; all 8 full archives and short trial; topology, actual moves/digs, premature exit, strict timeout and MIT notices');

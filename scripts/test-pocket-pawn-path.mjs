import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [binary,wasm,upstreamRoot]=process.argv.slice(2);
const manifest=JSON.parse(await readFile('vendor/pawn-path/UPSTREAM.json','utf8'));
for(const [file,{source,lines,sha256}] of Object.entries(manifest.extracts)){
 const data=await readFile('vendor/pawn-path/'+file,'utf8');
 assert.equal(createHash('sha256').update(data).digest('hex'),sha256,file);
 if(upstreamRoot){
   const upstream=(await readFile(upstreamRoot+'/'+source,'utf8')).split('\n');
   assert.equal(data,lines?lines.flatMap(([a,b])=>upstream.slice(a-1,b)).join('\n')+'\n':upstream.join('\n'),file);
 }
}
assert.equal(await readFile('vendor/pawn-path/LICENSE','utf8'),await readFile('public/licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt','utf8'));
const module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const e=(await WebAssembly.instantiate(module)).exports;
const indexes=Array.from({length:180},(_,i)=>i), frames=[], input=[];
const mem=()=>indexes.map(i=>e.pp_read(i));
function boot(mode,seed){
 input.push('-1 '+mode+' '+seed);e.pp_boot(mode,seed);const f=mem();frames.push(f);return f;
}
function tick(mask){
 input.push(String(mask));e.pp_tick(mask);const f=mem();frames.push(f);return f;
}
const bit={U:1,L:2,D:4,R:8};
const tile=(f,x,y)=>f[20+x+16*y];
const step=d=>{tick(0);return tick(bit[d]);};
let f=boot(1,3);const [sx,sy]=[f[4],f[5]];
assert.equal(f[2],8);assert.equal(f[6],3);
f=step('U');assert.equal(f[10],0);assert.equal(tile(f,sx,sy),2,'invalid moves do not wear the floor');
f=step('R');assert.equal(f[4],sx+1);assert.equal(tile(f,sx,sy),1,'one-use floor becomes a gap when leaving');
const count=f[10];assert.equal(tick(8)[10],count,'holding does not repeat native turns');
f=step('L');assert.equal(f[2],7);assert.equal(f[9],1);assert.equal(f[4],sx,'fall resets stage but does not end run by itself');
f=step('R');f=step('R');assert.equal(f[6],2);assert.equal(f[15],5);
f=step('D');f=step('U');assert.equal(f[6],3);assert.equal(f[15],0,'re-entering an active flag turns it off, deducting current score');
const courses=JSON.parse(await readFile('scripts/fixtures/pocket-pawn-path-routes.json','utf8'));
const maps=new Set();const outcomes=[];
for(const [mode,key,limit] of [[1,'classic',21],[2,'advance',15]]){
 f=boot(mode,9);assert.equal(f[11],limit);
 const observedActions=new Set();
 assert.equal(courses[key].length,limit);
 for(const [i,[label,route]] of courses[key].entries()){
  const shape=f.slice(20).join('');
  assert(!maps.has(shape),label+' board is distinct');
  maps.add(shape);assert.equal(f[1],i,label);
  if(mode===1)assert(!f.slice(20).some(x=>x>=4&&x<=6),label+' classic has no hazards/restore/heal');
  for(const d of route){f=step(d); observedActions.add(f[8]);}
  assert.equal(f[1],i+1,label+' solved with real D-pad inputs');
 }
 assert.equal(f[7],1);assert.equal(f[9],0);
 if(mode===2)for(const action of [2,3,4])assert(observedActions.has(action),'complete campaign has heal, restore and damage');
 outcomes.push(key+': '+f[1]+' stages / '+f[3]+' pts / '+f[2]+' HP remaining');
}
let original=0;const distinct=new Set();let rand=0x31792231;
for(let seed=1;seed<=50;seed++){
 f=boot(0,seed);assert.equal(f[2],8);assert.equal(f[11],999);assert(f[6]>=3);
 original+=f[14];distinct.add(f.slice(20).join(''));
 for(let i=0;i<100;i++){rand=(Math.imul(rand,1664525)+1013904223)>>>0;f=tick((rand>>>25)&15);}
}
assert.equal(original,50,'all first maps sampled came from the original generator');
assert(distinct.size>=40);
const spawned=spawnSync(binary,{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:12*1024*1024});
assert.equal(spawned.status,0,spawned.stderr);
const rows=spawned.stdout.trim().split('\n');assert.equal(rows.length,frames.length);
for(let i=0;i<rows.length;i++)assert.equal(rows[i],frames[i].join(' '),'native/WASM state '+i);
console.log(`PASS: ${outcomes.join('; ')}. ${distinct.size} native-generated maps. ${rows.length} native/WASM full snapshots.`);

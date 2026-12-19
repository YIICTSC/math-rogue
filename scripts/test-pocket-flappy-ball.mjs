import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [binary,wasm,upstream]=process.argv.slice(2);
const expected=JSON.parse(await readFile('vendor/flappy-ball/UPSTREAM.json','utf8'));
const source=upstream?(await readFile(upstream,'utf8')).split('\n'):null;
for(const [file,{lines,sha256}] of Object.entries(expected.extracts)){
  const content=await readFile('vendor/flappy-ball/'+file,'utf8');
  assert.equal(createHash('sha256').update(content).digest('hex'),sha256,file);
  if(source)assert.equal(content,lines.flatMap(([a,b])=>source.slice(a-1,b)).join('\n')+'\n',file);
}
assert.equal(await readFile('vendor/flappy-ball/LICENSE','utf8'),await readFile('public/licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt','utf8'));
const module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const e=(await WebAssembly.instantiate(module)).exports;
const P=Array.from({length:26},(_,i)=>i);
const state=()=>P.map(e.fb_read), expectedFrames=[], commands=[];
const step=(k)=>{commands.push(String(k));e.fb_tick(k);const f=state();expectedFrames.push(f);return f;};
const boot=(seed,muted=1)=>{commands.push('-1 '+seed+' '+muted);e.fb_boot(seed,muted);const f=state();expectedFrames.push(f);return f;};
const played=boot(3);
assert.deepEqual(played.slice(0,10),[0,31,31,0,0,0,30,5,0,32]);

for(const key of [1,2,16,32]){
  boot(3);assert.deepEqual(step(key).slice(0,8),[1,29,31,-136,0,0,30,5], 'A/B/up/down share the jump');
  assert.deepEqual(step(0).slice(0,4),[1,27,29,-128]);
  assert.equal(step(key)[3],-120,'cannot queue a second jump in an already rising arc');
}
boot(3);assert.equal(step(4)[10],0);assert.equal(step(4)[10],0);step(0);assert.equal(step(4)[10],1);step(0);
assert.equal(step(8)[0],0,'right has no gameplay action');
step(16);
let idle=0,f;for(;idle<190;idle++){f=step(0);if(f[0]===2)break;}
assert(idle<100);assert.equal(f[1],59,'original floor and radius');
assert.equal(f[4],0);
for(let n=0;n<40;n++)step(0);
assert.equal(step(32)[8],4,'restart must first wait out Game Over then wait release');
assert.equal(step(0)[0],0);
assert.equal(step(16)[0],1);

// Resolve a genuine gate by holding a bit only while descending near the lower
// half. No pipe, collision, frame or score state is injected by this test.
let passed=0;
for(let seed=1;seed<31;seed++){
  f=boot(seed);
  for(let t=0;t<270&&f[0]!==2;t++){
    f=step(t===0||(f[1]>=44&&f[2]<=f[1])?16:0);
    if(f[4]>=1){passed++;assert.equal(f[7],4,'passing triggers original gap counter');break;}
  }
}
assert(passed>10,'healthy data-dependent gate passage across distinct seeds');

f=boot(6);
for(let t=0;t<375;t++){
  f=step(t===0||(f[1]>=38&&f[2]<=f[1])?16:0);
  if(t===214)assert.deepEqual([f[0],f[4],f[6]],[1,5,29],'ordinary rule shrinks after five passes');
}
assert.deepEqual([f[0],f[4],f[6]],[1,10,28],'larger sequence remains playable with evolving gate width');
for(let t=0;t<180&&f[0]!==2;t++)f=step(0);
assert.equal(f[0],2);
assert.equal(f[5],f[4],'best records the actual completed run');
let random=0x2dd76e4b;
for(let j=0;j<10;j++){
  boot(701+j, j%2);
  for(let i=0;i<1500;i++){
    random=(Math.imul(random,1664525)+1013904223)>>>0;
    step((random>>>25)&63);
  }
}
const actual=spawnSync(binary,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(actual.status,0,actual.stderr);
const rows=actual.stdout.trim().split('\n');
assert.equal(rows.length,expectedFrames.length);
for(let i=0;i<rows.length;i++)assert.equal(rows[i],expectedFrames[i].join(' '),'native/wasi mismatch at state frame '+i);
console.log('PASS: BSD-3 extracts, 30Hz A/B/Up/Down, mute edge, radius and release, real gates, '+rows.length+' native ↔ WASM snapshots.');

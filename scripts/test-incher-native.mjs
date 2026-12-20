import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {proveTape,settle,snapshot,winningTape} from './fixtures/incher-pilot-tape.mjs';
const [native,file,upstream]=process.argv.slice(2);
const md=JSON.parse(readFileSync('vendor/dial-incher/UPSTREAM.json','utf8'));
const h=readFileSync(upstream+'/game.h'),lic=readFileSync(upstream+'/LICENSE');
function blob(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
assert.equal(blob(h),md.gameBlob);assert.equal(blob(lic),md.licenseBlob);
assert.deepEqual(readFileSync('public/arcade/incher/COPYING.txt'),lic);
assert.deepEqual(readFileSync('vendor/dial-incher/COPYING.txt'),lic);
for(const [name,[lo,hi]] of Object.entries(md.slices)){
 const src=h.toString().split('\n').slice(lo-1,hi).join('\n')+'\n';
 assert.equal(readFileSync('vendor/dial-incher/'+name,'utf8'),src);
}
const wasm=readFileSync(file),module=await WebAssembly.compile(wasm);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:c}=await WebAssembly.instantiate(module);
const win=winningTape(c,0,1);const trial=proveTape(c,win,0,1);
assert.equal(trial.length, c.in_get(9));assert.equal(c.in_get(8),1);
console.log('Short trial winner, physically stepping to key and gate:',win.join(''),trial.length,'moves.');
c.in_begin(0,1,0);
const idle=snapshot(c);for(let i=0;i<3600;i++)c.in_tick();assert.deepEqual(snapshot(c),idle,'Idle must not self-complete or advance a turn');
c.in_step(2);assert.equal(c.in_get(0),4);assert.equal(c.in_get(8),0);assert.equal(c.in_get(10),1);
console.log('Idle qualification zero; genuine adjacent thorn lost at one actual turn');
c.in_begin(0,0,0);c.in_step(2);assert.equal(c.in_get(0),2);for(let i=0;i<33;i++)c.in_tick();
assert.equal(c.in_get(8),2);assert.equal(c.in_get(0),0);assert.equal(c.in_get(7),0);
const all=[];
for(let n=0;n<9;n++){
 const tape=winningTape(c,n,0);all.push(tape);
 const states=proveTape(c,tape,n,0);
 assert(states.some(st=>st[7]===1));assert(states.every(st=>st[8]===3));
}
console.log('Nine independently played greenhouse floors:',all.map(v=>v.length).join(', '));
const variants=new Set();
for(const seed of [15,16,17,18]){
 c.in_begin(0,0,seed);variants.add(c.in_get(16));
 const tape=winningTape(c,0,0,seed);proveTape(c,tape,0,0,seed);
}
assert.equal(variants.size,4);
const trace=[],expected=[];
function sample(op,a=0,b=0,d=0){
 trace.push([op,a,b,d].join(' '));
 if(op==='s')c.in_begin(a,b,d);else if(op==='m')c.in_step(a);else c.in_tick();
 const {a:s,tiles}=snapshot(c);expected.push([...s,...tiles].join(',')+',');
}
for(const [i,t] of all.entries()){
 sample('s',i);for(const m of t){sample('m',m);for(let k=0;k<17;k++)sample('t');}
}
sample('s',0,1);for(const m of win){sample('m',m);for(let k=0;k<17;k++)sample('t');}
let random=2097157;
for(let n=0;n<42;n++){
 sample('s',n%9,Number(n%11===0),n+75);
 for(let i=0;i<125;i++){
  random=(Math.imul(random,1664525)+1013904223)>>>0;
  if((random>>>27)%4===0) sample('m',1+((random>>>23)&3));else sample('t');
 }
}
const res=spawnSync(native,[],{input:trace.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(res.status,0,res.stderr);assert.deepEqual(res.stdout.trimEnd().split('\n'),expected);
console.log(expected.length,'native/WASM snapshots agree; exact author rule excerpts and MIT notices verified; no imports.');

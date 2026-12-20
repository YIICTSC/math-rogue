import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {runBalance,balanceVector} from './fixtures/banana-rocker-balance-tape.mjs';
const [native,wasm,upstream]=process.argv.slice(2),vendor='vendor/tommy-banana-rocker/';
const m=JSON.parse(readFileSync(vendor+'UPSTREAM.json','utf8'));
const source=readFileSync(upstream+'/banana_rocker.ino'), license=readFileSync(upstream+'/LICENSE');
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
assert.equal(gitBlob(source),m.programBlob);assert.equal(gitBlob(license),m.licenseBlob);
assert.deepEqual(readFileSync(vendor+'COPYING.txt'),license);
assert.deepEqual(readFileSync('public/arcade/banana-rocker-balance/COPYING.txt'),license);
assert.equal(readFileSync(vendor+m.slice.file,'utf8'),source.toString().split('\n').slice(m.slice.start-1,m.slice.end).join('\n')+'\n');
const mod=await WebAssembly.compile(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);const {exports:c}=await WebAssembly.instantiate(mod);
const short=runBalance(c,0,true),loss=runBalance(c,0,true,false);
assert(short.arcs>=8&&short.score>=24&&short.brakes>0&&short.pushes>25&&short.ticks<480);
assert(loss.ticks<100&&loss.peak>=86);
const routes=Array.from({length:9},(_,n)=>runBalance(c,n,false));
assert(routes.every(a=>a.brakes>0&&a.pushes>25&&a.ticks<670));
for(let stage=1;stage<9;stage++){
 c.br_begin(stage-1,0);const prev=[c.br_get(9),c.br_get(10),c.br_get(11)];
 c.br_begin(stage,0);assert(c.br_get(9)>prev[0]&&c.br_get(10)>prev[1]&&c.br_get(11)<prev[2]);
}
c.br_begin(0,1);
for(let i=0;i<1600;i++)c.br_tick(i%3===0?8:0);assert.equal(c.br_get(12),0);assert.equal(c.br_get(7),0);assert.equal(c.br_get(0),0);
function second(bit){c.br_begin(0,1);c.br_tick(16);c.br_tick(bit);return [c.br_get(5),c.br_get(24),c.br_get(25)];}
const withWave=second(16),opposed=second(32),braking=second(16|4);
assert(withWave[0]>opposed[0]&&withWave[1]===1&&opposed[1]===0);
assert(braking[0]<withWave[0]&&braking[2]===1);
c.br_begin(0,1);c.br_tick(16);
for(let i=1;i<11;i++)c.br_tick(0);assert.equal(c.br_get(4),1,'direction flips at the half-swing pivot');
const cases=[],commands=[];
const begin=(stage,trial)=>{c.br_begin(stage,Number(trial));commands.push('B '+stage+' '+Number(trial));cases.push(balanceVector(c));};
function tape(actions){for(const mask of actions){c.br_tick(mask);commands.push('T '+mask);cases.push(balanceVector(c));}}
begin(0,true);tape(short.tape);begin(0,true);tape(loss.tape);
for(let i=0;i<routes.length;i++){begin(i,false);tape(routes[i].tape);}
let seed=0xf01063;
for(let stage=0;stage<9;stage++){begin(stage,0);tape(Array.from({length:400},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>14)&63;}));}
const n=spawnSync(native,{encoding:'utf8',input:commands.join('\n')+'\n',maxBuffer:24e6});
assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trimEnd().split('\n'),cases);
console.log('PASS authentic trial: '+short.ticks+' ticks, score '+short.score+', qualifying arcs '+short.arcs+', '+short.brakes+' brake frames; native tip-over loss '+loss.ticks+' ticks.');
console.log('PASS all 9 independently tuned benches: '+routes.map(x=>x.ticks).join(', ')+' ticks; increasing goals and faster cadence.');
console.log('PASS '+cases.length+' C++/Wasm state snapshots; exact MIT notice/slice; no imports; native cadence, brakes and half-swing verified.');

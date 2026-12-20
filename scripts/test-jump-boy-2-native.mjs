import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {winJump,loseJump,snapshotJump} from './fixtures/jump-boy-2-tape.mjs';
const [native,wasmPath,upstream]=process.argv.slice(2),vendor='vendor/t-iwasaki-jump-boy-2/';
const md=JSON.parse(readFileSync(vendor+'UPSTREAM.json','utf8'));
const license=readFileSync(upstream+'/LICENSE');
function gitBlob(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
assert.equal(gitBlob(license),md.licenseBlob);assert.deepEqual(readFileSync(vendor+'COPYING.txt'),license);
assert.deepEqual(readFileSync('public/arcade/jump-boy-2/COPYING.txt'),license);
for(const [name,[file,blob,lo,hi]] of Object.entries(md.excerpts)){
 const raw=readFileSync(upstream+'/'+file);assert.equal(gitBlob(raw),blob);
 assert.equal(readFileSync(vendor+name,'utf8'),raw.toString().split('\n').slice(lo-1,hi).join('\n')+'\n');
}
const module=await WebAssembly.compile(readFileSync(wasmPath));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:c}=await WebAssembly.instantiate(module);
const mini=winJump(c,0,true),failure=loseJump(c);
console.log('Short real key recovery:',mini.ticks,'ticks,',mini.runs,'runes,',mini.bounces,'landings,',mini.shots,'shots,',mini.hits,'sentry hits.');
console.log('Genuine played fall in',failure.ticks,'ticks after',failure.bounces,'landings.');
const all=Array.from({length:8},(_,i)=>winJump(c,i));
console.log('Eight actual distinct rooms won with controller input:',all.map(t=>t.ticks).join(', '), 'ticks.');
c.jb_begin(0,1,0);for(let i=0;i<700&&c.jb_get(0)<2;i++)c.jb_tick(0);
assert.equal(c.jb_get(26),0,'idle does not count as active gameplay');assert.equal(c.jb_get(7),0,'idle must not collect the first rune');assert.notEqual(c.jb_get(0),2);
c.jb_begin(0,1,0);const original=snapshotJump(c).slice(30,46);
for(let i=0;i<120&&c.jb_get(18)===0&&c.jb_get(0)===0;i++)c.jb_tick(0);
assert(c.jb_get(18)>0,'the authored starting area supports a real first bounce');
const after=snapshotJump(c).slice(30,46),j=c.jb_get(19);
assert.equal(after[j],original[j]-1);assert(after.every((v,i)=>i===j||v===original[i]));
c.jb_begin(0,1,0);c.jb_tick(16);assert.equal(c.jb_get(21),1);c.jb_begin(0,1,0);c.jb_tick(32);assert.equal(c.jb_get(21),1);
const records=[],ticks=[];
function sample(op,a=0,b=0,d=0){
 records.push([op,a,b,d].join(' '));if(op==='s')c.jb_begin(a,b,d);else c.jb_tick(a);
 ticks.push(snapshotJump(c).join(',')+',');
}
for(const [i,r] of all.entries()){sample('s',i);r.masks.forEach(m=>sample('m',m));}
for(const r of [mini,failure]){sample('s',0,1);r.masks.forEach(m=>sample('m',m));}
let random=731261994;
for(let i=0;i<24;i++){sample('s',i%8,i%12===0?1:0,i);
 for(let k=0;k<220;k++){random=(Math.imul(random,1664525)+1013904223)>>>0;const m=[0,1,2,16,32,17,34][(random>>>21)%7];sample('m',m);}
}
const child=spawnSync(native,[],{input:records.join('\n')+'\n',encoding:'utf8',maxBuffer:18*1024*1024});
assert.equal(child.status,0,child.stderr);assert.deepEqual(child.stdout.trimEnd().split('\n'),ticks);
console.log(ticks.length,'native/WASM matching snapshots, exact MIT/excerpts verified, no imports.');

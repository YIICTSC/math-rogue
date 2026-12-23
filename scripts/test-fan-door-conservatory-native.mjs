import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFile,mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {routeOf,advance,keys,shortProof} from './fixtures/fan-door-conservatory.mjs';

const asset='public/arcade/fan-door-conservatory/core.wasm',b=await readFile(asset);
const mod=new WebAssembly.Module(b);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=new WebAssembly.Instance(mod).exports,view=()=>[...Array.from({length:11},(_,i)=>e.fd_get(i)),...Array.from({length:12},(_,i)=>e.fd_gate(Math.floor(i/6),i%6)),e.fd_score()].join(',');
const inputs=[],expected=[];
const begin=(i,s)=>{e.fd_begin(i,s);inputs.push('0 '+i+' '+s);expected.push(view());};
const one=k=>{e.fd_step(k);inputs.push('1 '+k+' 0');expected.push(view());};
const is=k=>e.fd_get(0)===k;
const apply=seq=>{for(const k of seq)one(keys.indexOf(k));};
const plans=[];
for(let i=0;i<9;i++){
 const p=routeOf(e,i);assert(p.plan.endsWith('B'));plans.push(p.plan);
 begin(i,0);apply(p.plan.slice(0,-1));assert(is(0),'not cleared without final delivery');assert.equal(e.fd_get(3),1<<((e.fd_get(2)-1)^1));one(6);
 assert(is(1),'both actual deliveries');assert.equal(e.fd_get(3),3);assert(e.fd_score()>0);
 begin(i,0);apply(' '.repeat(425));assert(is(0));apply(p.plan);assert(is(1));
}
begin(0,0);assert.equal(e.fd_cell(shortProof.freeDestination),1);apply(shortProof.rightHandStall);
assert.deepEqual([e.fd_get(4),e.fd_get(8),e.fd_get(9),e.fd_gate(0,2),e.fd_gate(0,3)],[1,4,shortProof.blockedCorner,2,2],'blocked corner, empty end');
apply(shortProof.extraStalls);assert(is(2),'genuine failure from three physical stalls, untimed');
begin(0,0);apply(shortProof.releaseAndSweep);assert.deepEqual([e.fd_get(6),e.fd_get(7),e.fd_get(3),e.fd_get(2),e.fd_gate(0,5)],[0,4,0,1,shortProof.reservedCorner]);
one(2);assert.equal(e.fd_get(1),shortProof.openingPad,'intermediate square reserved while sweeping');one(0);one(0);
assert.equal(e.fd_get(7),2);one(0);one(0);one(2);
assert.equal(e.fd_get(1),shortProof.reservedCorner,'same walk resumes after sweep completes');
begin(0,38);apply(' '.repeat(379));assert(is(0));one(0);assert(is(3));
begin(0,0);one(7);assert(is(3),'explicit host time-out');
let seed=0x3e2317;const rng=n=>((seed=Math.imul(1664525,seed)+1013904223)|0)>>>0;
for(let i=0;i<270;i++){begin(i%9,i%4?0:38);for(let j=0;j<110;j++)one((rng(1)>>>10)%8);}
const out=await mkdtemp(join(tmpdir(),'fan-core-'));
try{
 const cli=join(out,'native'),cc=spawnSync(process.env.CXX||'c++',['-std=c++17','-O2','vendor/learning-rogue-fan-door/native.cpp','-o',cli],{encoding:'utf8'});
 assert.equal(cc.status,0,cc.stderr);const n=spawnSync(cli,[],{encoding:'utf8',input:inputs.join('\n')+'\n',maxBuffer:16*1024*1024});
 assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trimEnd().split('\n'),expected);
 console.log('PASS all nine genuine routes / timeout and untimed, swept-only collision and moving reservation, native/WASM outputs='+expected.length);
 console.log('WASM bytes='+b.length+' SHA256='+createHash('sha256').update(b).digest('hex'));
 console.log('Route witnesses '+JSON.stringify(plans));
}finally{await rm(out,{recursive:true,force:true});}

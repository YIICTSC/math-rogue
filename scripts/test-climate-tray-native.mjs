import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {plans,routeSpecs} from './fixtures/climate-tray-lab.mjs';
const w=await fs.readFile('public/arcade/climate-tray-lab/climate-tray-lab.wasm');
assert.equal(createHash('sha256').update(w).digest('hex'),'9ae4f10db6cadcff17711c5a551757121747fe622266f98685d1f532ff0ce739');
const mod=new WebAssembly.Module(w);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=new WebAssembly.Instance(mod).exports,cmd=' LRUDABX',tile={'#':0,'.':1,S:1,h:2,c:3,'~':4,B:5,G:6},cmds=[0,-1,1,-13,13,0,0,0];
const get=(s,start,mask)=>Number(s>>BigInt(start)&BigInt(mask)), rows=[], expect=[];
function begin(a,b,c,d){rows.push('begin '+[a,b,c,d].join(' '));const s=e.climate_begin(a,b,c,d);expect.push(s.toString());return s;}
function step(s,c,h,t){rows.push('step '+[c,h,t].join(' '));const next=e.climate_step(s,c,h,t);expect.push(next.toString());return next;}
function score(s,n){rows.push('score '+n);const p=e.climate_score(s,n);expect.push(p.toString());return p;}
function play(level,str,phase,time=0){
 const m=routeSpecs[level],flat=m.rows.join('');let s=begin(flat.indexOf('S'),time,m.t,m.d);
 for(const k of str){const n=cmd.indexOf(k),p=get(s,0,127),t=(n===1&&p%13===0)||(n===2&&p%13===12)?'#':flat[p+cmds[n]];s=step(s,n,tile[flat[p]],tile[t??'#']);}
 assert.equal(get(s,17,3),phase,{level,phase}); const p=score(s,Math.max(0,level-1));assert.equal(p>0,phase===1);
}
for(let i=0;i<plans.length;i++){play(i,plans[i],1);play(i,plans[i].slice(0,-1),0);play(i,' '.repeat(850)+plans[i],1);}
play(0,'RRRR',2);play(0,' '.repeat(450),3,45);play(0,' '.repeat(449),0,45);play(0,'RAX',3);play(0,'B'+' '.repeat(600)+plans[0],1);
let rng=132;const rnd=n=>((rng=Math.imul(rng,1664525)+1013904223|0)>>>0)%n;
for(let i=0;i<190;i++){let s=begin(rnd(65),[0,45,60,120][i%4],rnd(4),rnd(4));for(let j=0;j<80;j++)s=step(s,rnd(8),rnd(7),rnd(7));score(s,i%8);}
const tmp=await fs.mkdtemp(path.join(tmpdir(),'climate-native-'));
try{
 const binary=path.join(tmp,'trace');
 const cc=spawnSync(process.env.CXX||'c++',['-std=c++17','-O2','vendor/learning-rogue-climate-tray-lab/native.cpp','-o',binary],{encoding:'utf8'});
 assert.equal(cc.status,0,cc.stderr);
 const out=spawnSync(binary,[],{input:rows.join('\n')+'\n',encoding:'utf8',maxBuffer:5e6});
 assert.equal(out.status,0,out.stderr);assert.deepEqual(out.stdout.trim().split('\n'),expect);
 console.log('PASS deterministic native CLI / Wasm, nine routed mystery trials, refusal without B, late Jikkuri, true damage loss:',expect.length,'outputs');
}finally{await fs.rm(tmp,{recursive:true,force:true});}

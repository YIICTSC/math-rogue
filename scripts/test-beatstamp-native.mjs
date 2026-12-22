import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const temp=await mkdtemp(join(tmpdir(),'beatstamp-native-'));
try{
 const build=(target,env={})=>spawnSync('sh',['scripts/build-beatstamp.sh',target],{encoding:'utf8',env:{...process.env,...env}});
 const exec=join(temp,'stamp-native'),b=build(exec,{STAMP_NATIVE:'1'});assert.equal(b.status,0,b.stderr);
 const bin=await readFile('public/arcade/beatstamp-workshop/core.wasm');
 const mod=await WebAssembly.compile(bin);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
 const w=(await WebAssembly.instantiate(mod)).exports,commands=[],expected=[];
 const read=()=>Array.from({length:23},(_,i)=>w.stamp_get(i));
 const start=(stage,short,host)=>{commands.push([1,stage,short,host]);w.stamp_begin(stage,short,host);expected.push(read());};
 const step=(e=0)=>{commands.push([0,e,0,0]);w.stamp_tick(e);const a=read();expected.push(a);return a;};
 const queue=()=>{const r=read();for(let i=0;i<r[11];i++)step(r[18+i]);assert.equal(read()[6],1);};
 const serialStart=new Set();
 for(let i=0;i<9;i++){
  start(i,+(i===8),1);const num=i===8?2:3,score=[];
  for(let j=0;j<num;j++){
   const raw=read();score.push(raw.slice(18,18+raw[11]).join(''));
   assert.equal(raw[3],j);queue();
   for(let k=0;k<raw[7]+Math.floor(raw[8]/2);k++)step();
   assert.equal(read()[16],1);assert.equal(read()[3],j,'the queue does not stamp itself');
   const now=step(16);assert.equal(now[3],j+1);assert.equal(now[0],j===num-1?1:0);
  }
  assert.ok(read()[14]>=num*100);const end=read();step(16);assert.deepEqual(read(),end);serialStart.add(score.join('|'));
 }
 assert.equal(serialStart.size,9);
 start(0,1,1);queue();step(16);assert.equal(read()[4],2);assert.equal(read()[3],0);
 queue();const last=read()[7]+read()[8]; for(let i=0;i<last;i++)step();
 assert.equal(read()[4],1);assert.equal(read()[3],0);assert.equal(read()[6],0);
 step(8);assert.equal(read()[0],2);assert.equal(read()[3],0);
 start(0,1,1);step(1);assert.equal(read()[2],1);step(32);assert.equal(read()[2],0);
 queue();step(32);assert.equal(read()[4],3);assert.equal(read()[2],0);assert.equal(read()[6],0);
 start(0,1,0);for(let i=0;i<361;i++)step();assert.equal(read()[0],3);
 start(0,1,1);for(let i=0;i<1800;i++)step();assert.equal(read()[0],0);assert.equal(read()[12],-1);
 queue();for(let i=0;i<23;i++)step();step(16);assert.equal(read()[3],1);
 let s=634273;
 for(let j=0;j<64;j++){start(j%8,+(j%3===0),+(j%2===0));for(let i=0;i<316;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;step(s>>>26);}}
 const n=spawnSync(exec,{input:commands.map(c=>c.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
 assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trim().split('\n').map(l=>l.split(',').map(Number)),expected);
 console.log('Beatstamp native/WASM identical for '+expected.length+' snapshots; 8 full and 1 trial, early/missed/wrong input, undo, timeout and late timerless clear evidence; '+bin.length+' bytes; no imports.');
}finally{await rm(temp,{recursive:true,force:true});}

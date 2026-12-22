import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp,readFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const winRoutes=["0022022200000000000000002000000000000","0022000000000000000200000002320000000000000012022023302022000000000000","000002202202230000001000002200003200111111032000000000002002030000000000","000000000000012202212200000000000222203000000000001120200020200000","00000000000000002320000000300000220220000220220000000000120200000000000000002320220","1022022000022022230000012022022022000000000003000000000000002300","000002202200000000102202200000030002200112200010120202202200000000100000000000000202000","000002202202200002202223202202202202302202202202202202200002201200000000002200000000000000000000","00202000020220000220000000000"];
if(process.argv[1]?.endsWith('test-pulse-rail-native.mjs')){
 const temp=await mkdtemp(join(tmpdir(),'rush-pulse-'));
 try {
  const out=join(temp,'pocket-native');
  const built=spawnSync('sh',['scripts/build-pulse-rail-observatory.sh',out],{encoding:'utf8',env:{...process.env,PULSE_NATIVE:'1'}});
  assert.equal(built.status,0,built.stderr);
  const bin=await readFile('public/arcade/pulse-rail-observatory/core.wasm');
  const module=await WebAssembly.compile(bin);assert.deepEqual(WebAssembly.Module.imports(module),[]);
  const w=(await WebAssembly.instantiate(module)).exports,commands=[],expected=[];
  const read=()=>Array.from({length:21},(_,i)=>w.pulse_get(i));
  const start=(stage,short,host)=>{commands.push([1,stage,short,host]);w.pulse_begin(stage,short,host);expected.push(read());};
  const step=(e=0)=>{commands.push([0,e,0,0]);w.pulse_tick(e);const a=read();expected.push(a);return a;};
  for(let i=0;i<9;i++){
   start(i,+(i===8),1);
   const path=winRoutes[i];for(const c of path)step(Number(c)*16);
   const a=read();assert.equal(a[0],1,'route '+i);assert.equal(a[7],i===8?2:3);assert.ok(a[20]>0&&a[14]>0);
   const stop=a[1];step();assert.equal(read()[1],stop);
  }
  start(0,1,1);for(let i=0;i<20;i++)step();assert.equal(read()[0],0);assert.equal(read()[7],1);
  start(0,1,1);let end;for(let i=0;i<1000&&!read()[0];i++)end=step();assert.equal(end[0],2);assert.equal(end[11],0);
  function stayAtCharger(){const a=read();step(a[2]>=20?1:a[2]<=10?2:0);}
  start(0,1,0);for(let i=0;i<1349;i++)stayAtCharger();assert.equal(read()[0],0);assert.equal(read()[12],1);step();assert.equal(read()[0],3);
  start(0,1,1);for(let i=0;i<1500;i++)stayAtCharger();assert.equal(read()[0],0);assert.equal(read()[12],-1);
  start(0,1,1);assert.equal(step(16)[4],-1);assert.equal(step(32)[3],1);
  start(0,1,1);step(8);step();assert.ok(step()[5]<73,'same-track sentinel pursues an uncharged car');
  start(0,1,1);for(let i=0;i<4;i++)step();assert.ok(read()[8]>0);
  step(8);assert.ok(step()[5]>73,'same-track sentinel retreats from the charged car');
  start(0,1,1);for(let i=0;i<24;i++)step(8);assert.equal(read()[7],0,'an uncharged crossing cannot survey any gate');
  assert.equal(read()[20],0,'passing a charger on the other track does not charge');
  let s=709342;
  for(let j=0;j<48;j++){start(j%8,+(j%3===0),+(j%2===0));for(let i=0;i<246;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;step(s>>>26);}}
  const n=spawnSync(out,{input:commands.map(c=>c.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
  assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trim().split('\n').map(l=>l.split(',').map(Number)),expected);
  console.log('Pulse Rail native/WASM identical for '+expected.length+' snapshots; 9 genuine victories, idle collision loss, deadline, untimed survival, A/B, terminal-state freeze; '+bin.length+' bytes, no imports');
 } finally {await rm(temp,{recursive:true,force:true});}
}

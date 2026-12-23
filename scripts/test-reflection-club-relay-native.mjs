import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {relayFields,relayPlan} from './fixtures/reflection-club-relay-rush-driver.mjs';
const tmp=await mkdtemp(join(tmpdir(),'reflection-relay-'));
const tool='scripts/build-reflection-club-relay.sh';
try {
 const native=join(tmp,'native'),binary=join(tmp,'core.wasm');
 execFileSync('sh',[tool,native],{env:{...process.env,RELAY_NATIVE:'1'}});
 execFileSync('sh',[tool,binary],{env:{...process.env,RELAY_NATIVE:'0'}});
 const bytes=await readFile(binary);
 assert.deepEqual(bytes,await readFile('public/arcade/reflection-club-relay/core.wasm'),'the shipped core is byte reproducible');
 const wasm=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(wasm),[]);
 const {exports:c}=await WebAssembly.instantiate(wasm),input=[],reference=[];
 const snapshot=()=>Object.fromEntries(relayFields.map((key,i)=>[key,c.relay_get(i)]));
 function start(stage,untimed){
  input.push('0 '+stage+' '+untimed);c.relay_begin(stage,untimed);
 }
 function step(keys=0,cut=0){
  input.push('1 '+keys+' '+cut);const phase=c.relay_tick(keys,cut),r=snapshot();
  assert.equal(phase,r.phase);reference.push(relayFields.map(k=>r[k]).join(','));
  return r;
 }
 for(let stage=0;stage<9;stage++)for(const untimed of [0,1]){
  start(stage,untimed);
  if(untimed)for(let t=0;t<1900;t++)assert.equal(step(0,1).phase,0);
  let last=snapshot(),gates=0,previousSpeed=0,r=last;
  for(let t=0;t<680&&!r.phase;t++){
   last=r;r=step(relayPlan(last));
   if(r.serial!==last.serial&&r.event===3)gates++;
   if(r.serial!==last.serial&&r.event===2){
    assert(Math.abs(r.vx)>previousSpeed);previousSpeed=Math.abs(r.vx);
   }
  }
  assert.equal(r.phase,1);assert.equal(r.goal,gates);assert.equal(r.chain,gates);assert.equal(r.contacts,gates+1);
  assert.equal(r.life,stage===8?2:3);assert(r.score>0);assert.deepEqual(step(63),r);
  if(stage===8)assert.equal(r.score,188);
  if(stage===0)assert.equal(r.score,201);
 }
 start(8,0);
 for(let p=0;p<2;p++){step(16);for(let t=0;t<70;t++)step(1);}
 assert.equal(snapshot().phase,2);assert.equal(snapshot().score,0);
 start(8,0);
 let pending;
 for(let t=0;t<320;t++){const r=step(relayPlan(snapshot()));if(r.passed&&r.chain===2){pending=r;break;}}
 assert(pending&&pending.phase===0&&pending.score===0);
 for(let t=0;t<100;t++){const r=step(relayPlan(snapshot(),false));if(r.event===5)break;}
 assert.equal(snapshot().life,1);assert.equal(snapshot().ready,1);assert.equal(snapshot().chain,0);
 start(8,0);step(16);for(let t=0;t<10;t++)step(1|4|16);
 for(let t=0;t<30;t++){const r=step(1|16);if(r.event===2)break;}
 assert(snapshot().vy>0);
 let reflected=false;
 for(let t=0;t<100;t++){const r=step(16);if(r.vy<0)reflected=true;if(r.event===4)break;}
 assert(reflected);assert.equal(snapshot().event,4);assert.equal(snapshot().score,0);
 start(8,0);assert.equal(step(0,1).phase,3);
 start(8,1);for(let i=0;i<5000;i++)assert.equal(step(0,1).phase,0);assert.equal(snapshot().ready,1);
 let rng=0x591bb;
 for(let i=0;i<32;i++){start(i%9,i%2);for(let t=0;t<301;t++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step(rng>>>26);}}
 const actual=execFileSync(native,{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:48*1024*1024}).trimEnd().split('\n');
 assert.equal(actual.length,reference.length);
 for(let i=0;i<actual.length;i++)assert.equal(actual[i],reference[i],'native/WASM input frame '+i);
 console.log('PASS Reflection Club 8 full courts + short, true rebounds/misses/gate witness, time/untimed and '+actual.length+' exact C++/WASM transitions');
}finally{await rm(tmp,{force:true,recursive:true});}

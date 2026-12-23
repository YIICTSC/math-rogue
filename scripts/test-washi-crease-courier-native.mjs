import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {washiPlan,washiFields,edgeEnds,hasSeam} from './fixtures/washi-crease-courier-rush-driver.mjs';

const tmp=await mkdtemp(join(tmpdir(),'washi-core-'));
try{
 const tool='scripts/build-washi-crease-courier.sh',wasm=join(tmp,'core.wasm'),native=join(tmp,'washi-native');
 execFileSync('sh',[tool,native],{env:{...process.env,WASHI_NATIVE:'1'}});
 execFileSync('sh',[tool,wasm],{env:{...process.env,WASHI_NATIVE:'0'}});
 const bytes=await readFile(wasm);assert.deepEqual(bytes,await readFile('public/arcade/washi-crease-courier/core.wasm'),'released WASM reproducible');
 const m=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(m),[]);
 const {exports:e}=await WebAssembly.instantiate(m),inputs=[],expected=[];
 const s=()=>Object.fromEntries(washiFields.map((k,i)=>[k,e.washi_get(i)]));
 const grid=()=>Array.from({length:48},(_,i)=>e.washi_get(i+32));
 const start=(l,u)=>{inputs.push('0 '+l+' '+u);e.washi_begin(l,u);};
 const tick=(key=0,time=0)=>{inputs.push('1 '+key+' '+time);const result=e.washi_tick(key,time),p=s();assert.equal(result,p.phase);expected.push(washiFields.map(k=>p[k]).join(','));return p;};
 const press=(key)=>{const x=tick(key);tick();return x;};
 const plans=[];
 for(let l=0;l<=8;l++)for(let u=0;u<=1;u++){
  start(l,u);
  if(u)for(let t=0;t<2610;t++)assert.equal(tick(0,1).phase,0);
  const route=washiPlan(s(),grid());
  for(const {d,fold} of route){if(Boolean(s().fold)!==fold)press(16);press(d);}
  const r=s();assert.equal(r.phase,1,JSON.stringify(r));assert.equal(r.stamp,2);assert.equal(r.used,2);
  assert.equal(r.finish,r.pos);assert.equal(hasSeam([r.low,r.mid,r.high],r.first),1);assert.equal(hasSeam([r.low,r.mid,r.high],r.second),1);
  if(!u)plans.push([l,route.length,r.score]);
 }
 start(8,0);
 press(2);assert.equal(s().pos,1);press(1);assert.equal(s().pos,0,'ordinary uncreased edge is reusable');press(2);press(2);
 press(16);press(2);assert.equal(s().stamp,1);assert.equal(s().pos,3);
 press(16);press(1);assert.equal(s().pos,3,'crease blocks folded edge, even with press off');assert.equal(s().event,5);
 assert.equal(s().phase,0);
 start(8,0);press(16);press(2);press(2);assert.equal(s().phase,2);assert.equal(s().reason,2);assert.equal(s().score,0);
 start(8,0);
 for(const d of [2,2,2,2,2,8,8])press(d);
 assert.equal(s().pos,21);assert.deepEqual(edgeEnds(s().second),[21,22]);press(16);press(2);
 assert.equal(s().phase,2);assert.equal(s().reason,1);assert.equal(s().stamp,0);
 start(8,0);for(let i=0;i<7;i++)press(2);for(let i=0;i<4;i++)press(8);
 assert.equal(s().pos,s().finish);assert.equal(s().phase,0,'mailbox does not win without ordered stamps');
 assert.equal(tick(0,1).phase,3);
 let rv=0x145a3c;for(let k=0;k<32;k++){start(k%9,k%2);for(let n=0;n<256;n++){rv=(Math.imul(rv,1664525)+1013904223)>>>0;tick(rv>>>26,0);}}
 const got=execFileSync(native,{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024}).trim().split('\n');assert.equal(got.length,expected.length);
 for(let i=0;i<got.length;i++)assert.equal(got[i],expected[i],'native/WASM transition '+i);
 console.log('PASS '+got.length+' native/WASM transitions, 9 authored solving routes, 43.5s untimed, 2 wrong folds lose, true crease obstruction/wrong stamp/no-mailbox shortcut.');
 console.log(plans);
}finally{await rm(tmp,{recursive:true,force:true});}

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {shaftTrial} from './fixtures/downdraft-shaft-inputs.mjs';
import {microOpen,microRelease,microPrepareSecond} from './fixtures/microtd-garden-trial.mjs';
const [out,baseline='public/arcade']=process.argv.slice(2);
if(!out)throw new Error('Pass a flat build directory & optional pristine arcade directory');
const open=async p=>(await WebAssembly.instantiate(await readFile(p))).instance.exports;
const trials=[
 ['rift-glowlane','rv','get',27,(w,m)=>w.rv_begin(0,m),(w,k)=>w.rv_tick(k)],
 ['sirene-tide-lantern','si','get',28,(w,m)=>w.si_begin(0,m),(w,k)=>w.si_tick(k)],
 ['microtd-garden-lab','mt','read',31,(w,m)=>w.mt_reset(0,0,m),(w,k)=>{w.mt_input(k);w.mt_clock(17);}],
 ['downdraft-shaft','dd','read',26,(w,m)=>w.dd_reset(0,0,m),(w,k)=>{w.dd_input(k);w.dd_clock(17);}],
 ['lagunita-lakeshore','lag','read',31,(w,m)=>w.lag_reset(0,m),(w,k)=>w.lag_tick(k)],
 ['tackle-box-pilot','tackle','read',26,(w,m)=>w.tackle_reset(1,0,m,29),(w,k)=>w.tackle_tick(k)],
 ['dazzle-glasswind','daz','read',33,(w,m)=>w.daz_reset(0,m),(w,k)=>w.daz_tick(k)],
 ['star-peg-solitaire','peg','read',65,(w,m)=>w.peg_reset(0,m),(w,k)=>w.peg_tick(k)],
];
const failed=[];
for(const [id,abi,type,fields,start,step] of trials){try{
 const old=await open(join(baseline,id,'core.wasm')),w=await open(join(out,id+'.wasm')),getter=abi+'_'+type,r=w[getter];
 assert.deepEqual(Object.keys(w).sort(),Object.keys(old).sort());
 const tick=(key=0,n=1)=>{for(let k=0;k<n;++k)step(w,key);};
 const tap=key=>{tick(key);tick();};
 for(const m of [0,1])for(const tape of [i=>0,i=>[0,16,4,8,2,1,32,18,0][Math.floor(i/11)%9]]){
  start(w,m);start(old,m);
  for(let i=0;i<2100;++i){
   step(w,tape(i));step(old,tape(i));
   for(let f=0;f<fields;++f)assert.equal(r(f),old[getter](f),id+' baseline '+m+' frame '+i+' field '+f);
  }
 }
 start(w,2);
 switch(abi){
 case 'rv': tick(0,700);assert.equal(r(0),0);assert.equal(r(21),0);const xy=[r(2),r(3)];tick(4,10);assert.notDeepEqual([r(2),r(3)],xy);tap(16);assert.equal(r(9),1);break;
 case 'si': tick(16,600);assert.equal(r(0),0);assert.ok(r(4)>0);tick(48,75);tick(16,1);assert.equal(r(8),1);break;
 case 'mt':
  tick(0,1700);assert.equal(r(0),1);assert.ok(r(17)>26000);
  for(const k of microOpen)tap(k);
  assert.equal(r(13),2);
  for(const k of microRelease)tap(k);
  for(let i=0;i<1100&&r(0)===3;++i)tick();
  assert.equal(r(0),1);
  for(const k of microPrepareSecond)tap(k);
  for(const k of microRelease)tap(k);
  for(let i=0;i<1500&&r(0)===3;++i)tick();
  assert.equal(r(0),4);assert.ok(r(16)>=10);
  break;
 case 'dd':
  for(const k of shaftTrial){w.dd_input(k);w.dd_clock(100);}
  assert.equal(r(0),2);assert.ok(r(12)>=2);
  start(w,2);for(let i=0;i<420&&r(0)===1;++i)w.dd_clock(100);
  assert.equal(r(15),0);
  if(r(0)===1)assert.ok(r(10)>28000);
  else {assert.equal(r(0),3);assert.equal(r(11),0);}
  break;
 case 'lag':
  tick(0,900);assert.equal(r(0),2);assert.equal(r(14),0);assert.equal(r(15),0);
  for(let i=0;i<10&&r(5)!==1;i++){while(r(10)>0)tap(32);tick(0,14);tap(8);}
  assert.equal(r(5),1);
  for(let i=0;i<20&&r(26)!==0;i++){while(r(10)>0)tap(32);if(r(26)===2)tick(0,8);else tap(2);}
  assert.equal(r(26),0);const cash=r(6);tap(16);assert.equal(r(15),1);assert.ok(r(6)<cash);
  break;
 case 'tackle':
  tick(0,1380);assert.equal(r(0),1);
  tap(16);
  for(let i=0;i<400&&r(0)!==4;++i)tick();
  assert.equal(r(0),4);
  for(let i=0;i<31&&r(0)===4;++i)tap(16);
  assert.equal(r(0),5);
  break;
 case 'daz':
  tick(0,1320);assert.equal(r(0),2);assert.equal(r(12),0);
  for(const [k,n] of [[2,4],[18,4],[2,20],[18,8],[2,28],[18,8],[2,32]])tick(k,n);
  assert.equal(r(0),4);assert.equal(r(15),1);
  start(w,2);tick(2,180);assert.equal(r(0),5,'ordinary pit is still a loss');
  break;
 case 'peg':
  tick(0,1800);assert.equal(r(0),2);assert.equal(r(9),0);
  for(const k of [4,16,8,8,16,8,16,4,4,16])tap(k);
  assert.equal(r(0),3);assert.equal(r(4),1);
  break;
 }
 console.log(id+': unchanged default snapshots and optional mode native route passed');
}catch(error){failed.push(id);console.error(id,error.stack);}
}
assert.deepEqual(failed,[]);

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
const [out, baseline='public/arcade']=process.argv.slice(2);
if(!out)throw new Error('Pass rebuilt flat WASM directory and optional original public/arcade directory');
const instance=async p=>(await WebAssembly.instantiate(await readFile(p))).instance.exports;
const tests=[
 ['buck-clockwork','buck',22],
 ['farkle-classroom-dice','dk',23,1080],
 ['rain-garden-relay','rain',25,750],
 ['clockwork-arc-lab','arc',27,660],
 ['letterpress-paths','lp',32,840],
 ['satellite-relay','rl',24,750],
 ['catacomb-archive','ca',23,780],
];
for(const [id,abi,fields,limit] of tests){
 const old=await instance(join(baseline,id,'core.wasm'));
 const w=await instance(join(out,id+'.wasm'));
 assert.deepEqual(Object.keys(w).sort(),Object.keys(old).sort(),id+' exported interface');
 const starts=(m,mode)=>abi==='buck'?m.buck_reset(0,2,mode):m[abi+'_begin'](0,mode);
 const steps=(m,k)=>{if(abi==='buck'){m.buck_shown();m.buck_input(k);m.buck_clock(90);}else m[abi+'_tick'](k);};
 const getter=abi+(abi==='buck'?'_read':'_get'), read=i=>w[getter](i);
 const tick=(mask=0,count=1)=>{for(let i=0;i<count;++i)steps(w,mask);};
 const tap=mask=>{tick(mask);tick();};
 for(const mode of [0,1])for(const tape of [i=>0,i=>[0,1,2,4,8,16,32,6,24,40][Math.floor(i/11)%10]]){
  starts(w,mode);starts(old,mode);
  for(let i=0;i<1300;++i){
   steps(w,tape(i));steps(old,tape(i));
   for(let j=0;j<fields;++j)assert.equal(read(j),old[getter](j),id+' mode '+mode+' at '+i+'/'+j);
  }
 }
 starts(w,2);
 if(abi==='buck'){
  for(let i=0;i<8;++i){while(read(0)===1)w.buck_clock(1000);w.buck_shown();w.buck_input(read(4));w.buck_input(0);}
  assert.equal(read(0),3);assert.equal(read(8),8);
  starts(w,2);
  for(let i=0;i<3;++i){while(read(0)===1)w.buck_clock(1000);w.buck_shown();w.buck_input(read(4)===1?2:1);w.buck_input(0);}
  assert.equal(read(0),4);assert.equal(read(9),3);
 }else{
  tick(0,limit+60);
  assert.equal(read(0),abi==='dk'?1:0,id+' can still play past old deadline');
  if(abi==='dk'){
   assert.equal(read(14),0);tap(16);assert.ok(read(7)>0);assert.ok(read(9)>0);
  }else if(abi==='rain'){
   assert.equal(read(17),0);
   for(let i=0;i<650&&read(0)===0;++i){
    const t=read(1), x=read(2);
    let k=0;
    if(read(3)>0){
     const target=read(5)<read(7)?0:5;
     if(t%2===0)k=x===target?16:x<target?2:1;
    }else{
     let age=-1, lane=-1;
     for(let j=0;j<3;++j){const a=w.rain_drop(j,1);if(a>age){age=a;lane=w.rain_drop(j,0);}}
     if(t%2===0&&lane>=0&&lane!==x)k=x<lane?2:1;
    }
    tick(k);
   }
   assert.equal(read(0),1);assert.equal(read(12),2);
  }else if(abi==='arc'){
   assert.equal(read(23),0);tap(16);assert.equal(read(16),1);assert.ok(read(5)>0);
  }else if(abi==='lp'){
   assert.equal(read(27),0);tap(16);assert.equal(read(10),1);assert.equal(read(23),1);
  }else if(abi==='rl'){
   assert.equal(read(21),0);tap(32);assert.equal(read(14),1);assert.equal(read(0),0);
  }else if(abi==='ca'){
   assert.equal(read(22),0);tap(32);assert.equal(read(17),1);tap(32);
   tap(2);tap(8);assert.ok(read(4)>0);assert.equal(read(0),0);
  }
 }
 console.log(id+': baseline mode 0/1 parity; untimed path controls passed');
}

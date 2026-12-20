import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [nativePath,wasmPath]=process.argv.slice(2);
const module=await WebAssembly.compile(await readFile(wasmPath));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const w=(await WebAssembly.instantiate(module)).exports, commands=[], observations=[];
const look=()=>Array.from({length:22},(_,i)=>w.gl_get(i));
const record=(op,a=0,b=0)=>{
  commands.push(op+' '+a+' '+b);
  if(op===0)w.gl_start(a,b);else if(op===1)w.gl_tick(a);else w.gl_release();
  const state=look();observations.push(state.join(' '));return state;
};
const tick=n=>record(1,n);
const aim=()=>{
 let s=look();for(let n=0;n<17&&s[4]!==s[10];n++){
  const delta=(s[10]-s[4]+16)&15;
  tick(delta<=8?2:1);s=tick(0);
 }
 assert.equal(s[4],s[10]);return s;
};
const pilot=(count)=>{
 let s=look();
 for(let k=0;k<count;k++){
  s=aim();const prev=s[6],errors=s[12];
  for(let t=0;t<110&&s[6]===prev&&!s[0];t++){
   const y=s[3],target=s[9];const trim=y>target+2?4:y<target-2?8:0;
   s=tick(32|trim);
  }
  assert.equal(s[6],prev+1,'each correctly aligned crossing counts once: '+s);
  assert.equal(s[12],errors,'no wrong alignments on known route');
 }
 return s;
};
for(let n=0;n<8;n++){
 const start=record(0,n,0);const end=pilot(start[7]);
 assert.equal(end[0],1,'full route '+n);assert(end[13]>300);
 assert.equal(end[18],0);assert.equal(end[19],0);
}
let s=record(0,0,1);
assert.equal(s[4],0);assert.equal(s[10],15);
tick(16);tick(0);tick(16);for(let i=0;i<6;i++)s=tick(0);
assert.equal(s[4],8);assert.equal(s[15],8);assert.equal(s[14],0);assert.equal(s[6],0);
record(0,0,1);s=pilot(2);assert.equal(s[0],1);assert(s[13]>250);
record(0,0,1);s=pilot(1);for(let i=s[1];i<750;i++)s=tick(0);
assert.equal(s[0],3);assert.equal(s[6],1);assert.equal(s[1],750);
record(0,0,1);for(let i=0;i<750;i++)s=tick(0);
assert.equal(s[0],3);assert.equal(s[6],0);assert.equal(s[14],0);
s=record(0,0,1);for(let i=0;i<200&&s[12]===0;i++)s=tick(32);
assert.equal(s[12],1);assert.equal(s[6],0);assert.equal(s[16],5);
record(0,0,1);s=aim();for(let i=0;i<200&&s[12]!==1;i++)s=tick(32|8);
assert.equal(s[12],1);assert.equal(s[6],0);assert.equal(s[16],6,'correct angle but wrong height is not accepted');
record(0,0,1);for(let i=0;i<730&&!look()[0];i++)s=tick(32);
assert.equal(s[0],2);assert.equal(s[12],4);assert.equal(s[6],0);
for(let route=0;route<8;route++){
 record(0,route,route%2);
 let x=((route+1)*13709)>>>0;
 for(let i=0;i<900;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;if(i%37===0)record(2);tick(x>>>26);}
}
const native=spawnSync(nativePath,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(native.status,0,native.stderr);
assert.deepEqual(native.stdout.trimEnd().split('\n'),observations);
console.log('PASS 8 original full courses, 2-ring trial, queued-turn and angle/elevation/idle negatives, full and trial deadlines, '+observations.length+' exact native/WASM snapshots');

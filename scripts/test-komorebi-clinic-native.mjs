import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [path,bin]=process.argv.slice(2),bytes=await readFile(path);
const {instance:{exports:e}}=await WebAssembly.instantiate(bytes);
const g=e.clinic_get;
const input=[],samples=[];
function op(mode,a=0,b=0){
 const signal=mode===0?(e.clinic_begin(a,b),0):mode===1?e.clinic_step(a,b):(e.clinic_end(),0);
 input.push(mode+' '+a+' '+b);samples.push([signal,...Array.from({length:36},(_,i)=>g(i))].join(' '));
 return signal;
}
function step(held=0,edge=0,reps=1){let ret=0;for(let i=0;i<reps;++i)ret=op(1,held,i?0:edge);return ret;}
function move(x){let i=0;while(Math.abs(g(3)-x)>1&&i++<70)step(x>g(3)?2:1);assert(i<70);}
function select(k){while(g(4)!==k)step(0,8);}
function care(k,expect){select(k);step();const before=g(13),count=g(5+k);
 assert.equal(step(16,16,15),0,'no repetitive auto-use after completion');
 if(expect==='right'){assert.equal(g(13),before+1);assert.equal(g(5+k),count-1);}
 if(expect==='wrong'){assert.equal(g(13),before);assert.equal(g(5+k),count-1);}
 if(expect==='empty'){assert.equal(g(13),before);assert.equal(g(5+k),count);}
 step();
}
let guests=0,refilled=0;
for(let room=0;room<=8;++room){
 op(0,room,room?0:690);
 assert.equal(g(3),7);assert.equal(g(0),0);assert.equal(g(15),room?g(15):2);
 assert.equal(step(16,16,40),0);assert.equal(g(13),0);step();
 for(let i=0;i<g(15);++i){
  const field=20+i*4,seat=g(field),need=g(field+2);
  if(!g(5+need)){
   move(7);const ref=g(8);assert.equal(step(0,32),7);assert.equal(g(8),ref-1);++refilled;
  }
  move(seat);assert.equal(g(12),i);
  if(i===0){
   select(need);step(16,16,5);assert(g(10)>0);step();assert.equal(g(10),0);assert.equal(g(13),0);
  }
  care(need,'right');assert.equal(g(0),0);
  assert.equal(g(field+3),1,'care appends a genuine walk, not a verdict');++guests;
 }
 while(g(0)===0)step();
 assert.equal(g(0),1);assert.equal(g(14),g(15));assert(g(16)>300);
}
assert.equal(guests,31);assert(refilled>=4);
for(const room of [0,1]){
 op(0,room,0);const seat=g(20),need=g(22);
 move(seat);const failure1=(need+1)%3,failure2=(need+2)%3;
 care(failure1,'wrong');assert.equal(g(9),1);assert.equal(g(18),5);
 care(failure1,'empty');assert.equal(g(9),1);assert.equal(g(18),6);assert.equal(g(19),1);
 assert.equal(step(0,32),6);assert.equal(g(19),3);
 care(failure2,'wrong');assert.equal(g(9),2);
 move(7);assert.equal(step(0,32),7);move(seat);
 select(failure1);step(16,16,12);assert.equal(g(9),3);assert.equal(g(0),3);assert.equal(g(13),0);assert.equal(g(16),0);
}
op(0,0,60);step(0,64);step(2,0,70);assert.equal(g(1),0);assert.equal(g(3),7);step(0,64);step(0,0,60);assert.equal(g(0),2);
op(0,0,0);step(0,0,1490);assert.equal(g(2),-1);assert.equal(g(0),0);op(2);assert.equal(g(0),2);
let rng=198711;
for(let block=0;block<95;++block){
 op(0,block%9,block%3?0:690);
 for(let i=0;i<310;++i){rng=(Math.imul(rng,1664525)+1013904223)>>>0;
 const held=[0,0,1,2,0,16,16,16,17,18][rng%10],edge=[0,0,0,0,0,4,8,32,16,64][(rng>>>26)%10];
 step(held,edge);}
}
const result=spawnSync(bin,{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:18_000_000});assert.equal(result.status,0,result.stderr);const native=result.stdout.trim().split('\n');
assert.equal(native.length,samples.length);
for(let i=0;i<native.length;++i)assert.equal(native[i],samples[i],'native state '+i);
console.log(`Komorebi Clinic ${samples.length} exact native/WASM states, ${guests} actual recovered guests, ${refilled} full shifts resupplied; SHA256 ${createHash('sha256').update(bytes).digest('hex')}`);

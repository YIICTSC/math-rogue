import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lunarInput} from './fixtures/ardubuggy-lunar-relay-route.mjs';
const bytes=await readFile(process.argv[2]??'public/arcade/ardubuggy-lunar-relay/core.wasm'),m=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(m),[]);const {ab_reset:reset,ab_tick:tick,ab_read:r}=new WebAssembly.Instance(m).exports;
const route=()=>Array.from({length:r(24)},(_,i)=>[r(40+i*3),r(41+i*3),r(42+i*3)]);
function play(full,stage=0){
 reset(full?8:1,full?0:1,full?0:1);
 if(full){
  tick(16);tick(0);for(let i=0;i<stage;i++){tick(2);tick(0);}
  assert.equal(r(2),stage);tick(16);tick(0);
 }
 assert.equal(r(0),2);assert.equal(r(14),0);assert.equal(r(1),stage);
 const feature=route().map(row=>row.slice(0,2).join(':')).join('|');
 let total=0;
 while(r(0)===2&&total<1320){
  const mask=lunarInput({at:r(4),x:r(6),speed:r(7),lift:r(8),marks:route()});
  if(mask&48&&total%3===0)tick(mask&~48);else tick(mask);
  total++;
 }
 assert.equal(r(0),4,'race survey must clear: '+JSON.stringify({stage,full,distance:r(4),quota:r(18),samples:r(11),need:r(19),jump:r(12),damage:r(13),ticks:total}));
 assert(r(11)>=r(18)&&r(12)>=r(19));assert.equal(r(14),1);assert.equal(r(13),0);
 return {total,feature,points:r(16)};
}
assert.equal(new Set([...Array.from({length:8},(_,i)=>play(true,i)),play(false)].map(result=>result.feature)).size,9);
reset(1,1,1);
let x=3;
for(let i=1;i<=220;i++){
 const right=i<=110||i%29<9,left=i>145&&i%13<9;tick((right?2:0)|(left?1:0));
 if(right&&i%4===0&&x<50)x++;
 if(!right&&i%15===0&&x>3)x--;
 if(left&&i%5===0&&x>3)x--;
 assert.equal(r(6),x);assert.equal(r(7),Math.min(9,(x/3|0)+1));
}
assert.equal(r(14),0);
reset(1,1,1);for(let i=0;i<100;i++)tick(32);assert.equal(r(10),1,'held B never creates another hop');
tick(0);tick(32);assert.equal(r(10),2);assert.equal(r(14),0,'a dry hop does not qualify');
tick(16);assert.equal(r(15),1);assert.equal(r(14),0,'an empty scan does not qualify');
reset(1,1,1);
while(r(0)===2)tick(0);
assert.equal(r(0),5,'untouched native survey fails and cannot unlock');assert.equal(r(14),0);
assert.equal(r(13),2);assert.equal(r(11),0);assert.equal(r(12),0);
reset(1,0,0);tick(16);tick(0);tick(16);tick(0);
while(r(0)===2&&r(5)<1300){
 const input=lunarInput({at:r(4),x:r(6),speed:r(7),lift:r(8),marks:route()});tick(r(5)%3===0?input&~48:input);
}
assert.equal(r(0),4);assert.equal(r(3),2,'completion unlocks only the next full route');
console.log('PASS ArduBuggy nine original tracks, speed/brake oracle, held B one edge, no-input and blank-action rejection, full progression');

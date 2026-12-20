import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const raw=await readFile(process.argv[2]||'public/arcade/bangi-star-seeds/core.wasm');
const {module,instance}=await WebAssembly.instantiate(raw);
assert.equal(WebAssembly.Module.imports(module).length,0);
const {bg_reset:reset,bg_command:press,bg_step:step,bg_read:r}=instance.exports;
const ticks=(n)=>{for(let i=0;i<n;i++)step();};
const lane=(row)=>Array.from({length:6},(_,i)=>r(30+row*6+i));
const solve=(snapshot)=>{
 let moves=0;
 while(r(0)===2){
  assert(moves++<5);
  const [l,h,a,b,c,flip]=lane(r(4)), slots=[a,b,c],choices=slots.map((x,i)=>[x,i]).filter(([x])=>l<x&&x<h&&Math.abs((x-l)-(h-x))<=1);
  assert.equal(choices.length,1,JSON.stringify(lane(r(4))));const idx=choices[0][1];
  for(let j=0;j<3&&r(5)!==idx;j++)press(2);
  if(r(6)!==flip)press(32);
  const before=r(8);press(16);const center=slots[idx]*4;
  assert.equal(r(17),center);assert.equal(r(18),center);assert.equal(r(16),1);
  ticks(2);snapshot.push([r(1),r(4),r(17),r(18),r(21)]);assert.equal(r(17),center-2);assert.equal(r(18),center+2);
  ticks(64);assert.notEqual(r(8),before);assert.equal(r(9),1);assert.equal(r(13),0);
 }
 assert.equal(r(0),4);
};
reset(1,1);const traceT=[];
assert.equal(r(0),2);assert.equal(r(22),2);const trialA=lane(0);
ticks(780);assert.equal(r(9),0);assert.equal(r(12),0);
press(1);press(32);assert.equal(r(9),0);assert.equal(r(12),0);
press(16);ticks(7);press(64);const k=r(21);ticks(35);assert.equal(r(0),3);assert.equal(r(21),k);press(64);
ticks(70);assert.equal(r(13),1);assert.equal(r(8),0);assert.equal(r(9),0);
reset(1,1);solve(traceT);assert.equal(r(3),1);assert.equal(r(12),2);
reset(1,1);press(1);for(let i=0;i<4;i++){press(16);ticks(70);}
assert.equal(r(0),7);assert.equal(r(9),0);assert.equal(r(13),4);
reset(1,0);const all=[];assert.equal(r(0),0);press(16);assert.equal(r(0),1);press(16);
assert.notDeepEqual(lane(0),trialA);assert.equal(r(24),8);
for(let i=0;i<8;i++){
 assert.equal(r(1),i);solve(all);assert.equal(r(3),Math.min(i+2,8));press(16);
}
assert.equal(r(0),5);
reset(8,0);press(16);press(1);assert.equal(r(2),7);press(16);assert.equal(r(1),7);
reset(1,0);press(16);press(16);press(1);
for(let i=0;i<4;i++){press(16);ticks(70);}
assert.equal(r(0),7);assert.equal(r(9),0);press(16);assert.equal(r(0),2);assert.equal(r(7),4);
assert.equal(r(13),0);assert.equal(r(9),0);
console.log(JSON.stringify({bytes:raw.length,imports:0,fullBoards:8,fullCircuits:all.length,trialCircuits:traceT.length,playthrough:'all',
 symmetricOpposingMotion:true,wrongInputExcluded:true,idleExcluded:true,wrongPairRejected:true,pauseStable:true}));

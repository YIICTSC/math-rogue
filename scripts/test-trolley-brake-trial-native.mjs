import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {make,tick,vector,planFrom} from './fixtures/trolley-brake-trial-reference.mjs';
const [native,wasm]=process.argv.slice(2),{instance:{exports:c}}=await WebAssembly.instantiate(await readFile(wasm),{});
const input=[],expected=[];let s,transitions=0,wins=0,losses=0,variance=0;
function observe(){
 const row=vector(s);assert.deepEqual(Array.from({length:38},(_,i)=>c.trolley_get(i)),row,'WASM/reference transition '+transitions);
 expected.push(row.join(','));transitions++;return s;
}
function start(level=0,trial=0,seed=0){s=make(level,trial,seed);c.trolley_begin(level,trial,seed);input.push('b '+level+' '+trial+' '+seed);observe();}
function step(k){tick(s,k);assert.equal(c.trolley_tick(k),s.phase);input.push('t '+k);return observe();}
function apply(events){for(const k of events)step(k);return s;}
function result(reason){assert.equal(s.phase,reason?4:3);assert.equal(s.reason,reason);if(reason){losses++;assert.equal(s.score,0);}else{wins++;assert.equal(s.v,0);assert.equal(s.token,3);assert.equal(s.passed,(1<<s.gaps)-1);assert.ok(s.x>=16*(s.finish+s.brmin)&&s.x<=16*(s.finish+s.brmax));assert.ok(s.launchpress>1&&s.heldticks&&s.jumps&&s.brakes>1&&s.score>0);}
 const before=vector(s);apply([48,0,16,32]);assert.deepEqual(vector(s),before,'terminal immutable');
}
for(let i=0;i<8;i++){
 for(const trial of [0,1]){
  start(i,trial,i);
  // Non-game controls and initial waiting never qualify or use age.
  apply([1,2,4,8,32,0]);assert.equal(s.age,0);assert.equal(s.qualified,0);
  const plan=planFrom(s);apply(plan.events);result(0);
  assert.equal(s.level,i);assert.ok(s.apex>0);
  if(trial){
   for(const [opt,why] of [[{noJump:true},1],[{noBrake:true},2],[{weak:true},2],[{early:true},3]]){
    start(0,1,i);apply(planFrom(s,opt).events);result(why);
   }
  }
 }
}
start(0);apply(planFrom(s,{slow:true,noJump:true}).events);const slow=s.launchv;assert.ok(slow>0);
start(0);apply(planFrom(s,{noJump:true}).events);assert.ok(s.launchv>slow,'launch cadence genuinely changes inherited velocity');variance++;
// Matched initial launch and ride states: held A must change physical speed.
const toRide=()=>{while(s.phase===0)step(s.prev&16?0:16);};
start(0);toRide();const inherited=s.v;for(let i=0;i<6;i++)step(0);const coast=s.v;
start(0);toRide();assert.equal(s.v,inherited);for(let i=0;i<6;i++)step(16);assert.ok(s.v>coast);variance++;
// Genuine inertia: at maximum speed releasing A does not instantly clamp velocity.
while(s.v<44)step(16);const atSpeed=s.v;for(let i=0;i<4;i++)step(0);assert.equal(atSpeed,44);assert.equal(s.v,43);variance++;
// The B hold duration creates different full physics trajectories without manipulating state.
function hop(long){
 start(0);step(16);while(s.phase===0)step(0);let initial=s.x;step(32);
 let frames=1;while(!s.grounded&&s.phase===1&&frames<50){step(long&&frames<9?32:0);frames++;}
 assert.equal(s.grounded,1);return {apex:s.apex,range:s.x-initial,frames,jumps:s.jumps};
}
const short=hop(false),long=hop(true);
assert.ok(long.apex>short.apex&&long.range>short.range&&long.frames>short.frames);assert.equal(short.jumps,1);assert.equal(long.jumps,1);variance++;
// Held A in the push/brake phases cannot silently become repeated button edges.
start(0);apply(Array(5).fill(16));assert.equal(s.launchpress,1);step(0);step(16);assert.equal(s.launchpress,2);
start(0);const win=planFrom(s).events;for(const k of win){if(s.phase===2)break;step(k);}assert.equal(s.phase,2);
step(0);step(16);const count=s.brakes;apply([16,16,16]);assert.equal(s.brakes,count);
variance++;
// Distinct stop numerics with actual no/weak/early stops derived by player input only above.
// Exercise missed-token terminal by deliberately jumping over the first tag, then solving the remaining gaps.
let missing=false;
for(let delay=0;delay<5&&!missing;delay++){
 start(0);toRide();for(let i=0;i<delay;i++)step(16);
 for(let i=0;i<5;i++)step(48);while(s.phase===1&&!s.grounded)step(16);
 if(s.phase===1&&s.token!==1){
  // Preserve actual input prefix and use planned no-brake ride only up to the real brake area.
  try{const seq=planFrom(s,{noBrake:true}).events;for(const k of seq){if(s.phase===2)break;step(k);}}catch{}
  if(s.phase===2&&s.token!==3){
   // Coast a short distance then brake repeatedly. Need a real in-zone zero speed; no state writes.
   for(let a=0;a<2;a++)step(0);
   while(s.phase===2)step(s.prev&16?0:16);
   if(s.reason===4){missing=true;result(4);}
  }
 }
}
assert.ok(missing,'at least one genuine missing-tag loss');
let rng=553932;for(let n=0;n<256;n++){
 start(n%8,n%2,(n*39)|0);
 for(let i=0;i<172;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step([0,16,32,48][rng>>>30]);}
}
const out=spawnSync(native,{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:24*1024*1024});
assert.equal(out.status,0,out.stderr);assert.deepEqual(out.stdout.trim().split('\n'),expected,'native/WASM/reference exact all fields');
console.log('TROLLEY_PROOF '+JSON.stringify({transitions,fields:38,wins,losses,variance,slow,short,long,all8:true,actualInputs:true}));

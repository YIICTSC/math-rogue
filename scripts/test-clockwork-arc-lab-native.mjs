import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const module=await WebAssembly.compile(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[],'no host math, Arduino or ROM dependencies');
const {exports:w}=await WebAssembly.instantiate(module),other=(await WebAssembly.instantiate(module)).exports;
const stdin=[],states=[];
const f=i=>w.arc_get(i),snapshot=()=>Array.from({length:27},(_,i)=>f(i))
 .concat(Array.from({length:8},(_,i)=>w.arc_sample(i>>1,i%2))).join(',');
const begin=(stage,trial)=>{assert.equal(w.arc_begin(stage,trial),8);stdin.push('b '+stage+' '+trial);states.push(snapshot());};
const tick=(bits=0)=>{w.arc_tick(bits);stdin.push('t '+bits);states.push(snapshot());};
const cancel=()=>{w.arc_cancel();stdin.push('c 0');states.push(snapshot());};
const until=(cond,label,limit=2000)=>{for(let i=0;i<limit;i++){if(cond())return;tick();}assert.fail(label+' @tick '+f(1));};
function stand(x){
 until(()=>f(5)===0,'player actually lands',50);
 for(let i=0;i<120&&Math.abs(f(2)/256-x)>1.6;i++){
  tick(f(2)/256<x?2:1);
 }
 assert(Math.abs(f(2)/256-x)<2.0,'stood under real sample without raising score');
 tick();
}
function leap(){
 const before=f(16);tick(16);tick();assert.equal(f(16),before+1);assert(f(5)>0&&f(3)<54*256);
}
begin(0,1);assert.deepEqual([f(12),f(23),f(25),f(26)],[2,660,35,39]);
const tips=[f(9),f(10)];for(let t=0;t<50;t++)tick();
assert.notDeepEqual([f(9),f(10)],tips,'active bob genuinely moves without player input');
until(()=>f(0)!==0,'idle trial expiry');assert.deepEqual([f(0),f(1),f(11)],[3,660,0]);
begin(0,1);stand(f(25));until(()=>f(0)!==0,'standing under a sample never qualifies');assert.equal(f(11),0);
begin(0,1);leap();tick(32);assert.equal(f(17),1,'real fast landing during dry jump');
until(()=>f(5)===0,'dry jump lands');assert.equal(f(11),0);tick(32);assert.equal(f(17),1,'brake pressed on ground does not cut again');
begin(0,1);stand(f(25));leap();until(()=>f(11)>0,'airborne capture at the actual marked sample',30);
assert(f(5)>=3);assert.equal(f(24),10);
until(()=>f(0)!==0,'a genuinely qualified attempt can still hit the deadline');
assert.deepEqual([f(1),f(11),f(0)],[660,1,3]);
// Held inputs remain motion; A and B are debounced independent inputs.
begin(0,1);tick(2);tick(2);assert(f(2)>15*256);tick(16);tick(16);assert.equal(f(16),1);
cancel();tick(16);assert.equal(f(16),1,'losing focus cannot create a midair extra jump');
let realHits=0; const combinations=new Set();
for(let k=-1;k<8;k++){
 begin(Math.max(0,k),+(k<0));
 combinations.add(Array.from({length:f(12)},(_,i)=>[w.arc_sample(i,0),w.arc_sample(i,1)]).join('/'));
 const limit=f(23);let prior=0;
 while(!f(0)){
  const got=f(11),dx=f(25)-f(2)/256;
  const dir=Math.abs(dx)<=1.48?0:dx>0?2:1;
  const input=!f(5)&&!dir&&prior!==16?16:dir;
  tick(input);if(f(11)>got)assert(f(5)>=3,'true sample progress only in the arc of a jump');
  prior=input;
 }
 assert.equal(f(0),1,'actual full course solved '+k);
 assert.equal(f(11),f(12));assert(f(1)<limit);
 assert.equal(f(24),f(11)*10+f(13)*5);
 realHits+=f(18);
 assert.equal(other.arc_get(1),0,'separate cabinet instance unchanged');
 const clear=snapshot();tick(16);assert.equal(snapshot(),clear);
}
assert.equal(combinations.size,9,'short edition and eight distinct sample courses');
assert(realHits>0,'successful traversal demonstrably still risks a real contact');
// Route with real physical motion, eventually contacts, no forced hits and no private reset hooks.
begin(0,0);let probe=0;
while(!f(0)&&probe<1400){
 const b=(Math.floor(probe/52)%2?2:1)|(probe%26===4?16:0);
 tick(b);++probe;
}
assert(f(18)>=2&&f(13)<f(14),'touched moving bob in actual simulation');
let seed=0xac5;
for(let k=0;k<12;k++){
 begin(k%8,k%2);
 for(let i=0;i<940;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  if(i%69===33)cancel();
  tick([0,0,0,1,2,16,32,17,18,34][seed%10]);
  assert(f(2)>=6*256&&f(2)<=122*256,'player position remains bounded');
  assert(f(11)>=0&&f(11)<=f(12));
 }
}
const compare=spawnSync(native,{input:stdin.join('\n')+'\n',encoding:'utf8',maxBuffer:10_000_000});
assert.equal(compare.status,0,compare.stderr);
assert.equal(compare.stdout.trim(),states.join('\n'),'actual replay steps compare byte-for-byte for native vs WASM');
console.log('PASS Clockwork Arc Lab',states.length,'native/WASM states, eight full labs and trial actually solved, real contact, timing, airborne-only capture, and idle/negative controls');

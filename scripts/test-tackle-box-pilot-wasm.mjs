import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const bytes=readFileSync(process.argv[2]??'public/arcade/tackle-box-pilot/core.wasm');
const m=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(m),[]);
const g=new WebAssembly.Instance(m,{}).exports;
let exact=0;
// Independent input/period/endpoints against the shipped game and original verbatim gauge slice.
// The build also compares reel-rule.inc byte-for-byte with the pinned author source.
for(let level=0;level<=126;level++)for(const power of [1,7,11,15,20,126,127])
for(const frame of [0,1,29,30,31,59])for(const hit of [0,1])for(const pro of [0,1]){
 const pull=frame%30===0?Math.max(level-power,0):level;
 assert.equal(g.tackle_probe(level,power,frame,hit,pro),hit?Math.min(pull+(pro?15:10),126):pull);
 exact++;
}
const r=g.tackle_read,t=g.tackle_tick;
const tap=(btn)=>{t(btn);t(0);};
const wait=(phase,max=120)=>{for(let i=0;i<max&&r(0)!==phase;i++)t(0);assert.equal(r(0),phase);};
const start=(which=0)=>{
 t(16);for(let i=0;i<which;i++){t(16|8);t(16);}t(0);
 assert.equal(r(0),3);wait(4);assert.equal(r(8),64);
};
const finish=()=>{
 for(let i=0;i<31&&r(0)===4;i++){t(16);t(0);}
 assert.equal(r(0),5);assert.equal(r(8),126);
};
g.tackle_reset(1,0,1,2026);
 start();
t(16);assert.equal(r(15),1);assert.equal(r(8),74);
for(let i=0;i<16;i++)t(16);
assert.equal(r(8),74,'held A is one catch input, not turbo');
t(0);finish();assert.equal(r(3),1);assert.equal(r(13),1);assert.equal(r(2),1);
g.tackle_reset(1,0,1,123);
t(16);t(16|1);t(0);assert.equal(r(0),1,'casting on the bank does not hook');
t(16);t(0);tap(32);assert.equal(r(0),1,'B cancels a cast');assert.equal(r(15),0);
start();wait(6,500);assert.equal(r(15),0,'no reel attempts, no trial qualification');
g.tackle_reset(1,0,1,0);
for(let i=0;i<1321;i++)t(0);
assert.equal(r(0),8);assert.equal(r(15),0);assert.equal(r(12),1320);
g.tackle_reset(1,0,0,2026);
tap(16);assert.equal(r(0),1);
for(let i=0;i<5;i++){
 if(i)tap(2);
 assert.equal(r(1),i);
 for(let j=0;j<3;j++){
  start(j);assert.equal(r(6),i*3+j);
  t(16);assert.equal(r(8),64+(i>=2?15:10));t(0);
  finish();assert.equal(r(13),i*3+j+1);assert(r(9)>=10);
  assert.equal(r(2),Math.min(i+2,5));tap(16);assert.equal(r(0),1);
 }
}
assert.equal(r(3),32767);
tap(32);assert.equal(r(0),7);assert.equal(r(14),12);tap(2);assert.equal(r(14),13);
g.tackle_reset(5,32767,0,11);tap(16);assert.equal(r(2),5);assert.equal(r(3),32767);
console.log('PASS',exact,'reel-gauge source parity inputs, all 15 original harbor catches, distinct trial loss/win/expiry and journal reload');

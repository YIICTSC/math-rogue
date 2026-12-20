import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {auroraSteer} from './fixtures/fast-aurora-circuit-route.mjs';
const m=await WebAssembly.compile(await readFile(process.argv[2]??'public/arcade/fast-aurora-circuit/core.wasm'));
assert.deepEqual(WebAssembly.Module.imports(m),[]);
const {fc_reset:reset,fc_tick:run,fc_read:r,fc_rule:rule}=new WebAssembly.Instance(m).exports, tap=n=>{run(n);run(0);};
let checks=0;
for(let band=0;band<4;band++)for(let a=0;a<256;a++)for(const reserve of [0,20,181,190,200]){
 const closed=band===1?(a<=100||a>=252):band===2?((a<=11||a>=245)||(a>=117&&a<=139)):false;
 const receives=band===3&&(a<=14||a>=247);
 const want=closed?-1:receives?Math.min(200,reserve+20):reserve;
 assert.equal(rule(band,a,reserve),want,'strict scoped predicate '+[band,a,reserve]);checks++;
}
const track=()=>Array.from({length:r(24)},(_,i)=>[r(40+i*4),r(41+i*4),r(42+i*4),r(43+i*4)]);
function full(i){reset(8,0,0);tap(16);for(let n=0;n<i;n++)tap(2);tap(16);}
function race(){
 let use=false,total=0;while(r(0)===2&&total<1320){
  const input=auroraSteer(r(5),r(6),track()).mask;
  if(r(11)>=20&&!use&&total%12<10){run(input|32);use=true;}else run(input);
  total++;
 }
 assert.equal(r(0),4,'authored route '+JSON.stringify({stage:r(1),distance:r(5),passed:r(9),charged:r(10),hits:r(13),ticks:total}));
 assert.equal(r(13),0);assert(r(9)>=r(21)&&r(10)>=r(22));assert.equal(r(15),1);assert.equal(r(17),1);assert.equal(r(12),0);
}
const layouts=new Set();
for(let i=0;i<=8;i++){
 if(i===8)reset(1,1,1);else full(i);
 assert.equal(r(0),2);assert.equal(r(17),0);layouts.add(JSON.stringify(track()));
 race();
}
assert.equal(layouts.size,9);
reset(1,1,1);tap(32);assert.equal(r(15),0);assert.equal(r(17),0);
for(let i=0;i<60;i++)run(16);
assert.equal(r(7),4);assert.equal(r(14),0);assert.equal(r(17),0);
while(r(0)===2)run(0);
assert.equal(r(0),5,'idle/brake/no charge never clear');assert.equal(r(17),0);
reset(1,0,0);tap(16);tap(16);race();assert.equal(r(3),2);tap(16);assert.equal(r(0),2);assert.equal(r(1),1);
console.log('PASS Fast',checks,'exact BSD scoped angular bands; nine original routes, actual turn/pass/charge, finite boost and separate full unlock');

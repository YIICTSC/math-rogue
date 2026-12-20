import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {steerTide} from './fixtures/jelliboi-route.mjs';
const path=process.argv[2]??'public/arcade/jelliboi-pilot/core.wasm';
const module=new WebAssembly.Module(await readFile(path));assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module).exports,r=c.jb_read;
const tick=(n=1,m=0)=>{for(let i=0;i<n;i++)c.jb_tick(m);};
const tap=m=>{tick(1,m);tick();};
function grow(form){
 let i=0;while(r(1)!==form&&r(0)===2&&i++<1100)tick();
 assert.equal(r(1),form);
 return i;
}
function capture(){
 for(let i=0;i<3300&&r(0)===2;i++){
  let target;
  for(const a of [24,27,30])if(r(a+2)){target={x:r(a),y:r(a+1)};break;}
  // Preserve a fresh edge. A held during a burst is ignored by the real rules.
  const mask=steerTide(r(5),r(6),r(8),target,r(18));
  if(i%3===0)tick(1,mask);else tick(1,mask&~32);
 }
 assert.equal(r(0),4,JSON.stringify({phase:r(0),course:r(2),x:r(5),y:r(6),elapsed:r(9),pearls:r(12),score:r(13),pulse:r(16),fish:[36,39,42].map(a=>[r(a),r(a+1),r(a+2)])}));
 assert.equal(r(12),r(15));assert.equal(r(14),1);
 return r(9);
}
const full=[];
for(let i=0;i<8;i++){
 c.jb_reset(i+1,0,0);tap(16);for(let n=0;n<i;n++)tap(2);assert.equal(r(3),i);tap(16);
 const first=r(6);tick(26);assert.equal(r(6),first);tick(2);assert.equal(r(6),first+1,'larva sinks only on the eligible fourth tick');
 grow(1);tick(29);assert.equal(r(11),1);tick(1);assert.equal(r(11),2,'polyp advances each 15th tick');
 assert.equal(grow(2),435);
 tap(4|32);assert.equal(r(16),0,'a newly formed bud cannot pulse');
 tick(31);const y=r(6);tick(1,4|32);assert(r(16)>0);assert(r(6)<y,'fresh directional B rises');
 tick(8,4|32);assert.equal(r(16),1,'holding B does not repeat a pulse');tick();
 grow(3);const before=r(6);tick(4,16);assert(r(6)>before,'only the medusa uses held A to dive');
 full.push(capture());assert.equal(r(4),Math.min(8,i+2));
}
c.jb_reset(1,1,0);assert.equal(r(1),2);assert.equal(r(14),0);tick(12,2);assert.equal(r(14),0);
 tap(2|32);assert.equal(r(14),1);assert.equal(r(16),1);grow(3);
const short=capture();assert(short<22*60);assert.equal(r(4),1,'the Rush trial never changes full unlocks');
c.jb_reset(1,1,0);tick(22*60);assert.equal(r(0),6);assert.equal(r(14),0);
c.jb_reset(1,1,1);tick(22*60);assert.equal(r(0),2);assert.equal(r(14),0);
c.jb_reset(2,0,0);tap(16);tap(2);tap(16);
tick(140,1);assert.equal(r(5),0);grow(2);
tick(32,1);const bounded=r(5);tick(1,1|32);
assert.equal(r(16),1,'the input reached the active mature bud');
assert.equal(r(5),bounded,'pulse into an outside wall produces no movement');
assert.equal(r(14),0,'a blocked pulse is not a discovery');
tick(9);tick(1,2|32);assert.equal(r(14),1,'an actual pulse away from that wall is a discovery');
for(const body of [false,true]){
 c.jb_reset(1,1,1);grow(3);
 const span=body?12:15,period=body?2:3;
 for(let i=0;i<span;i++)tick(1,1|(i%period===0?32:0));
 for(let i=0;i<150&&r(0)===2&&r(17)===0;i++)tick(1,2|(i%period===0?32|(body?16:0):0));
 const deltaX=Math.abs(r(5)-r(36)),dy=r(6)-r(37);
 assert(deltaX<=4&&Math.abs(dy+8)<=5,'both paths enter actual tentacle collision geometry');
 if(body){
  assert(Math.abs(dy+2)<=3,'body contact overlaps the actual tentacle region');
  assert.equal(r(0),5,'body collision takes priority even when tentacles also touch');
  assert.equal(r(17),0);
 }else{
  assert(Math.abs(dy+2)>3);
  assert.equal(r(0),2,'isolated tentacle contact never ends play');assert.equal(r(17),1);assert.equal(r(38),0);
 }
}
c.jb_reset(1,0,0);tap(16);tap(16);tap(64);const frozen=r(9);tick(80);assert.equal(r(9),frozen);tap(64);assert.equal(r(0),2);
console.log('PASS four-stage clocks, single-pulse controls, held-A dive, eight authored expeditions, independent short, contact priority, host deadline, pause',JSON.stringify({full,short}));

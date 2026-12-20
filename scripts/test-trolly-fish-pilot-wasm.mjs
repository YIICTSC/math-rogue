import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {steerCourier} from './fixtures/trolly-fish-route.mjs';
const path=process.argv[2]??'public/arcade/trolly-fish-pilot/core.wasm';
const mod=new WebAssembly.Module(await readFile(path));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const c=new WebAssembly.Instance(mod).exports,r=c.tc_read;
const tick=(n=1,m=0)=>{for(let i=0;i<n;i++)c.tc_tick(m);},tap=m=>{tick(1,m);tick();};
const items=()=>Array.from({length:10},(_,i)=>{const k=40+i*5;return{x:r(k),y:r(k+1),kind:r(k+2),active:r(k+3),seq:r(k+4)};}).filter(o=>o.active);
function begin(stage,trial=0,host=0){
 c.tc_reset(trial?1:stage+1,trial,host);
 if(!trial){tap(16);for(let i=0;i<stage;i++)tap(2);tap(16);}
 assert.equal(r(0),2);
}
function deliver(until){
 for(let i=0;i<1800&&r(0)===2&&!until();i++)tick(1,steerCourier(r(4),items()));
}
const log=[];
for(let i=0;i<8;i++){
 begin(i);deliver(()=>false);
 assert.equal(r(0),4,JSON.stringify({stage:i,hits:r(13),chain:r(14),best:r(15),goal:r(23),hull:r(9),frame:r(5)}));
 assert(r(13)>=r(23));assert(r(15)>=r(24));assert.equal(r(20),1);
 assert.equal(r(3),Math.min(8,i+2));assert.equal(r(17),0);
 if(i===7){assert.equal(r(16),1,'eight consecutive real pickups award one bonus');assert.equal(r(14),2,'the established eight-streak reset after the bonus');}
 log.push({i,ticks:r(5),best:r(15),bonus:r(16),hull:r(9)});
}
begin(0,1);deliver(()=>false);assert.equal(r(0),4);assert.equal(r(13),4);assert.equal(r(15),4);assert.equal(r(3),1);
begin(0,1);
deliver(()=>r(13)===1);assert.equal(r(14),1);assert.equal(r(20),1);
for(let i=0;i<160&&r(17)===0;i++)tick();
assert.equal(r(17),1);assert.equal(r(14),0,'the actual passed parcel broke the chain');
begin(0,1);tick(1,32);assert.equal(r(10),20);assert.equal(r(8),0);assert.equal(r(20),0,'an activation without any cargo does not qualify');
tick(1,32);assert.equal(r(10),20);tick(1,32);assert.equal(r(10),19);
tick(54,32);assert.equal(r(10),1);tick(3,32);assert.equal(r(10),0);
assert.equal(r(22),1);assert.equal(r(19),1,'an expired power cannot reload from a held B');
begin(0,1);tap(16);tap(16);assert.equal(r(7),2);tick(33);tap(32);
assert(r(12)>0);for(let i=0;i<28&&r(13)===0;i++)tick();
assert.equal(r(13),1,'timed Beacon pulls a nearby real parcel');assert.equal(r(20),1);
begin(0,1);tick(22*60+1);assert.equal(r(0),6);assert.equal(r(20),0);
begin(0,1,1);tick(22*60+1);assert.equal(r(0),2);assert.equal(r(20),0);
begin(0);tap(64);const frozen=r(5);tick(140,4);assert.equal(r(0),3);assert.equal(r(5),frozen);tap(64);assert.equal(r(0),2);
console.log('PASS eight original wind routes, separate trial, exact eight-streak reward/reset, genuine miss resets, three-frame ability cadence/expiry, real lantern pull, idle and host deadline',JSON.stringify(log));

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {BOARDS,TRIAL,MASK,thermalTape} from './fixtures/rush-cohort121-thermal.mjs';
const [wasm,bin]=process.argv.slice(2);
const mod=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
assert.deepEqual(WebAssembly.Module.exports(mod).map(x=>x.name).sort(),['memory','thermal_begin','thermal_get','thermal_tick'].sort());
const {exports:e}=new WebAssembly.Instance(mod);
const vals=()=>Array.from({length:51},(_,i)=>e.thermal_get(i));
const f=i=>e.thermal_get(i);
const inputs=[],expected=[];
function begin(room,shortMode){e.thermal_begin(room,shortMode);inputs.push('b '+room+' '+shortMode);expected.push(vals());}
function send(k){const result=e.thermal_tick(k);inputs.push('k '+k);expected.push(vals());return result;}
function tape(room,kind){for(const key of thermalTape(room,kind))send(128|MASK[key]);}
assert.equal(new Set([TRIAL,...BOARDS]).size,9,'new short + eight distinct full surveys');
for(let room=-1;room<8;room++){
 begin(Math.max(room,0),+(room<0));
 assert.equal(f(2),15);assert.equal(f(3),0);assert.equal(f(4),0);assert.equal(f(5),0);
 const before=vals();for(let j=0;j<1800;j++)send(0);assert.deepEqual(vals(),before,'no automatic deadline and no false success');
 tape(room,'survey');assert.equal(f(4),1,'true calibrated open');assert(f(6)>2&&f(7)>2);assert.equal(f(0),0);assert.equal(f(3),0);
 begin(Math.max(room,0),+(room<0));
 tape(room,'solve');assert.equal(f(0),1,'genuine room solved '+room);assert.equal(f(5),2);assert.equal(f(3),0);assert(f(4)>0&&f(7)>2&&f(11)>=150);
 const terminal=vals();send(1);send(16);assert.deepEqual(vals(),terminal,'no repeated result/input in terminal state');
}
begin(0,2);tape(-1,'disconnected');assert.equal(f(0),0);assert.equal(f(5),0);
assert(f(16+6)&1);assert(f(16+34)&1);assert.equal(f(7),2,'remote scanned beacons are not physically linked');
begin(0,2);tape(-1,'connectWithoutSweep');assert.equal(f(5),2);assert.equal(f(4),0);assert.equal(f(0),0,'connected network alone cannot clear');
tape(-1,'lateSweep');assert.equal(f(0),1);assert.equal(f(4),1,'calibration completes previously real network');
begin(0,2);tape(-1,'clueMismatch');assert.equal(f(3),0);assert.equal(f(4),0);assert.equal(f(10),7);
begin(0,2);tape(-1,'wrongMatchedCount');assert.equal(f(3),1);assert.equal(f(4),0);assert.equal(f(0),0,'wrong placement with matching count spends real heat');
begin(0,2);tape(-1,'twoHeat');assert.equal(f(3),2);assert.equal(f(0),2);assert.equal(f(11),0);
begin(0,2);for(let i=0;i<3600;i++)send(0);tape(-1,'twoHeat');assert.equal(f(0),2,'real natural loss after former host durations');
begin(0,1);send(8);assert.equal(f(2),22);send(8);assert.equal(f(2),22);send(0);send(8);assert.equal(f(2),29,'physical edge only');
const fullRandom=(seed)=>{begin(0,seed&1);
 let x=seed|0;for(let i=0;i<257;i++){x=(Math.imul(x,1664525)+1013904223)|0;send((x>>>24)&63);}};
for(let i=0;i<13;i++)fullRandom(i*19661+567);
if(bin){
 const native=spawnSync(bin,{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
 assert.equal(native.status,0,native.stderr);
 const actual=native.stdout.trim().split('\n');assert.equal(actual.length,expected.length);
 for(let i=0;i<actual.length;i++)assert.equal(actual[i],expected[i].join(' '),'native/wasm exact state '+i);
}
console.log('THERMAL_NATURAL: '+expected.length+' checked transitions; no native deadline; 9 distinct boards; actual survey/connection/heat/calibrated and physical input.');

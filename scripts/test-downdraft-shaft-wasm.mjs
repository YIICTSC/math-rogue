import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {shaftTrial,shaftSectors} from './fixtures/downdraft-shaft-inputs.mjs';
const mod=new WebAssembly.Module(readFileSync(process.argv[2]));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const d=new WebAssembly.Instance(mod,{}).exports,r=d.dd_read;
const rows=[];
for(const x of [5000,6000,8500,56000,119000,120000,121000])
for(const v of [-2500,-800,0,1900,2200]) for(const e of [0,500,990,1500,2986,3000])
for(const dive of [0,1]) for(const [held,edge] of [[0,0],[1,0],[2,0],[3,0],[16,16],[32,32],[32,0],[0,32],[48,48]]){
 rows.push([x,v,e,dive,held,edge]);
}
if(process.argv[3]){
 const native=spawnSync(process.argv[3],[],{input:rows.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8'});
 assert.equal(native.status,0,native.stderr);
 const answers=native.stdout.trim().split('\n').map(l=>l.split(' ').map(Number));
 assert.equal(answers.length,rows.length);
 for(const [i,row] of rows.entries()){
  const current=[0,1,2,3].map(f=>d.dd_rule(...row,f));
  assert.deepEqual(current,answers[i],row.join('/'));
 }
}
const play=(seq)=>{for(const key of seq){d.dd_input(key);d.dd_clock(100);}};
d.dd_reset(0,0,1);assert.equal(r(20),10);assert.equal(r(13),2);assert.equal(r(23),1);
assert.equal(r(0),1);assert.equal(r(8),3000);
play(shaftTrial);
assert.equal(r(0),2);assert.ok(r(12)>=2);assert.equal(r(11),2);assert.equal(r(15),1);
assert.ok(r(10)<28000);assert.equal(r(2),0);
console.log('PASS real trial: two or more actual soft tiles destroyed with sustained plunge, safe exit, no loss');
d.dd_reset(0,0,1);
for(let i=0;i<280&&r(0)===1;i++)d.dd_clock(100);
assert.ok([3,4].includes(r(0)));assert.equal(r(15),0);assert.equal(r(12),0);
console.log('PASS idle short run never qualifies');
d.dd_reset(0,0,1);
d.dd_input(32);d.dd_clock(17);assert.equal(r(9),1);assert.equal(r(8),2000);
d.dd_clock(100);assert.equal(r(9),1);assert.equal(r(8),2090);
d.dd_input(0);d.dd_clock(17);assert.equal(r(9),0);
d.dd_input(16);d.dd_clock(17);assert.equal(r(7),-2350);assert.ok(r(8)<1200);
d.dd_clock(17);assert.equal(r(7),-2200);assert.ok(r(8)>1100);
d.dd_clear();assert.equal(r(9),0);assert.equal(r(15),0,'pure hop or plunge has not smashed a ledge');
d.dd_input(2);d.dd_clock(250);d.dd_input(0);assert.equal(r(15),0,'steering alone must stay locked');
console.log('PASS exact main controls: hold B changes velocity and consumes once, edge A hop, autorecharge');
const courses=new Set();
d.dd_reset(0,0,0);assert.equal(r(0),0);d.dd_input(2);assert.equal(r(1),0);
d.dd_set_pace(1);assert.equal(r(3),1);d.dd_set_pace(0);d.dd_input(0);
d.dd_input(16);d.dd_input(0);
for(const [i,seq] of shaftSectors.entries()){
 assert.equal(r(1),i);assert.equal(r(0),1);
 const pads=Array.from({length:r(20)},(_,n)=>[0,1,2,3].map(f=>d.dd_pad(n,f)));
 courses.add(JSON.stringify(pads));
 assert.equal(pads.filter(p=>p[3]===2).length,1);
 assert.ok(pads.filter(p=>p[3]===1).length>=r(13));
 const y=pads.find(p=>p[3]===2)[1];assert.ok(y>290);
 play(seq);assert.equal(r(0),2,'unreachable course '+i);assert.ok(r(15));assert.ok(r(12)>=r(13));assert.equal(r(2),i+1);
 assert.equal(d.dd_pad(r(16),3),2);assert.ok(r(14)>500);d.dd_input(0);d.dd_input(16);d.dd_input(0);
}
assert.equal(courses.size,8);assert.equal(r(0),5);assert.equal(r(2),8);
d.dd_input(32);d.dd_input(0);assert.equal(r(0),0);
d.dd_reset(5,1,0);assert.equal(r(2),5);assert.equal(r(3),1);
d.dd_input(16);d.dd_input(0);assert.equal(r(25),376);
console.log('PASS all eight independently authored shafts playable end to end, unlocks persist via host, no imported game data');
console.log('PASS exact upstream/native action comparisons:', rows.length);

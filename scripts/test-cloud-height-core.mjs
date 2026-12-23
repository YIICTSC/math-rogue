import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const wasm=readFileSync(process.argv[2]??'public/arcade/cloud-height-control/core.wasm'),native=process.argv[3];
const {module,instance:{exports:c}}=await WebAssembly.instantiate(wasm);assert.deepEqual(WebAssembly.Module.imports(module),[]);
const frame=()=>Array.from({length:17},(_,i)=>c.height_get(i));
let pairs=[],states=[],total=0,sid=0,duration=0;
function begin(s,d=0){sid=s;duration=d;c.height_begin(s,d);pairs=[];states=[frame()];}
function tick(h=0,e=0){pairs.push([h,e]);if(h<0)c.height_end();else c.height_step(h,e);states.push(frame());return states.at(-1);}
const get=k=>c.height_get(k);
function days(n,h=0,e=0){for(let i=0;i<n;++i)tick(h,i===0?e:0);}
function check(){total+=states.length;if(native){
 const r=spawnSync(native,[String(sid),String(duration)],{input:pairs.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:8_000_000});
 assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),states.map(a=>a.join(',')).join('\n'));
}}
function aim(){days(8);const y=get(7),d=y-get(6);days(Math.abs(d)/2,d<0?4:8);assert.equal(get(6),y);tick(0,y<=get(8)?16:32);}
function pass(){
 aim();const before=get(2),score=get(14);assert.equal(get(5),14);
 days(20,2);assert.equal(get(5),74);assert.equal(get(15),1);assert.equal(get(2),before);assert.equal(get(14),score);
 days(7,2);assert.equal(get(5),95);assert.equal(get(2),before);
 days(1,2);assert.equal(get(2),before+1);assert.ok(get(14)>score);
}
for(let stage=0;stage<=8;stage++){
 begin(stage);const n=get(3);for(let i=0;i<n;++i)pass();assert.equal(get(0),1);assert.equal(get(2),stage?4:2);assert.equal(get(4),0);assert.equal(get(14),140*n);check();
}
begin(0);aim();days(24,2);assert.equal(get(15),1);days(5,1);assert.equal(get(15),0);assert.equal(get(2),0);assert.equal(get(14),0);check();
begin(0);aim();days(17,2);tick(0,32);days(3,2);assert.equal(get(4),1);assert.equal(get(2),0);assert.equal(get(5),14);check();
begin(0);tick(0,16);days(20,2);assert.equal(get(4),1);assert.equal(get(2),0);check();
begin(0);for(let i=0;i<3;++i){days(8);days(20,2);}assert.equal(get(0),3);assert.equal(get(4),3);assert.equal(get(2),0);check();
begin(0,660);days(659);assert.equal(get(0),0);assert.equal(get(10),1);tick();assert.equal(get(0),2);check();
begin(0);days(1350);assert.equal(get(10),-1);assert.equal(get(5),14);pass();pass();assert.equal(get(0),1);check();
begin(0);days(800);tick(-1);assert.equal(get(0),2);assert.equal(get(14),0);check();
begin(1);tick(0,64);days(100,6,16);assert.equal(get(5),14);assert.equal(get(12),1);tick(0,64);tick(2);assert.equal(get(5),17);check();
for(let n=0,r=73;n<75;++n){begin(n%9,n%4===0?49:0);for(let i=0;i<361;i++){
  r=(Math.imul(r,1664525)+1013904223)>>>0;const h=(r>>>16)&15,e=(r>>>27)&3;
  tick(h,e===1?16:e===2?32:0);const v=frame();
  assert(v[5]>=8&&v[5]<=109&&v[6]>=16&&v[6]<=52&&v[2]<=v[3]&&v[4]<=3&&v[9]<=2);
 }check();}
console.log('Cloud Height Control '+total+' '+(native?'exact native/WASM':'WASM')+' states, 34 gates in all solver routes; SHA256 '+createHash('sha256').update(wasm).digest('hex'));

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const module=new WebAssembly.Module(await readFile(wasm)),w=new WebAssembly.Instance(module).exports;
assert.deepEqual(WebAssembly.Module.imports(module),[]);
let pending=[],frames=0;
const row=()=>Array.from({length:28},(_,i)=>w.dawn_get(i)),read=k=>w.dawn_get(k);
function commands(op,a=0,b=0,c=0){
 if(op===0)w.dawn_begin(a,b,c);else w.dawn_tick(a,b);
 pending.push([[op,a,b,c],row()]);
}
function flush(){
 const run=spawnSync(native,{input:pending.map(([r])=>r.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:14*1024*1024});
 assert.equal(run.status,0,run.stderr);const out=run.stdout.trim().split('\n');assert.equal(out.length,pending.length);
 for(let i=0;i<out.length;i++)assert.deepEqual(out[i].split(' ').map(Number),pending[i][1],'native/Wasm frame '+(frames+i));
 frames+=pending.length;pending=[];
}
const tick=(edge=0,held=0)=>commands(1,edge,held),start=(stage=0,trial=0,auto=0)=>commands(0,stage,trial,auto);
const drive=(max,fn)=>{for(let i=0;i<max&&!read(0);i++)tick(...fn(i));};
const positive=()=>[(read(3)>read(23)?1:read(3)<read(23)?2:0)|(read(4)>read(24)?8:read(4)<read(24)?4:0),16];
start(0,1);assert.equal(read(12),2);
drive(920,positive);assert.deepEqual([read(0),read(10),read(11),read(18)],[1,2,0,200]);assert(read(14)>0&&read(14)<=90);
for(let stage=0;stage<8;stage++){
 start(stage,0,0);drive(1100,positive);assert.deepEqual([read(0),read(10),read(11),read(18)],[1,3,0,300],'original full route '+stage);
}
start(0,1);drive(1000,()=>[0,0]);assert.deepEqual([read(0),read(1),read(10)],[3,720,0]);
start(0,1);tick(1|4,16);assert.deepEqual([read(3),read(4)],[0,2]);drive(900,()=>[0,0]);assert.deepEqual([read(0),read(10)],[3,0]);assert(read(6)>0&&read(6)<5,'gear and lane selection plus momentary gas is not a delivery');
start(0,1);tick(4,16);drive(900,()=>[0,16]);assert.deepEqual([read(0),read(10),read(13)],[2,0,1],'right gear / wrong lane');
start(0,1);tick(1,16);drive(900,()=>[0,16]);assert.equal(read(0),2);assert.equal(read(10),0);assert(read(13)&2,'right lane / wrong gear');
start(0,1);
while(!read(10)&&!read(0))tick(...positive());
assert.equal(read(10),1);const refill=read(14);assert(refill>=30&&refill<=90);
drive(900,()=>[0,16]);assert.equal(read(0),2);assert.equal(read(10),1);
start(0,1);tick(4);tick(4);tick(4);drive(800,i=>[0,i%3===2?32:16]);assert.deepEqual([read(0),read(7),read(10)],[4,0,0]);
start();
for(let g=1;g<4;g++)tick(4);
for(let i=0;i<65;i++)tick(0,16);
const top=read(5);tick(8,0);assert(read(5)<top);assert.equal(read(4),3);
const before=read(5),charge=read(7);tick(0,16|32);assert(read(5)<before&&read(7)>=charge,'brake prioritized and regenerative');
for(let i=0;i<8;i++)tick(8,0);assert.equal(read(4),0);assert.equal(read(5),0);
start(1,0,1);for(let i=0;i<60&&!read(0)&&read(4)===1;i++)tick(0,16);
assert(read(4)>1&&read(21)===1&&read(0)===0,'automatic thresholds perform a real upshift before the checkpoint');
for(let i=0;i<110;i++)tick(0,32);assert(read(4)===1&&read(5)===0,'automatic thresholds also downshift under brake');
flush();
let rng=0x29831b;
for(let session=0;session<55;session++){
 start(session%8,session%2,session%3===0?1:0);
 let prior=0;
 for(let j=0;j<130;j++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const mask=(rng>>>21)%64;tick(mask&~prior,mask);prior=mask;
 }
}
flush();
console.log('PASS',frames,'exact native/WASM frames, 8 original full routes, dual-gate route, cap/regeneration, automatic up/down, real failed lane/gear, energy drain, qualified late failure and no-touch timeout.');

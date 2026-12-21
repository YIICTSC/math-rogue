import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms} from './fixtures/mist-canopy-lab.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {mist_begin:b,mist_tick:t,mist_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:19},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function until(ticks,mask=0){while(g(2)<ticks&&!g(0))tick(mask);}
function toward(slot){while(g(3)!==slot)tick(0,g(3)>slot?1:2);}
function scan(r,i,cover=false){
 toward(r.slots[i]);const target=(2*i+1)*r.interval-25;until(target);until(target+12,cover?48:16);
 assert.equal(g(5)&(1<<i),cover?0:1<<i,'paper requires A without B');
}
for(const [i,r] of rooms.entries()){
 begin(i);scan(r,0);until(2*r.interval-23);until(2*r.interval-10,32);assert.equal(g(6),1);
 scan(r,1);if(i!==8)scan(r,2);
 assert.equal(g(0),1);assert.equal(g(18),i===8?2:3);assert(g(8)>280);
}
const r=rooms[8];
begin(8);scan(r,0,true);assert.equal(g(18),0);until(360);tick();assert.equal(g(0),3);assert.equal(g(8),0);
begin(8);until(2*r.interval-15,32);assert.equal(g(12),0);assert.equal(g(6),0);assert.equal(g(7),1);
begin(8);scan(r,0);scan(r,1);assert.equal(g(18),2);assert.equal(g(6),0);assert.equal(g(0),0);until(360);tick();assert.equal(g(0),3);
begin(8,1);until(403);assert.equal(g(0),0);assert.equal(g(11),-1);toward(0);assert.equal(g(3),0);
let seed=0x1b06;
for(let ri=0;ri<9;ri++)for(let j=0;j<20;j++){
 begin(ri,j%2);let prev=0;for(let k=0;k<170;k++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,16,32,48,3][seed>>>29];tick(now,now&~prev);prev=now;
 }
 assert(g(12)>=0&&g(12)<=52);assert(g(3)>=0&&g(3)<=2);assert(!g(0)||g(0)===1||!g(8));
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native and WASM each state');
console.log('PASS eight full repair programs + short, shade conservation, covered scans denied, required real shield, two clock policies;',rows.length,'native/WASM states');

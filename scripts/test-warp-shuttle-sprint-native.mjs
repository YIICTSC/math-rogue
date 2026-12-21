import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms} from './fixtures/warp-shuttle-sprint.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {warp_begin:b,warp_tick:t,warp_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:18},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function until(frame){for(let j=0;j<100&&!g(0)&&g(6)<frame;j++)tick();assert(g(6)>=frame);}
function align(x,w){while(g(4)!==w)tick(0,32);while(g(3)!==x){const d=g(3)>x?1:2;tick(d,d);tick();}}
function stitch(r,i){
 const [x,w]=r.hooks[i],rate=g(12);align(x,w);tick();assert.equal(g(14),1);
 until(rate-22);for(let j=0;j<10;j++)tick(16);
 assert.equal(g(5),i+1);assert.equal(g(12),Math.max(38,rate-9));
}
for(let i=0;i<9;i++){
 begin(i);const r=rooms[i];assert.equal(g(12),r.pace);
 for(let j=0;j<r.hooks.length;j++)stitch(r,j);
 assert.equal(g(0),1);assert(g(8)>270);
}
begin(8);align(4,3);tick();assert.equal(g(3)-g(4),1,'one physical hook is exactly correct');
assert.equal(g(14),0,'other hook misses');until(g(12)-23);while(g(7)===2)tick(16);assert.equal(g(5),0);
begin(8);const r=rooms[8];stitch(r,0);align(7,2);const fast=g(12);until(fast-22);while(g(7)===2)tick(16);
assert(g(12)>fast);assert.equal(g(5),1);until(g(12)-22);while(g(7)>0)tick(16);assert.equal(g(0),2);assert.equal(g(8),0);
begin(8);align(3,2);for(let k=0;k<361;k++)tick();assert.equal(g(0),3);assert.equal(g(5),0);
begin(8,1);for(let k=0;k<410;k++)tick();assert.equal(g(0),0);assert.equal(g(11),-1);tick(1,1);assert(g(3)<5);
begin(8);const start=g(3);let changes=0,last=start;for(let k=0;k<19;k++){tick(1,k===0?1:0);if(g(3)!==last){changes++;last=g(3);}}assert(changes>=2);assert(g(3)<start);
let seed=0xb16b;
for(let ri=0;ri<9;ri++)for(let j=0;j<20;j++){
 begin(ri,j%2);let prev=0;for(let k=0;k<166;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,8,16,32,17][seed>>>29];tick(now,now&~prev);prev=now;}
 assert(g(3)-g(4)>=0&&g(3)+g(4)<=10);assert(g(12)>=38&&g(12)<=rooms[ri].pace);assert(!g(0)||g(0)===1||!g(8));
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native and WASM at every physical step');
console.log('PASS eight original five-row cloths + genuine short, physical both-hook condition, actual cadence pressure and setbacks, dual clocks;',rows.length,'native/WASM states');

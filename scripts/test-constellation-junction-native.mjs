import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {trialMoves,charts} from './fixtures/constellation-junction-plans.mjs';
const [exe,wasm]=process.argv.slice(2),bytes=readFileSync(wasm),module=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const api=new WebAssembly.Instance(module).exports,g=api.junction_get;
const idx=[...Array.from({length:20},(_,i)=>i),...Array.from({length:63},(_,i)=>100+i),...Array.from({length:36},(_,i)=>200+i),...Array.from({length:4},(_,i)=>250+i),...Array.from({length:12},(_,i)=>260+i)];
const ops=[],snap=[];
const remember=xs=>{ops.push(xs.join(' '));snap.push(idx.map(g).join(' '));};
const start=(stage=0,trial=1,host=1)=>{api.junction_begin(stage,trial,host);remember([0,stage,trial,host]);};
const tick=(mask=0,edge=0)=>{const p=api.junction_tick(mask,edge);remember([1,mask,edge,0]);return p;};
const tap=k=>{const phase=tick(k,k);tick(0,0);return phase;};
function select(slot,x,y,d,flip=0){
 const port=i=>g(200+i);
 for(let k=0;k<42;k++){const p=port(g(10));if((p&8192)&&(p&15)===x&&((p>>4)&15)===y&&((p>>8)&3)===d)break;tap(2);if(k===41)throw Error('Missing port: '+JSON.stringify({x,y,d,ports:Array.from({length:g(15)},(_,i)=>g(200+i))}));}
 for(let k=0;g(9)!==slot&&k<12;k++)tap(8);
 assert.equal(g(9),slot,'selected real tray slot');
 if(g(11)!==flip)tap(32);
}
function solve(moves){
 for(const [x,y,d,slot,flip] of moves){
  assert.equal(g(0),0);select(slot,x,y,d,flip);const n=g(5),stock=g(8);tap(16);assert.equal(g(5),n+1);assert.equal(g(8),stock);
 }
 assert.equal(g(0),1);assert.equal(g(4),(1<<g(13))-1);
}
start();assert.equal(g(3),-1);assert.equal(g(15),1);assert.equal(g(4),0);
for(let i=0;i<1110;i++)tick();assert.equal(g(0),0);assert.equal(g(3),-1,'host-owned practice and discovery never time out');
solve(trialMoves);
for(const [i,moves] of charts.entries()){start(i,0,0);assert.equal(g(3),2700);solve(moves);assert.equal(g(1),i);assert.equal(g(5),moves.length);}
start();tap(16);assert.equal(g(0),2,'valid same-end but non-double has no route to lights');assert.equal(g(4),0);assert.equal(g(5),1);assert.equal(g(12),8);
start();select(2,1,3,0);tap(16);assert.equal(g(15),4);assert.equal(g(12),5);assert.equal(g(5),1);
const before=idx.filter(k=>k>=100&&k<163).map(g);
select(0,3,3,0);tap(16);assert.equal(g(12),2,'physical collision at asteroid');assert.deepEqual(idx.filter(k=>k>=100&&k<163).map(g),before);
select(3,3,3,3);tap(16);assert.equal(g(12),3,'wrong far-end at actual north star');assert.equal(g(4),0);
select(0,3,3,3);tap(16);assert.equal(g(4),1);assert.equal(g(0),0,'only one star is not a clear');
select(1,3,3,1);tap(16);assert.equal(g(12),1,'backward matching tile cannot attach');assert.equal(g(4),1);
tap(32);tap(16);assert.equal(g(0),1);
start();tap(8);for(let k=1;k<=4;k++){tap(16);assert.equal(g(8),4-k);}assert.equal(g(0),2);assert.equal(g(5),0);
start(0,1,0);for(let i=1;i<360;i++)assert.equal(tick(),0);assert.equal(tick(16,16),3);assert.equal(g(5),0,'native deadline wins over a late press');
start();select(2,1,3,0);tick(16,16);for(let i=0;i<120;i++)tick(16,0);assert.equal(g(5),1,'held button is not multiple drops');
let seed=0x233c990d;
for(let i=0;i<22000;i++){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 if(i%137===0)start((seed>>>14)%8,(seed>>>25)&1,(seed>>>30)&1);
 else tick(seed>>>23&63,(seed>>>13&15)===0?seed>>>2&63:0);
}
const native=spawnSync(exe,[],{input:ops.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(native.status,0,native.stderr);
const nativeRows=native.stdout.trimEnd().split('\n');assert.equal(nativeRows.length,snap.length);
for(let i=0;i<snap.length;i++)assert.equal(nativeRows[i],snap[i],'exact native output differs at '+i+' '+ops[i]);
console.log('Constellation Junction: '+snap.length+' byte-comparable native/WASM state transitions, all 8 chart solutions, physical/symbol/orientation negatives, timed and untimed trials, no imports.');

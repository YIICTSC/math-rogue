import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {scaleRooms,scaleTrial,solveCounter} from './fixtures/specimen-scale-bench.mjs';
const [exe,file]=process.argv.slice(2),mod=new WebAssembly.Module(await readFile(file));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const core=new WebAssembly.Instance(mod).exports,queue=[],result=[],g=core.scale_get;
function record(v){result.push([v,...Array.from({length:26},(_,i)=>g(i))].join(' '));}
function begin(i=0,trial=0,host=0){queue.push('b '+[i,trial,host].join(' '));core.scale_begin(i,trial,host);record(0);}
function tick(mask=0,edge=mask){queue.push('t '+edge+' '+mask);const v=core.scale_tick(edge,mask);record(v);return v;}
function idle(n){for(let i=0;i<n;i++)tick();}
function weight(i,hook){while(g(3)!==i)tick(8);while(g(2)!==hook)tick(2);tick(16);assert.equal(g(21+i),hook);}
function verify(next){for(let i=0;g(5)!==next;i++){assert(i<34,'physical measure eventually settles');tick(32);}}
function specimen(s,i){
 tick();assert.deepEqual([g(13),g(14)],s);
 const sol=solveCounter(s);for(let j=0;j<3;j++)if(sol[j]!==-1)weight(j,sol[j]);
 assert.equal(g(4),0);assert.equal(g(5),i);verify(i+1);
}
for(const [i,room] of scaleRooms.entries()){
 begin(i);for(const [j,s] of room.entries())specimen(s,j);assert.equal(g(0),2);assert.equal(g(10),405);
}
begin(0,1);
weight(1,3);assert.equal(g(14),2);assert.equal(g(22),3);assert.equal(g(4),-4,'equal masses but unequal arms');
for(let i=0;i<12;i++)tick(32);assert(g(15)<0);assert.equal(g(5),0);
while(!g(18))tick(32);assert.equal(g(7),2);assert.equal(g(5),0);tick();
weight(1,5);assert.equal(g(4),0);idle(20);assert.equal(g(5),0,'balance not weighed yet');
for(let i=0;i<4;i++)tick(32);assert.equal(g(5),0);assert(g(16)>0);tick();assert.equal(g(24),1);assert.equal(g(16),0);assert.equal(g(5),0);
verify(1);for(let i=0;i<22;i++)tick(32,32|16|2|8);assert.equal(g(5),1,'held B cannot measure the next specimen');assert.equal(g(21),-1);
specimen(scaleTrial[1],1);assert.equal(g(0),2);assert.equal(g(10),270);
begin(0,1);for(let j=0;j<3;j++){while(g(18)===j)tick(32);tick();}assert.equal(g(0),3);assert.equal(g(7),0);assert.equal(g(5),0);
begin(0,1);idle(287);assert.equal(g(0),1);idle(1);assert.equal(g(0),4);
begin(0,1,1);idle(418);assert.equal(g(0),1);assert.equal(g(11),-1);
let seed=48941;for(let i=0;i<46;i++){begin(i%8,i%5===0?1:0,i%4===0?1:0);
 for(let f=0;f<365;f++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)&63,(seed>>>17)&63);}}
const n=spawnSync(exe,[],{input:queue.join('\n')+'\n',encoding:'utf8',maxBuffer:40*1024*1024});
assert.equal(n.status,0,n.stderr);const lines=n.stdout.trim().split('\n');assert.equal(lines.length,result.length);
for(let i=0;i<result.length;i++)assert.equal(lines[i],result[i],'native/WASM frame '+i);
console.log('Exact native / WASM '+result.length+' transitions; equal mass/unequal arms rejection, physical tilted and settled beam, release guard, all 8 rooms, and two clocks.');

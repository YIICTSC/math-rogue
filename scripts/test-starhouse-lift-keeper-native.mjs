import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {liftRooms,liftTrial} from './fixtures/starhouse-lift-keeper.mjs';
const [exe,file]=process.argv.slice(2),mod=new WebAssembly.Module(await readFile(file));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const core=new WebAssembly.Instance(mod).exports,queue=[],result=[],g=core.lift_get;
function record(v){result.push([v,...Array.from({length:25},(_,i)=>g(i))].join(' '));}
function begin(i=0,trial=0,host=0){queue.push('b '+[i,trial,host].join(' '));core.lift_begin(i,trial,host);record(0);}
function tick(mask=0,edge=mask){queue.push('t '+edge+' '+mask);const v=core.lift_tick(edge,mask);record(v);return v;}
function idle(n){for(let i=0;i<n;i++)tick();}
function waitTo(test,mask){for(let i=0;!test();i++){assert(i<140,'physical goal reachable');tick(mask);}}
function aim(x){waitTo(()=>g(2)===x,g(2)<x?2:1);}
function slide(x){const h=g(4);if(g(2)!==g(3))aim(g(3));waitTo(()=>g(3)===x,(g(3)<x?2:1)|32);assert.equal(g(4),h);}
function rise(y){waitTo(()=>g(4)<=y,16);}
function put(s,i,pressAgain=false){
 if(g(23))tick();
 assert.deepEqual([g(13),g(14),g(15)],s.slice(1));
 slide(s[1]);rise(37);assert.equal(g(17)&1,1);
 slide(s[2]);rise(23);assert.equal(g(17)&3,3);
 slide(s[3]);waitTo(()=>g(5)===i+1,16);
 if(pressAgain){
  const h=g(4);for(let j=0;j<9;j++)tick(16,0);assert.equal(g(4),h);assert.equal(g(5),i+1);
 }
}
for(const [i,room] of liftRooms.entries()){
 begin(i);for(const [j,s] of room.entries())put(s,j,j===0);
 assert.equal(g(0),2);assert.equal(g(5),3);assert.equal(g(10),420);
}
begin(0,1);rise(49);let h=g(4);idle(3);assert(g(4)>h);assert.equal(g(20),3);
begin(0,1);slide(40);assert.equal(g(4),55);waitTo(()=>g(19)===1,16);assert.equal(g(17),0);assert.equal(g(5),0);
begin(0,1);rise(37);waitTo(()=>g(19)===1,16);assert.equal(g(17),1);assert.equal(g(5),0);
begin(0,1);rise(37);slide(52);rise(23);waitTo(()=>g(19)===1,16);assert.equal(g(17),3);assert.equal(g(5),0,'no final physical cradle shortcut');
begin(0,1);for(const [i,s] of liftTrial.entries())put(s,i,i===0);assert.equal(g(0),2);assert.equal(g(10),280);
begin(0,1);slide(42);for(let i=1;i<=3;i++){waitTo(()=>g(19)===i,16);assert.equal(g(5),0);idle(14);}assert.equal(g(0),3);
begin(0,1);idle(287);assert.equal(g(0),1);idle(1);assert.equal(g(0),4);
begin(0,1,1);idle(420);assert.equal(g(0),1);assert.equal(g(11),-1);assert.equal(g(5),0);
let seed=81129;for(let i=0;i<43;i++){begin(i%8,i%5===0?1:0,i%3===0?1:0);
 for(let f=0;f<373;f++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)&63,(seed>>>18)&63);}}
const n=spawnSync(exe,[],{input:queue.join('\n')+'\n',encoding:'utf8',maxBuffer:40*1024*1024});
assert.equal(n.status,0,n.stderr);const lines=n.stdout.trim().split('\n');assert.equal(lines.length,result.length);
for(let i=0;i<result.length;i++)assert.equal(lines[i],result[i],'native/WASM frame '+i);
console.log('Exact native / WASM '+result.length+' transitions; vertical vs lateral, release/settling, early/mid/dock bypass refused, repeated hold, all 8 rooms, and two clocks.');

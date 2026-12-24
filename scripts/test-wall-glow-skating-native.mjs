import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [wasm,native]=process.argv.slice(2),bytes=await readFile(wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(bytes);
const g=e.skate_get,keys=[2,4,1,8],commands=[],snapshot=[];
function op(type,a=0,b=0){
 const s=type===0?(e.skate_begin(a,b),0):type===1?e.skate_step(a,b):(e.skate_end(),0);
 commands.push(type+' '+a+' '+b);snapshot.push([s,...Array.from({length:25},(_,i)=>g(i))].join(' '));return s;
}
function run(mask=0,edge=0,frames=1){let s=0;for(let i=0;i<frames;++i)s=op(1,mask,i?0:edge);return s;}
const brake=(n=5)=>run(32,0,n);
function approach(axis,where){
 const target=where*16,fc=axis===0?3:4,taps=axis===0?[1,2]:[4,8];
 let error=target-g(fc);
 for(let attempt=0;Math.abs(error)>29&&attempt<50;++attempt){
  const a=Math.abs(error),steps=a>306?6:a>165?4:a>75?3:2;
  run(error>0?taps[1]:taps[0],0,steps);brake();error=target-g(fc);
 }
 assert(Math.abs(error)<=29,'controlled alignment '+axis+' @'+where+' actual '+g(fc)/16);
}
function line(x=64,y=33){brake();approach(0,x);approach(1,y);}
function shoot(side,wantLit){
 const before=g(23),lit=g(8);
 for(let i=0;g(23)===before&&i<38;++i)run(keys[side],i===0?16:0);
 assert.equal(g(23),before+1);assert.equal(g(15),side);assert.equal(g(16),12);
 const vel=side%2===0?g(5):g(6);assert(side===0||side===3?vel<0:vel>0,'real reflection in the body');
 assert.equal(g(8),lit+(wantLit?1:0));
}
let lamps=0;
for(let scene=0;scene<=8;++scene){
 op(0,scene,scene===0?720:0);
 assert.equal(g(0),0);assert.equal(g(15),-1);assert.equal(g(24),1);
 run(0,16);assert(g(5)>0&&g(18)>0);brake();line();
 const need=g(9);
 for(let i=0;i<need;++i){
  const [side,at]=[g(12),g(13)];
  side%2===0?line(64,at):line(at,33);
  assert.equal(g(0),0);
  shoot(side,true);assert.equal(g(10),0);assert.equal(g(0),0);++lamps;
  brake(5);
 }
 assert.equal(g(8),need);assert.equal(g(12),-1);assert.equal(g(0),0,'lighting does not prematurely award a win');
 brake(10);assert.equal(g(0),0,'braking outside the mat cannot award a win');
 line();brake(12);assert.equal(g(24),1);assert.equal(g(0),1);assert(g(20)>=need*220);
}
assert.equal(lamps,31);
for(const scene of [0,1]){
 op(0,scene,0);
 for(let i=1;i<=3;++i){line();shoot(2,false);assert.equal(g(10),i);brake();}
 assert.equal(g(0),3);assert.equal(g(20),0);
}
op(0,0,0); // Slowly pressing against the wrong side is not a mistake or a point.
for(let i=0;i<60&&g(23)<1;++i){run(1,0,3);brake();}
assert(g(3)<9*16);assert(g(23)<=1);assert.equal(g(10),0);assert.equal(g(8),0);assert.equal(g(0),0);
op(0,0,60);run(0,64);run(2,0,100);assert.equal(g(1),0);assert.equal(g(3),1024);run(0,64);run(0,0,60);assert.equal(g(0),2);
op(0,0,0);run(0,0,1500);assert.equal(g(2),-1);assert.equal(g(0),0);op(2);assert.equal(g(0),2);
let seed=8638672;
for(let batch=0;batch<97;++batch){
 op(0,batch%9,batch%3?0:720);for(let j=0;j<300;++j){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  run([0,0,1,2,4,8,32,3,12,10][seed%10],[0,0,0,0,0,1,2,16,16,64][(seed>>>24)%10]);
 }
}
const n=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:18_000_000});assert.equal(n.status,0,n.stderr);
const result=n.stdout.trim().split('\n');assert.equal(result.length,snapshot.length);
for(let i=0;i<result.length;++i)assert.equal(result[i],snapshot[i],'matched state '+i);
console.log(`Wall-Glow Skating ${result.length} exact native/WASM states, ${lamps} true body rebounds and nine mat stops; SHA256 ${createHash('sha256').update(bytes).digest('hex')}`);

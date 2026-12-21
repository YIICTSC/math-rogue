import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms} from './fixtures/polaris-coil-ferry.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {coil_begin:b,coil_tick:t,coil_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:34},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function to(pred,cap=90,mask=0){for(let i=0;i<cap&&!pred();i++)tick(mask);assert(pred());}
function near(a,b){return Math.abs(a-b)<=5;}
function dockPair([wanted],i){
 assert.equal(g(5),i);assert.equal(g(33),i);assert.equal(g(15),wanted);
 if(g(4)!==wanted)tick(32,32);
 const cy=20+g(32)-48;to(()=>g(12)===cy,15,g(12)>cy?4:8);
 const l=g(24),r=g(25);
 to(()=>near(g(30),wanted?r:l)&&near(g(31),wanted?l:r),36,16);
 const p=g(18);const v=g(22);assert(v!==0);tick();assert(Math.abs(g(22))<Math.abs(v));
 to(()=>g(5)===i+1);assert.equal(g(13),3);
 assert(Math.abs(g(28)-g(29))<=8);assert.notEqual(g(18),p);
 if(!g(0))to(()=>!g(16),15);
}
for(let r=0;r<9;r++){
 begin(r);assert.equal(g(17),rooms[r].length);
 rooms[r].forEach(dockPair);assert.equal(g(0),1);assert(g(8)>=600);
}
begin(8);to(()=>g(3)===34,20,1);for(let k=0;k<18;k++)tick(16);
 to(()=>g(7)===1);assert.equal(g(13),1);assert.equal(g(5),0);
begin(8);tick(32,32);for(let tries=2;tries>0;tries--){for(let k=0;k<18;k++)tick(16);to(()=>g(7)===tries-1);assert.equal(g(13),0);if(tries>1)to(()=>!g(16),15);}
assert.equal(g(0),2);assert.equal(g(5),0);
begin(8);dockPair(rooms[8][0],0);to(()=>g(0)===3,361);assert.equal(g(5),1);
begin(8,1);for(let k=0;k<420;k++)tick();assert.equal(g(0),0);assert.equal(g(11),-1);assert.equal(g(7),2);assert.equal(g(5),0);
begin(8);tick(16);assert(g(22)<0&&g(23)>0);tick(32,32);tick(16);assert(g(22)>0&&g(23)<0);
let seed=0xb16b;
for(let ri=0;ri<9;ri++)for(let j=0;j<20;j++){
 begin(ri,j%2);let prev=0;for(let k=0;k<166;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,8,16,32,17][seed>>>29];tick(now,now&~prev);prev=now;}
 assert(g(3)>=12&&g(3)<=116);assert(g(12)>=14&&g(12)<=42);assert(g(7)>=0&&g(7)<=2);
 assert(g(5)<g(17)||g(0)===1);
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native and WASM at every physical step');
console.log('PASS eight original docks and genuine short, localized inertia/polarity/two-socket evidence, partial and wrong negative, dual clocks;',rows.length,'native/WASM states');
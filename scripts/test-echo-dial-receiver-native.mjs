import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms} from './fixtures/echo-dial-receiver.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {echo_begin:b,echo_tick:t,echo_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:22},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function to(pred,cap=90,mask=0){for(let i=0;i<cap&&!pred();i++)tick(mask);assert(pred());}
function prep(r,i){
 const [wanted]=rooms[r][i];assert.equal(g(5),i);assert.equal(g(20),i);assert.equal(g(4),wanted);
 for(let n=0;n<8&&g(3)!==wanted;n++){const f=g(3),dir=wanted<f?1:2;tick(dir|16,dir|16);tick();}
 assert.equal(g(3),wanted);
 for(let n=0;n<48&&Math.abs(g(13))>4;n++)tick(16|(g(13)>0?4:8));
 assert.equal(g(14),1);
}
function lock(r,i){
 prep(r,i);let before=g(12),wraps=0;
 for(let frame=0;frame<51&&g(5)===i;frame++){tick(32);const next=g(12);if(next<before)wraps++;before=next;}
 assert.equal(g(5),i+1);assert(g(18)>=16);assert(wraps>=2);assert.equal(g(15),2);
 if(!g(0))to(()=>!g(16),15);
}
for(let r=0;r<9;r++){begin(r);assert.equal(g(17),rooms[r].length);for(let i=0;i<rooms[r].length;i++)lock(r,i);assert.equal(g(0),1);assert(g(8)>=600);}
begin(8);const start=g(3);tick(2,2);assert.equal(g(3),start+3);begin(8);tick(18,18);assert.equal(g(3),start+1);
begin(8);prep(8,0);tick(8,8);tick(8,0);assert.equal(g(3),g(4));assert.equal(g(14),0);
to(()=>g(7)===1,40,32);assert.equal(g(15),0);assert.equal(g(5),0);
to(()=>g(0)===2,40,32);assert.equal(g(5),0);
begin(8);prep(8,0);to(()=>g(15)===1,20,32);assert(g(18)>0);const slipped=g(13)<0?4:8;tick(32|slipped,slipped);assert.equal(g(14),0);assert.equal(g(15),0);assert.equal(g(18),0);assert.equal(g(5),0);
begin(8);prep(8,0);tick(32,32);tick();assert.equal(g(15),0);assert.equal(g(5),0);to(()=>g(0)===3,365);
begin(8);lock(8,0);to(()=>g(0)===3,365);assert.equal(g(5),1);
begin(8,1);for(let k=0;k<420;k++)tick();assert.equal(g(0),0);assert.equal(g(11),-1);assert.equal(g(7),2);assert.equal(g(5),0);
let seed=0xb16b;
for(let ri=0;ri<9;ri++)for(let j=0;j<20;j++){
 begin(ri,j%2);let prev=0;for(let k=0;k<166;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,8,16,32,17][seed>>>29];tick(now,now&~prev);prev=now;}
 assert(g(3)>=2&&g(3)<=12);assert(g(6)>=0&&g(6)<96);assert(g(7)>=0&&g(7)<=2);assert(g(5)<g(17)||g(0)===1);
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native and WASM at every physical step');
console.log('PASS eight aerials and genuine short, coarse and fine input, actual phase slip breaks held coherence, rate-only and brief false, dual clocks;',rows.length,'native/WASM states');
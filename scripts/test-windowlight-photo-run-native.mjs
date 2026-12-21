import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms} from './fixtures/windowlight-photo-run.mjs';
const module=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {photo_begin:b,photo_tick:t,photo_get:g}=new WebAssembly.Instance(module,{}).exports;
const input=[],rows=[];
function tr(result){rows.push([result,...Array.from({length:34},(_,i)=>g(i))].join(' '));return result;}
function begin(r,host=0){b(r,r===8?1:0,host);input.push('b '+[r,r===8?1:0,host].join(' '));tr(0);}
function tick(mask=0,edge=0){input.push('t '+mask+' '+edge);return tr(t(mask,edge));}
function aimCode(code){for(let j=0;j<165&&!g(0)&&g(14)!==code;j++)tick();assert.equal(g(14),code);}
function alignY(y){for(let j=0;j<40&&g(12)!==y;j++)tick(g(12)>y?4:8);assert.equal(g(12),y);}
function snap([kind,plane,y],i){
 assert.equal(g(15),kind);assert.equal(g(20),plane);if(g(4)!==plane)tick(32,32);
 alignY(y);aimCode(4);tick(16,16);assert.equal(g(5),i+1);assert.equal(g(13),4);
}
for(let i=0;i<9;i++){
 begin(i);assert.equal(g(17),rooms[i].length);
 rooms[i].forEach(snap);assert.equal(g(0),1);assert(g(8)>=360);
}
begin(8);const f=g(18),n=g(22);for(let i=0;i<14;i++)tick(0);
assert.equal(f-g(18),7);assert.equal(n-g(22),14);
begin(8);tick(32,32);while(g(3)<84)tick(2);aimCode(3);assert.equal(g(16),1);tick(16,16);
assert.equal(g(13),3);assert.equal(g(7),1);assert.equal(g(5),0);
begin(8);aimCode(2);tick(16,16);assert.equal(g(13),2);assert.equal(g(7),1);tick();tick(16,16);assert.equal(g(0),2);assert.equal(g(8),0);
begin(8);snap(rooms[8][0],0);for(let k=0;k<361;k++)tick();assert.equal(g(0),3);assert.equal(g(5),1);
begin(8,1);for(let k=0;k<410;k++)tick();assert.equal(g(0),0);assert.equal(g(11),-1);tick(1,1);assert.equal(g(3),63);
begin(8);for(let k=0;k<35;k++)tick(8|2,k?0:8|2);assert.equal(g(12),48);assert.equal(g(3),99);
let seed=0xb16b;
for(let ri=0;ri<9;ri++)for(let j=0;j<20;j++){
 begin(ri,j%2);let prev=0;for(let k=0;k<166;k++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const now=[0,1,2,4,8,16,32,17][seed>>>29];tick(now,now&~prev);prev=now;}
 assert(g(3)>=7&&g(3)<=120);assert(g(12)>=15&&g(12)<=48);assert(g(7)>=0&&g(7)<=2);
 assert(g(5)<g(17)||g(0)===1);
}
const result=spawnSync(process.argv[2],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),rows.join('\n'),'native and WASM at every physical step');
console.log('PASS all eight five-photo routes and genuine short, differential speed, physical foreground refusal, wrong focal plane, dual clocks;',rows.length,'native/WASM states');
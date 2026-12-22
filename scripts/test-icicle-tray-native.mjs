import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [exe,wasm]=process.argv.slice(2),bytes=await readFile(wasm),module=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:w}=await WebAssembly.instantiate(module),queries=[],seen=[];
const g=i=>w.ice_get(i),samp=()=>Array.from({length:25},(_,i)=>g(i)).concat(Array.from({length:36},(_,i)=>g(100+i))).join(',');
const stage=(n=0,short=1,host=1)=>{queries.push('B '+[n,short,host].join(' '));w.ice_begin(n,short,host);seen.push(samp());};
const step=(edge=0,mask=edge)=>{queries.push('S '+edge+' '+mask);w.ice_tick(edge,mask);seen.push(samp());};
const wait=n=>{for(let i=0;i<n;i++)step();},cell=n=>String.fromCharCode(g(100+n));
const tray=x=>{while(g(3)!==x){const d=g(3)>x?1:2;step(d|32);assert.equal(g(21),1);step();}};
function select(i){
 while(g(2)%6!==i%6)step(g(2)%6<i%6?2:1);
 while(Math.floor(g(2)/6)!==Math.floor(i/6))step(g(2)<i?8:4);
}
function advanceUntil(ok,n=190){for(let i=0;i<n&&!ok();i++)step();assert(ok());}
function unclip(i){select(i);assert.equal(cell(i),'=');step(16);assert.equal(g(9),i);assert.equal(cell(i),'=');}
function clearTrial(){
 tray(1);unclip(13);assert.equal(g(6),0);wait(5);assert.equal(cell(13),'=');assert.equal(g(6),0);
 advanceUntil(()=>g(13)===2);
 assert.equal(g(14),2,'two adjacent cells physically descend together');
 assert.equal(g(6),0);assert.equal(g(0),1);
 advanceUntil(()=>g(6)===2);
 assert.equal(g(20),2);assert.equal(g(0),1,'one authentic receiving column alone does not win');
 tray(4);unclip(16);advanceUntil(()=>g(0)===2);assert.equal(g(20),18);assert(g(18)>0);
}
stage();const p0=g(2);tray(1);assert.equal(g(2),p0,'sliding tray does not move the support selector');
select(0);step(16);assert.equal(g(9),-1);assert.equal(g(11),0);assert.equal(g(6),0);
clearTrial();const points=g(18);
stage();unclip(13);advanceUntil(()=>g(0)===3);assert.equal(g(7),2);assert.equal(g(6),0);assert.equal(g(5),-1);assert.equal(g(18),0);
stage();wait(3900);assert.equal(g(5),-1);assert.equal(g(0),1);clearTrial();assert.equal(g(18),points);
stage(0,1,0);wait(995);assert.equal(g(0),4);assert.equal(g(18),0);
stage(1,0,1);assert(g(5)>0);tray(2);unclip(14);wait(120);
assert.equal(g(0),1);assert.equal(g(6),0);assert.equal(cell(20),'o');assert.equal(cell(26),'=');
unclip(26);advanceUntil(()=>g(6)===1);assert.equal(g(6),1);
for(let n=0;n<8;n++){
 stage(n,0,0);
 const supports=Array.from({length:36},(_,i)=>i).filter(i=>cell(i)==='=').sort((a,b)=>a%6-b%6||a-b);
 const goal=g(8);
 for(const i of supports){if(g(0)!==1)break;tray(i%6);unclip(i);wait(105);}
 assert.equal(g(0),2,'physical full rack '+(n+1));assert.equal(g(6),goal);assert.equal(g(7),0);
}
let rnd=337;
for(let r=0;r<8;r++){
 stage(r,0,r%2);
 for(let t=0;t<1684;t++){
  rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;
  const e=[0,1,2,4,8,16,33,34][rnd>>>29];
  step(t%3?e:0,e);
 }
}
const native=spawnSync(exe,{input:queries.join('\n')+'\n',encoding:'utf8',maxBuffer:30e6});
assert.equal(native.status,0,native.stderr);assert.deepEqual(native.stdout.trimEnd().split('\n'),seen);
console.log('Icicle Tray native/WASM exact '+seen.length+' transitions; all 8 racks; actual stack support/catch, two distinct receiving columns, real missed fall, timer/cut/late; '+bytes.length+' bytes, zero imports.');

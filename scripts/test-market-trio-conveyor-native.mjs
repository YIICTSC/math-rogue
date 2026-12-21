import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Trio} from './fixtures/market-trio-conveyor.mjs';
const [exe,wasm]=process.argv.slice(2),mod=await WebAssembly.compile(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:{trio_begin:boot,trio_tick:input,trio_get:at}}=await WebAssembly.instantiate(mod);
const commands=[],states=[];
const rec=(cmd,v)=>{commands.push(cmd);states.push([v,...Array.from({length:32},(_,i)=>at(i))].join(','));return v;};
const begin=(r,s=0,h=0)=>{boot(r,s,h);rec(`0 ${r} ${s} ${h}`,0);},tick=k=>rec('1 '+k,input(k));
const trio=offset=>[at(offset),at(offset+1),at(offset+2)];
function orient(c,fixLane=true,fixOrder=true){
 assert.equal(at(3),c.start);assert.deepEqual(trio(24),Trio.patterns[c.shape]);
 if(fixLane)for(let from=c.start;from!==c.lane;from+=c.lane>from?1:-1)tick(c.lane>from?8:4);
 if(fixOrder)for(let i=0;i<c.turn;i++)tick(16);
}
function dock(fast=1){let result=0;for(let frame=0;frame<200&&!result&&!at(12)&&at(9)>0;frame++)result=tick(fast);return result;}
for(let i=0;i<=8;i++){
 const short=i===8,a=short?Trio.short:Trio.full[i];
 begin(i,+short,+short);assert.equal(at(14),a.length);
 for(let k=0;k<a.length;k++){
  const final=k===a.length-1;
  const c=a[k];assert.equal(at(2),k);assert.equal(at(11),c.turn);
  orient(c);assert.deepEqual(trio(16),Trio.patterns[c.shape]);assert.equal(at(3),c.lane);assert.equal(at(5),k);
  assert.equal(dock(),final?1:0);assert.equal(at(5),k+1);
  while(at(12))tick(0);
 }
 assert.equal(at(0),1);assert.equal(at(8),short?160:220+i*25);
 assert.equal(tick(16),0,'never awards twice');
}
begin(0,1,1);orient(Trio.short[0],true,false);assert.equal(dock(),-1);assert.equal(at(0),2);assert.equal(at(5),0);
begin(0,1,1);orient(Trio.short[0],false,true);assert.equal(dock(),-1);assert.equal(at(0),2);assert.equal(at(5),0);
begin(0,1,1);assert.equal(at(4),-1);const start=at(9);tick(1);assert.equal(at(9),start-4);tick(32);assert.equal(at(9),start+13);
tick(32);assert.equal(at(9),start+12,'cannot apply the same brake twice');assert.equal(at(13),1);
orient({...Trio.short[0],start:1});assert.equal(dock(0),0);assert.equal(at(5),1);
begin(0,1,0);assert.equal(at(4),300);tick(16);assert.equal(at(4),299);
let s=195289;
for(let k=0;k<34;k++){
 begin(k%8,k%3===1?1:0,1);
 for(let i=0;i<480;i++){
  s=(Math.imul(s,1664525)+1013904223)>>>0;
  const key=[0,1,4,8,16,32,17,9][s>>>29],delivered=at(5),before=at(0);
  tick(key);assert(at(3)>=0&&at(3)<4);assert(at(11)>=0&&at(11)<3);
  if(!before&&at(5)!==delivered){assert.equal(at(3),at(10));assert.deepEqual(trio(16),trio(24));}
 }
}
const n=spawnSync(exe,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});assert.equal(n.status,0,n.stderr);
const a=n.stdout.trim().split('\n');assert.equal(a.length,states.length);for(let i=0;i<a.length;i++)assert.equal(a[i],states[i],'native/WASM difference step '+i);
console.log(`26 original shipments, nine boards, ${states.length} exact native/WASM transitions`);

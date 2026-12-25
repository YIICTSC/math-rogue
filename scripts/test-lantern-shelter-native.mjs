import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {steerLantern} from './fixtures/lantern-shelter-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm),{}),c=instance.exports,n=k=>c.lantern_get(k);
const commands=[],rows=[];
function snap(){rows.push(Array.from({length:157},(_,i)=>n(i)).join(' '));}
function begin(s,l){commands.push('b '+s+' '+l);c.lantern_begin(s,l);snap();}
function step(k=0,expired=0){
 const oldPurified=n(10),oldScore=n(18),oldLive=n(12);commands.push('t '+k+' '+expired);const status=c.lantern_tick(k,expired);snap();
 let live=0,p=0,g=0;
 for(let i=0;i<n(29);i++)live+=Number(!!(n(13)&(1<<i)));
 for(let i=0;i<5;i++)if(n(30+4*i)){g++;assert(n(33+4*i)>=0&&n(33+4*i)<44);}
 for(let i=0;i<20;i++)if(n(50+5*i)){p++;assert(n(51+5*i)>=0&&n(51+5*i)<128*256);assert(n(52+5*i)>=10*256&&n(52+5*i)<57*256);}
 assert.equal(n(12),live);assert.equal(n(14),g);assert.equal(n(15),Math.max(0,live-g));
 assert.equal(n(155),p);assert.equal(n(8)-n(9),p);assert.equal(n(9),n(10)+n(11));
 assert(n(12)<=oldLive&&n(10)>=oldPurified&&n(18)>=oldScore);
 if(status===1){assert(!n(3));assert(n(12)>0);assert.equal(n(8),n(7));assert.equal(n(9),n(7));}
 if(n(20)===1)assert.equal(n(12),0);
 return status;
}
function finish(center=false,limit=9000){for(let i=0;i<limit&&!n(0);i++)step(steerLantern(n,{center}));}
const solves=[];
for(const [s,l] of [[1,0],[1,1],...Array.from({length:8},(_,i)=>[0,i])]){
 begin(s,l);finish(false);assert.equal(n(0),1,'true finite protected wave '+s+':'+l);assert(n(10)>0&&n(12)>0);solves.push([s,l,n(12),n(10),n(18),n(5)]);
}
for(let i=0;i<2;i++){
 begin(1,i);finish(true);assert.equal(n(0),1);assert.equal(n(12),1,'even one real surviving shelter completes its wave');assert.equal(n(9),9);assert.equal(n(10),3);assert.equal(n(18),450);
}
// Slot limit, one edge per press and real release only after the light fades.
begin(1,0);step(16);step(0);step(16);
assert.equal(n(21),1);for(let i=0;i<5;i++)step(16);assert.equal(n(21),1,'held A does not generate more light');
step(0);step(16);step(0);step(16);assert.equal(n(14),3);assert.equal(n(15),0);
step(0);step(16);assert.equal(n(23),1);assert.equal(n(21),3);
const stamp=n(33);for(let i=0;i<10;i++)step();assert(n(33)>stamp,'light really expands over native frames');
for(let i=0;i<50;i++)step();assert.equal(n(14),0);assert.equal(n(22),3);assert.equal(n(15),3);step(16);assert.equal(n(21),4);
// Real shelter loss reduces capacity even when the other two slots existed.
begin(1,0);for(let i=0;i<900&&!(n(12)===1&&n(14)===0)&&!n(0);i++)step(steerLantern(n,{center:true}));
assert.equal(n(12),1);assert.equal(n(14),0);assert.equal(n(15),1);step(0);const d=n(23);step(16);assert.equal(n(14),1);step(0);step(16);assert.equal(n(23),d+1);assert.equal(n(14),1);
// Real partial purification, then actual closures; no timer used.
begin(1,0);for(let i=0;i<3000&&!n(0)&&n(10)<1;i++)step(steerLantern(n,{center:true}));assert.equal(n(10),1);
for(let i=0;i<3000&&!n(0);i++)step();assert.equal(n(0),2);assert.equal(n(20),1);assert.equal(n(12),0);assert(n(10)>0);
const at=n(5);for(let i=0;i<10;i++)step(31);assert.equal(n(5),at);
// Unlimited waiting, then a genuine protected wave, and external cutoff separately.
begin(1,1);for(let i=0;i<45*60+30;i++)step();assert.equal(n(4),0);assert.equal(n(0),0);finish(true);assert.equal(n(0),1);assert(n(6)>45*60);
begin(1,0);step(0,1);assert.equal(n(0),2);assert.equal(n(20),2);assert.equal(n(12),3);
// Endless is an actual open-ended route, not a ninth fixed wave, with genuine failure.
begin(0,8);finish(true,3000);assert.equal(n(0),0);assert.equal(n(3),1);assert.equal(n(7),0);assert(n(8)>100&&n(18)>1000&&n(12)>0);
for(let i=0;i<3000&&!n(0);i++)step();assert.equal(n(0),2);assert.equal(n(20),1);assert.equal(n(12),0);
let rng=0x128bcc;for(let j=0;j<12;j++){begin(j&1,j%9);for(let i=0;i<1100;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step((rng>>>19)&31);if(n(0))begin(j&1,(i+j)%9);}}
const r=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});assert.equal(r.status,0,r.stderr);assert.equal(r.stdout,rows.join('\n')+'\n');
console.log('PASS',rows.length,'exact native/WASM frames x157 fields; actual 8 full+2 short protected waves',JSON.stringify(solves),'one-of-three true success, capacity shrinks and replenishes, partial natural loss, 45s late win, host cutoff and actual endless');

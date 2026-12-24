import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {steerSeed} from './fixtures/seed-train-observatory-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm),{}),c=instance.exports,n=k=>c.seed_get(k);
const commands=[],rows=[];
function snap(){const a=Array.from({length:199},(_,i)=>n(i));rows.push(a.join(' '));return a}
function begin(s,l){commands.push('b '+s+' '+l);c.seed_begin(s,l);snap();}
function step(k=0,expired=0){
 const before=n(6);commands.push('t '+k+' '+expired);const status=c.seed_tick(k,expired);snap();
 assert.equal(n(5)+n(6),n(4));assert.equal(n(6),n(17));assert(n(8)>=0&&n(8)<=3);
 let active=0,heads=0;
 for(let i=0;i<n(4);i++){const u=30+i*5;if(!n(u))continue;active++;assert(n(u+1)>=1&&n(u+1)<14);assert(n(u+2)>=0&&n(u+2)<6);
  const parent=n(u+3);if(parent>=0){assert(parent<i&&n(30+parent*5),'active parent, no dangling chain');}else heads++;
 }
 assert.equal(active,n(5));assert.equal(heads,n(13));
 if(n(6)>before)assert(n(28)>0&&n(29)>=0&&n(29)<6,'actual collected cell');
 if(status===1){assert.equal(n(5),0);assert.equal(n(6),n(4));}
 return status;
}
function finish(max=6000){for(let i=0;i<max&&!n(0);i++)step(steerSeed(n));}
const solves=[];
for(const [s,l] of [[1,0],[1,1],...Array.from({length:8},(_,i)=>[0,i])]){
 begin(s,l);finish();assert.equal(n(0),1,'actual recovery wave '+s+':'+l);assert(n(12)>=1);assert(n(15)>=n(4));assert(n(14)>0);solves.push([s,l,n(6),n(9),n(10),n(12),n(14),n(26)]);
}
// Exact middle individual, not an arbitrary enemy or a fake score.
begin(1,0);step(16);for(let i=0;i<12;i++)step(i===0?16:0);
assert.equal(n(6),1);assert.equal(n(24),2);assert.equal(n(12),1);assert.equal(n(13),2);
assert.equal(n(30+2*5),0);assert.equal(n(30+3*5+3),-1);assert.equal(n(100+2*14+12),1);
assert.equal(n(15),1);assert.equal(n(9),120);assert.equal(n(21),3);
const previous=n(6);for(let i=0;i<14;i++)step(i===0?16:0);
assert.equal(n(6),previous,'light clears the created pot before harvesting behind it');assert.equal(n(100+2*14+12),0);assert(n(26)>0);
// Genuine boundary and trellis hit both reverse a head and step toward the tray.
begin(1,0);step(16);let boundary=false,pillar=false;
for(let i=0;i<700&&!n(0);i++){
 const old=Array.from({length:199},(_,j)=>n(j));step();
 if(n(25)>old[25])for(let j=0;j<n(4);j++){
  const p=30+j*5;if(!old[p]||old[p+3]>=0||!n(p)||n(p+1)>=old[p+1])continue;
  const nr=old[p+2]+old[p+4];if(nr<0||nr>=6){boundary=true;assert.equal(n(p+4),-old[p+4]);}
  else if(old[100+nr*14+old[p+1]]){pillar=true;assert.equal(n(p+4),-old[p+4]);}
 }
 if(boundary&&pillar)break;
}
assert(boundary&&pillar,'real head reversals on both wall and pillar');
// Lose after a real middle recovery, not because a timer expires.
begin(1,0);step(16);for(let i=0;i<12;i++)step(i===0?16:0);for(let i=0;i<3000&&!n(0);i++)step();
assert.equal(n(0),2);assert.equal(n(19),1);assert.equal(n(6),1);assert.equal(n(5),3);assert.equal(n(8),0);assert.equal(n(18),3);
const ended=n(10);for(let i=0;i<20;i++)step(28);assert.equal(n(10),ended);
// Infinite waiting before play and real late success. Host cutoff is separate.
begin(1,1);for(let i=0;i<45*60+30;i++)step();assert.equal(n(0),0);assert.equal(n(3),0);assert.equal(n(10),0);finish();assert.equal(n(0),1);assert(n(11)>45*60);
begin(1,0);step(0,1);assert.equal(n(0),2);assert.equal(n(19),2);assert.equal(n(6),0);
let rng=0x77ab22;for(let j=0;j<12;j++){begin(j&1,j%8);for(let i=0;i<1300;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step((rng>>>16)&28);if(n(0))begin(j&1,(i+j)%8);}}
const r=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});assert.equal(r.status,0,r.stderr);assert.equal(r.stdout,rows.join('\n')+'\n');
console.log('PASS',rows.length,'exact native/WASM frames x199 fields; eight full plus two short actual recoveries',JSON.stringify(solves),'middle pot+split, pot cleared before next hit, two actual head-turn types, partial real loss, late unlimited clear and host cutoff');

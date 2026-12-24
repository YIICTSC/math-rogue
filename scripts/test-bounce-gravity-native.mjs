import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {steer} from './fixtures/bounce-gravity-rush-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm),{}),c=instance.exports;
const n=k=>c.bounce_get(k);const commands=[],rows=[];
function snapshot(){rows.push(Array.from({length:37},(_,i)=>n(i)).join(' '))}
function begin(s,l){commands.push('b '+s+' '+l);c.bounce_begin(s,l);snapshot()}
function step(k=0,expired=0){const before=[n(3),n(5)];commands.push('t '+k+' '+expired);const state=c.bounce_tick(k,expired);snapshot();
 assert(n(6)>=7*256&&n(6)<=121*256);assert(n(7)>=15*256&&n(7)<=56*256);
 assert(Math.abs(n(8))<=650&&Math.abs(n(9))<=1180);assert(n(10)>=0&&n(10)<=3);
 if(n(3)>before[0]){
  assert.equal(n(3),before[0]+1);
  assert.equal(n(7),(before[1]>0?56:15)*256,'seal physically inked at active surface');
  if(state!==1)assert.equal(n(5),-before[1],'reversal happens only after an actual seal');
 }
 return state;
}
function finish(heat=false,limit=10000){
 let lastWalls=n(17);
 for(let i=0;i<limit&&!n(0);i++){
  const target=heat?n(n(5)>0?25:26):n(21+n(3));
  const k=heat?steer(n,target,1e9):steer(n,target,lastWalls);
  lastWalls=n(17);step(k);
 }
}
const solves=[];
for(const [s,l] of [[1,0],[1,1],...Array.from({length:8},(_,i)=>[0,i])]){
 begin(s,l);finish();assert.equal(n(0),1,'each route is clearable using normal controls '+s+':'+l);
 assert.equal(n(3),s?3:4);assert(n(11)>=400&&n(16)>=3);solves.push([s,l,n(12),n(10),n(11)]);
}
for(const [s,l] of [[1,0],[1,1],[0,6],[0,7]]){
 begin(s,l);finish(true);assert.equal(n(0),2,'must fail physically on heat contacts');assert.equal(n(10),0);assert.equal(n(20),1);
 const elapsed=n(12);for(let i=0;i<10;i++)step(63);assert.equal(n(12),elapsed,'terminal state never advances');
}
begin(1,0);for(let i=0;i<200&&!n(17);i++)step(1);
 assert(n(17)>0&&n(13)===1,'side wall really reflips x momentum and arms jump');
 const g=n(5);step(16);assert.equal(n(18),1);assert.equal(n(13),0);assert(n(9)*g<0,'jump opposes current gravity');step(16);assert.equal(n(18),1,'held button does not generate repeat jumps');
begin(1,0);for(let i=0;i<15;i++)step(2);let vx=Math.abs(n(8));step(32);assert(Math.abs(n(8))<vx,'brake lowers actual acceleration state');
begin(1,0);for(let i=0;i<45*60+5;i++)step();assert.equal(n(0),0,'jikkuri never times out');finish();assert.equal(n(0),1);assert(n(12)>45*60,'late actual win');
begin(1,0);step(0,1);assert.equal(n(0),2);assert.equal(n(20),2);assert.equal(n(12),0);
let rng=0x22335577;for(let j=0;j<12;j++){
 begin(j&1,j%8);
 for(let i=0;i<1350;i++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  step((rng>>>18)&63);
  if(n(0))begin(j&1,(i+j)%8);
 }
}
const nativeResult=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(nativeResult.status,0,nativeResult.stderr);assert.equal(nativeResult.stdout,rows.join('\n')+'\n');
console.log('PASS',rows.length,'exact native/WASM frames x37 fields; all 8 full + 2 trial route solves',JSON.stringify(solves),'heat loss, wall jump, brake, host cutoff, after-45s clear');

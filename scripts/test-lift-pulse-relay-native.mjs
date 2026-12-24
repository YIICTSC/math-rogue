import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {planFlight} from './fixtures/lift-pulse-relay-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm),{}),c=instance.exports,n=k=>c.relay_get(k);
const commands=[],rows=[];
function snapshot(){rows.push(Array.from({length:31},(_,i)=>n(i)).join(' '))}
function begin(s,l){commands.push('b '+s+' '+l);c.relay_begin(s,l);snapshot()}
function step(k=0,expired=0){
 const count=n(10),side=n(5),started=n(3),oldAge=n(12),oldVy=n(9),oldPressed=n(26),oldJumps=n(15);
 commands.push('t '+k+' '+expired);const status=c.relay_tick(k,expired);snapshot();
 assert(n(6)>=n(27)&&n(6)<=n(28));assert(n(7)>=n(29)&&n(7)<=n(30));
 if(started&&(!status||n(10)>count)&&!expired&&oldAge<n(12)){
  const jump=!!(k&16)&&!oldPressed;
  assert.equal(n(15),oldJumps+Number(jump));
  assert.equal(n(9),Math.max(-510,Math.min(800,(jump?-510:oldVy)+27)));
 }
 if(n(10)>count){
  assert.equal(n(10),count+1);assert.equal(n(6),side?n(28):n(27),'physical receiving side reached');
  assert(Math.abs(n(7)-n(18+side))<=n(22)+512+128,'physical rail overlap (narrowing on contact)');
  if(!status){assert.equal(n(5),1-side,'alternating receiver');assert(Math.sign(n(8))===(n(5)?1:-1));}
 }
 return status;
}
function finish(limit=20){
 for(let i=0;i<limit&&!n(0);i++){
  const p=planFlight(n);assert(p.length,'real vertical trajectories must exist');
  for(const k of p){step(k);if(n(0))break;}
 }
}
const solves=[];
for(const [s,l] of [[1,0],[1,1],...Array.from({length:8},(_,i)=>[0,i])]){
 begin(s,l);step(16);finish();assert.equal(n(0),1,'ordinary one-button route '+s+':'+l);
 assert.equal(n(10),n(4));assert(n(11)>=100*n(4)&&n(11)<=120*n(4));solves.push([s,l,n(10),n(11),n(12),n(15)]);
}
// True rail miss, ceiling and floor losses, not fabricated timers.
begin(1,0);step(16);let bad=planFlight(n,{miss:true});assert(bad.length);for(const k of bad)step(k);assert.equal(n(0),2);assert.equal(n(17),1);assert.equal(n(10),0);
let ended=n(12);for(let i=0;i<20;i++)step(16);assert.equal(n(12),ended);
begin(1,0);step(16);for(let i=0;i<180&&!n(0);i++)step();assert.equal(n(0),2);assert.equal(n(17),3);
begin(1,0);step(16);for(let i=0;i<180&&!n(0);i++)step(i%2?16:0);assert.equal(n(0),2);assert.equal(n(17),2);
// A held through launch cannot retrigger itself. Other controls are not
// steering, braking, jumping, moving the pads, or incrementing the score.
begin(1,0);step(16);for(let i=0;i<8;i++)step(16);assert.equal(n(15),0);
step(0);step(16);assert.equal(n(15),1);
const start=()=>{begin(1,0);step(16);};start();for(let i=0;i<18;i++)step(i===8?16:0);const exact=Array.from({length:31},(_,i)=>n(i));
start();for(let i=0;i<18;i++)step((i===8?16:0)|47);assert.deepEqual(Array.from({length:31},(_,i)=>n(i)),exact);
// Untimed mode may wait at the ready prompt indefinitely, then genuinely
// starts and clears. Host timeout is separate and never reports a false hit.
begin(1,1);for(let i=0;i<45*60+35;i++)step();assert.equal(n(0),0);assert.equal(n(3),0);assert.equal(n(12),0);step(16);finish();assert.equal(n(0),1);assert(n(13)>45*60);
begin(1,0);step(0,1);assert.equal(n(0),2);assert.equal(n(17),4);assert.equal(n(10),0);
let rng=0x7476162;for(let j=0;j<11;j++){
 begin(j&1,j%8);for(let i=0;i<1250;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step((rng>>>19)&63);if(n(0))begin(j&1,(j+i)%8)}
}
const result=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(result.status,0,result.stderr);assert.equal(result.stdout,rows.join('\n')+'\n');
console.log('PASS',rows.length,'exact native/WASM frames x31 fields, 8 full/2 trials solved using only A',JSON.stringify(solves),'real rail/ceiling/floor losses; held button and non-A inert; 45s ready then real clear; host cutoff');

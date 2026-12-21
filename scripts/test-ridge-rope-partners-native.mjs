import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {ridgeMaps,ridgeFields,ropeState,ropeOracle} from './fixtures/ridge-rope-partners.mjs';
const [native,web]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(web));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=(await WebAssembly.instantiate(mod)).exports;
const input=[],out=[];let s;
function record(){
 out.push(ridgeFields.map((p,i)=>{assert.equal(w.rope_get(i),s[p],p+' stage '+s.stage+' tick '+s.tick);return s[p];}).join(','));
}
function boot(stage,host=false){
 s=ropeState(stage,host);const trial=+(stage===8);
 input.push('0 '+(trial?0:stage)+' '+trial+' '+ +host);w.rope_begin(trial?0:stage,trial,+host);record();
}
function tick(down=0,held=down){
 input.push('1 '+held+' '+down+' 0');assert.equal(w.rope_tick(held,down),ropeOracle(s,down));record();
}
function play(seq){for(const p of seq){tick(p);tick();}}
assert.equal(new Set(ridgeMaps.map(x=>x.rows.join(''))).size,9);
for(let i=0;i<9;i++){
 boot(i,true);play(ridgeMaps[i].plan);assert.equal(s.phase,1);assert(s.score>=210);
 assert.deepEqual([s.p0,s.p1],ridgeMaps[i].goal);assert.deepEqual([s.fuel0,s.fuel1],ridgeMaps[i].stats.fuel);
 assert(s.steps>=7&&s.swaps>=1,'two real hikers move, not a coupled actuator');
}
boot(8,true);play([2]);assert.equal(s.steps,0);assert.equal(s.preview,7);assert.equal(s.fuel0,6);
play([16,2]);assert.equal(s.p0,7);assert.equal(s.p1,12);assert.equal(s.preview,8);assert.equal(s.reason,2);assert.equal(s.nextspan,5);assert.equal(s.max,4);assert.equal(s.cost,2);assert.equal(s.fuel0,4);play([16]);assert.equal(s.steps,1);assert.equal(s.fuel0,4);
play(ridgeMaps[8].plan.slice(2));assert.equal(s.phase,1);
boot(8,true);play([8,16]);assert.equal(s.reason,1);assert.equal(s.steps,0);assert.equal(s.fuel0,6);
boot(8,true);play([2,16,1,16,2,16,1,16]);assert.equal(s.phase,2);assert.equal(s.loss,1);assert.equal(s.fuel0,0);assert.equal(s.p0,6);
boot(8,true);play([2,32,16]);assert.equal(s.steps,0);assert.equal(s.lead,1);assert.equal(s.preview,-1);
boot(8,true);play(ridgeMaps[8].plan.slice(0,-2));assert.equal(s.phase,0);assert(s.p0===s.goal0||s.p1===s.goal1);assert(s.p0!==s.goal0||s.p1!==s.goal1);
boot(8,true);for(let i=0;i<380;i++)tick();assert.equal(s.phase,0);assert.equal(s.left,-1);play([2,16]);assert.equal(s.p0,7);
boot(8,false);play([2]);for(let i=0;i<400;i++)tick();assert.equal(s.phase,3);assert.equal(s.tick,360);assert.equal(s.steps,0);
let seed=0x29ad18;for(let i=0;i<172;i++){boot(i%9,!!(i&1));let prev=0;for(let j=0;j<172;j++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const keys=seed&63;tick(keys&~prev,keys);prev=keys;}}
const q=spawnSync(native,{encoding:'utf8',input:input.join('\n')+'\n',maxBuffer:25*1024*1024});assert.equal(q.status,0,q.stderr);assert.deepEqual(q.stdout.trim().split('\n'),out);
console.log('PASS Ridge Rope '+out.length+' exact native/WASM/oracle states; all 9 authored trails, affordable taut rope refusal and reroute, real exhaustion, and both clocks.');

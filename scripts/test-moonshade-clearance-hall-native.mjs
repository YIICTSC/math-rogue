import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {moonshadeRoutes,moonshadeFields,hallState,hallOracle} from './fixtures/moonshade-clearance-hall.mjs';
const [native,web]=process.argv.slice(2), mod=await WebAssembly.compile(await readFile(web));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=(await WebAssembly.instantiate(mod)).exports,input=[],out=[];let s;
function record(){
 out.push(moonshadeFields.map((p,i)=>{assert.equal(w.hall_get(i),s[p],p+' stage '+s.stage+' tick '+s.tick);return s[p];}).join(','));
}
function boot(stage,host=false){
 s=hallState(stage,host);const trial=+(stage===8);
 input.push('0 '+stage+' '+trial+' '+ +host);w.hall_begin(stage,trial,+host);record();
}
function tick(pressed=0,held=pressed){
 input.push('1 '+held+' '+pressed+' 0');assert.equal(w.hall_tick(held,pressed),hallOracle(s,held,pressed));record();
}
const play=seq=>{for(const k of seq){tick(k);tick();}};
assert.equal(new Set(moonshadeRoutes.map(x=>x.rows.join('')+x.start)).size,9);
for(let i=0;i<9;i++){
 const m=moonshadeRoutes[i];boot(i,true);play(m.solution);
 assert.equal(s.phase,1);assert.equal(s.marks,s.required);assert.equal(s.passes,3);assert(s.crawl>=4);assert(s.score>=260);assert(s.steps<m.limit);
}
boot(8,true);play([2]);assert.equal(s.pos,10);assert.equal(s.steps,0);assert.equal(s.evt,5);
play([32,2,32]);assert.equal(s.low,1);assert.equal(s.pos,11);assert.equal(s.standno,1);assert.equal(s.passes,0);assert.equal(s.evt,4);
play([2,2,16]);assert.equal(s.passes,1);assert.equal(s.pos,13);assert.equal(s.marks,0);assert.equal(s.wrong,1);assert.equal(s.evt,6);
play([32,16]);assert.equal(s.marks,1);assert.equal(s.phase,0);
play([2,32,2,2,2,32,16]);assert.equal(s.phase,1);
boot(8,true);play([32,2,1,32]);assert.equal(s.steps,2);assert.equal(s.passes,0);assert.equal(s.low,0);assert.equal(s.pos,10);assert.equal(s.marks,0);
boot(8,true);play([32]);tick(2);for(let j=0;j<13;j++)tick(0,2);tick();assert.equal(s.pos,13);assert.equal(s.crawl,3);assert.equal(s.passes,1);
boot(8,true);for(let i=0;i<10;i++)play([1,2]);assert.equal(s.phase,2);assert.equal(s.steps,20);assert.equal(s.marks,0);
boot(8,true);for(let i=0;i<372;i++)tick();assert.equal(s.phase,0);assert.equal(s.left,-1);play([32,2]);assert.equal(s.arch,1);
boot(8,false);for(let i=0;i<400;i++)tick();assert.equal(s.phase,3);assert.equal(s.tick,270);assert.equal(s.marks,0);
let seed=0x9412ac;for(let i=0;i<158;i++){boot(i%9,!!(i&1));let prev=0;for(let j=0;j<188;j++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const keys=seed&63;tick(keys&~prev,keys);prev=keys;}}
const processResult=spawnSync(native,{encoding:'utf8',input:input.join('\n')+'\n',maxBuffer:24*1024*1024});
assert.equal(processResult.status,0,processResult.stderr);assert.deepEqual(processResult.stdout.trim().split('\n'),out);
console.log('PASS Moonshade '+out.length+' exact native/WASM/oracle states; all 9 unique surveys, low clearance rejection and recovery, backwards exit, crouch stamp refusal, hold and two clocks.');

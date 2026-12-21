import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {saltwindHarbors,saltFields,saltState,saltOracle,saltRead} from './fixtures/saltwind-barter-ports.mjs';
const [native,web]=process.argv.slice(2), mod=await WebAssembly.compile(await readFile(web));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=(await WebAssembly.instantiate(mod)).exports,inputs=[],answers=[];let s;
function collect(){answers.push(saltFields.map((k,i)=>{const v=saltRead(s,k);assert.equal(w.salt_get(i),v,k+' room '+s.stage+' tick '+s.tick);return v;}).join(','));}
function boot(i,host=false){s=saltState(i,host);const trial=+(i===8);inputs.push('0 '+i+' '+trial+' '+ +host);w.salt_begin(i,trial,+host);collect();}
function tick(edge=0,held=edge){inputs.push('1 '+held+' '+edge+' 0');assert.equal(w.salt_tick(held,edge),saltOracle(s,held,edge));collect();}
const play=seq=>{for(const k of seq){tick(k);tick();}};
assert.equal(new Set(saltwindHarbors.map(h=>h.map.join(''))).size,9);
for(let i=0;i<9;i++){boot(i,true);play(saltwindHarbors[i].route);assert.equal(s.phase,1);assert.equal(s.posts,1);assert(s.trades>=2);assert.deepEqual(s.cargo.slice().sort(),saltwindHarbors[i].need);assert(s.score>=260);}
boot(8,true);play([2,16]);assert.equal(s.trades,1);assert.equal(saltRead(s,'ask'),1);assert.equal(saltRead(s,'give'),2);assert.deepEqual(s.cargo,[1,0]);
play([32,16]);assert.equal(s.denied,1);assert.equal(saltRead(s,'stock'),1);assert.deepEqual(s.cargo,[1,0]);
play([32,16,16]);assert.equal(s.denied,2);assert.equal(saltRead(s,'stock'),2);assert.equal(saltRead(s,'ask'),-1);assert.deepEqual(s.cargo,[2,0]);
play([2,2,2,2,2,4]);assert.equal(s.pos,6);assert.equal(s.posts,0);play([16]);assert.equal(s.evt,6);assert.equal(s.posts,0);assert.equal(s.phase,0);
boot(8,true);play(saltwindHarbors[8].route.slice(0,-1));assert.equal(saltRead(s,'pair'),1);assert.equal(s.posts,0);assert.equal(s.phase,0);play([16]);assert.equal(s.phase,1);
boot(8,true);for(let i=0;i<10;i++)play([2,1]);assert.equal(s.phase,2);assert.equal(s.steps,20);assert.equal(s.posts,0);
boot(1,true);play(saltwindHarbors[1].route);assert(s.drift>0);
boot(8,true);for(let j=0;j<378;j++)tick();assert.equal(s.left,-1);assert.equal(s.phase,0);play([2,16]);assert.equal(s.trades,1);
boot(8,false);for(let j=0;j<430;j++)tick();assert.equal(s.phase,3);assert.equal(s.tick,270);assert.equal(s.posts,0);
let seed=0x31c8df;for(let i=0;i<160;i++){boot(i%9,!!(i&1));let prev=0;for(let j=0;j<188;j++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const k=seed&63;tick(k&~prev,k);prev=k;}}
const p=spawnSync(native,{encoding:'utf8',input:inputs.join('\n')+'\n',maxBuffer:24*1024*1024});assert.equal(p.status,0,p.stderr);assert.deepEqual(p.stdout.trim().split('\n'),answers);
console.log('PASS Saltwind '+answers.length+' exact native/WASM/oracle states; nine original maps, live stock change, refusal and depletion, different carried kinds, sail-through prevention, current and both clocks.');

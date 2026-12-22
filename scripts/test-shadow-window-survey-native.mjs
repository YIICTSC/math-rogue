import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {shadowSurveyRoutes,shadowSurveyShort,shadowSurveyBlocked} from './fixtures/shadow-window-survey-rush-driver.mjs';
const names=["phase","age","pos","marker","gate","marked","ink","left","event","serial","steps","score","room","view","range","blocked","used","station","lever"], commands=[],expected=[];
const binary=process.argv[3],mod=new WebAssembly.Module(readFileSync(binary));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
assert.deepEqual(WebAssembly.Module.exports(mod).filter(x=>x.kind==='function').map(x=>x.name),['shadow_begin','shadow_tick','shadow_get']);
const E=new WebAssembly.Instance(mod).exports;
function state(out){const data=names.map((_,i)=>E.shadow_get(i));expected.push([out,...data].join(' '));return Object.fromEntries(names.map((k,i)=>[k,data[i]]));}
function begin(r,s=0,h=0){commands.push(`B ${r} ${s} ${h}`);E.shadow_begin(r,s,h);return state(0);}
function frame(k){commands.push(`T ${k}`);return state(E.shadow_tick(k));}
function route(list){let s;for(const k of list)s=frame(k);return s;}
assert.equal(shadowSurveyRoutes.length,8);
for(const [i,r] of shadowSurveyRoutes.entries()){
 const early=begin(i);assert.equal(early.room,i);assert.equal(early.left,-1);
 const main=route(r);assert.equal(main.phase,1);assert.equal(main.marked,3);assert.equal(main.ink,3);assert.equal(main.used,2);
 assert.equal(main.score,300+10*i);
 assert.equal(frame(16).used,2);
}
for(const external of [0,1]){
 let s=begin(0,1,external);assert.equal(s.left,external?-1:360);
 s=route(shadowSurveyShort.slice(0,-1));assert.equal(s.pos,53);assert.equal(s.station,2);assert.equal(s.view,1);assert.equal(s.marked,1);
 s=frame(16);assert.equal(s.phase,1);assert.equal(s.score,300);assert.equal(s.marked,3);
 begin(0,1,external);s=route(shadowSurveyBlocked.slice(0,2));
 assert.equal(s.view,1);s=route(shadowSurveyBlocked.slice(2,5));assert.equal(s.view,0);
 s=frame(16);assert.equal(s.ink,2);assert.equal(s.marked,0);
 s=route([16,16]);assert.equal(s.phase,2);assert.equal(s.marked,0);assert.equal(s.blocked,3);
 begin(0,1,external);s=route([16,16,32]);assert.equal(s.ink,3);assert.equal(s.marked,0);assert.equal(s.gate,0);
 begin(0,1,external);s=route([2,4,16,16]);assert.equal(s.marked,1);assert.equal(s.used,1);assert.equal(s.phase,0);
}
begin(0,1,0);assert.equal(route(Array(359).fill(0)).phase,0);assert.equal(frame(0).phase,3);
begin(0,1,1);assert.equal(route(Array(1290).fill(0)).phase,0);assert.equal(route(shadowSurveyShort).phase,1);
let rng=20261222;
const bits=[0,1,2,4,8,16,32,3,12,48];
for(let i=0;i<54;i++){
 begin(i%8,i%3!==0?1:0,i%2);
 for(let j=0;j<420;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;frame(bits[(rng>>>13)%bits.length]);}
}
const native=spawnSync(process.argv[2],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:10*1024*1024});
assert.equal(native.status,0,native.stderr);
const got=native.stdout.trim().split('\n');
assert.equal(got.length,expected.length);
for(let i=0;i<expected.length;i++)assert.equal(got[i],expected[i],`state ${i} / ${commands[i]}`);
console.log(`Actual 8 courses and short, wrong/stale rail and double stamp guards, intrinsic loss, independent clock; ${expected.length} matching native/WASM transitions, ${readFileSync(binary).length} bytes and no imports.`);

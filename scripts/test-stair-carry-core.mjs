import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {beginCarry,oracleCarry,planStairs,decodeCarry,assertCarryGeometry} from './fixtures/stair-carry-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm,'native and wasm required');
const {instance:{exports:c}}=await WebAssembly.instantiate(readFileSync(wasm),{});
const lines=[],expected=[];let state;
function setup(level,short=0,untimed=0){state=beginCarry(level,short,untimed);lines.push('B '+level+' '+(+!!short)+' '+(+!!untimed));expected.push(state);}
function step(mask){state=oracleCarry(state,mask);assertCarryGeometry(state,assert);lines.push('T '+mask);expected.push(state);return state;}
const solutions=[];
for(let lev=0;lev<8;lev++){
 setup(lev);assert.equal(planStairs(state,[1,2,4,8]).inputs,null,'no exit without box manipulation '+lev);
 const plan=planStairs(state);assert(plan.inputs&&plan.inputs.length<state.limit,'solvable '+lev);
 for(const a of plan.inputs)step(a);
 assert.equal(state.phase,1);assert.equal(state.x,state.exit);assert(state.lifts>0&&state.places>0&&state.climbs>0&&state.carried>0,'physical mechanics all required');assert.equal(state.moves,plan.inputs.length);
 solutions.push({level:lev+1,steps:state.moves,explored:plan.explored,lift:state.lifts,place:state.places,climb:state.climbs,reclaims:state.reclaims,falls:state.falls});
 for(let i=0;i<20;i++)step(63);assert.equal(state.phase,1);
}
setup(0,1,1);for(let i=0;i<500;i++)step(0);assert.equal(state.started,0);assert.equal(state.phase,0);assert.equal(state.left,-1);
step(4);assert.equal(state.moves,1); // Initial box permits one step, not enough to reach exit.
step(2);step(16); // deliberate real actions; restart for the canonical carry.
setup(0,1,1);for(const a of [16,32,16,2,2,2,32,4])step(a);
assert.equal(state.reclaims,1);assert.equal(state.x,5);assert.equal(state.height,2);assert.equal(state.held,0);assert.equal(state.climbs,1);assert(state.carried>=3);
for(const a of planStairs(state).inputs)step(a);assert.equal(state.phase,1);
setup(0,1,1);for(let i=0;i<36;i++)step(8);assert.equal(state.phase,2);assert.equal(state.reason,1);assert.equal(state.moves,36);assert.equal(state.x,1);assert.equal(state.started,1);assert.equal(state.left,-1);
setup(0,1,0);for(let i=0;i<299;i++)step(0);assert.equal(state.phase,0);step(0);assert.equal(state.phase,3);assert.equal(state.reason,2);assert.equal(state.moves,0);
let seed=104729;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let i=0;i<70;i++){setup(i%8,i%3===0,i%2);for(let j=0;j<200;j++){step(random()%64);if(state.phase)break;}}
const cmds=lines.join('\n')+'\n',proc=spawnSync(native,[],{input:cmds,encoding:'utf8',maxBuffer:24*1024*1024});assert.equal(proc.status,0,proc.stderr);
const actual=proc.stdout.trim().split('\n');assert.equal(actual.length,lines.length);
for(let i=0;i<lines.length;i++){
 const line=lines[i].split(' ');if(line[0]==='B')c.carry_begin(...line.slice(1).map(Number));else c.carry_tick(+line[1]);
 const wasmRaw=Array.from({length:96},(_,k)=>c.carry_get(k)),nativeRaw=actual[i].split(' ').map(Number);
 assert.deepEqual(nativeRaw,wasmRaw,'native/WASM exact '+i);assert.deepEqual(decodeCarry(wasmRaw),expected[i],'occupancy oracle '+i+' '+lines[i]);
}
console.log(JSON.stringify({transitions:lines.length,fields:96,solutions},null,2));

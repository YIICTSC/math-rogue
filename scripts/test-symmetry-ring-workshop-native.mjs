import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {make,tick,vector,goal,plans} from './fixtures/symmetry-ring-workshop-reference.mjs';
const [native,wasm]=process.argv.slice(2),{instance:{exports:core}}=await WebAssembly.instantiate(await readFile(wasm),{});
const inputs=[],answers=[];let state,transitions=0,wins=0,losses=0,wraps=0,folds=0,swaps=0,held=0,previews=0;
function verify(){
 const row=vector(state),wasmRow=[...Array.from({length:42},(_,i)=>core.ring_get(i)),...Array.from({length:28},(_,i)=>core.ring_get(i+64))];
 assert.deepEqual(wasmRow,row,'native puzzle state vs independent JS');inputs.length>0&&answers.push(row.join(','));transitions++;
 assert.equal(state.count,state.ring.length);assert(state.cursor>=0&&state.cursor<Math.max(1,state.count));
 assert.equal(state.remaining,Math.max(0,state.budget-state.moves));assert(state.ring.every(x=>Number.isInteger(x)&&x>=0&&x<=7));
 if(state.phase===1)assert(goal(state));if(state.phase===2)assert(state.count>state.capacity||state.moves>=state.budget);
}
function begin(l,t){state=make(l,t);core.ring_begin(l,t);inputs.push('b '+l+' '+t);verify();}
function step(a){
 const s=state;state=tick(s,a);inputs.push('t '+a);assert.equal(core.ring_tick(a),state.phase);verify();
 if(s.phase)return;
 if(state.placed>s.placed){assert.equal(state.count,s.count+1-2*state.lastchain);const token=s.source?s.park:s.next;if(token===0){assert.equal(state.lastchain,s.preview);previews++;}if(s.source)assert.equal(state.park,-1);}
 if(state.removed>s.removed){assert.equal(state.count,s.count-1);assert.equal(state.park,s.ring[s.cursor]);}
 if(state.swaps>s.swaps){assert.equal(state.count,s.count);assert.equal(state.park,s.ring[s.cursor]);assert.equal(state.ring[s.cursor],s.park);}
 if(state.moves===s.moves){assert.deepEqual(state.ring,s.ring);assert.equal(state.park,s.park);}
 folds+=state.folds-s.folds;wraps+=state.wraps-s.wraps;swaps+=state.swaps-s.swaps;held+=state.heldplaced-s.heldplaced;
}
function move(i){for(let j=0;j<20&&state.cursor!==i;j++)step(2);assert.equal(state.cursor,i);}
for(let i=0;i<9;i++){
 begin(i%8,+(i===8));for(const [p,a] of plans[i]){move(p);step(a);}assert.equal(state.phase,1,'authored real solution '+i);assert(state.score>0);wins++;const terminal=vector(state);step(16);assert.deepEqual(vector(state),terminal);
 begin(i%8,+(i===8));for(let j=0;j<80&&state.phase===0;j++){const k=state.ring.findIndex(x=>x!==state.park);assert(k>=0);move(k);step(32);}assert.equal(state.phase,2,'real budget defeat '+i);assert.equal(state.reason,2);losses++;
}
begin(0,1);step(16);assert.equal(state.count,8);step(16);assert.equal(state.phase,2);assert.equal(state.reason,1);assert.equal(state.count,9);assert.equal(state.folds,0);losses++;
begin(0,1);move(3);step(32);step(16);assert.deepEqual(state.ring,[3,2,1,1,2,3,6]);assert.equal(state.preview,3);assert.equal(state.park,5);assert.equal(state.heldplaced,0);step(16);assert.equal(state.phase,0,'must reinsert real parked piece');assert.equal(state.maxchain,3);assert.equal(state.crafted,4);assert.equal(state.count,2);step(4);step(16);assert.equal(state.phase,1);assert.equal(state.heldplaced,1);
begin(6,0);move(3);const m=state.moves;step(32);assert.equal(state.moves,m,'equal paper swap is a rejected no-op');assert.equal(state.invalid,1);assert.equal(state.qualified,0);
begin(0,1);for(let i=0;i<10000;i++)step(0);assert.equal(state.phase,0);assert.equal(state.moves,0);assert.equal(state.qualified,0);
let rng=0x582c319f;
for(let k=0;k<600;k++){
 rng=(Math.imul(rng,1664525)+1013904223)>>>0;begin((rng>>>8)&7,rng&1);
 for(let j=0;j<160&&state.phase===0;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step([0,1,2,4,8,16,32,1|32,2|16,4|16,16|32][(rng>>>16)%11]);}
 if(state.phase===0){const k=state.ring.findIndex(x=>x!==state.park);if(k>=0){move(k);step(32);}}
}
assert.equal(core.ring_get(-1),-1);assert.equal(core.ring_get(42),-1);assert.equal(core.ring_get(92),-1);
const run=spawnSync(native,[],{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:180*1024*1024});assert.equal(run.status,0,run.stderr);assert.deepEqual(run.stdout.trimEnd().split('\n'),answers,'complete native parity');
console.log('SYMMETRY RING PASS',{transitions,fields:70,wins,losses,wraps,folds,swaps,held,previews});

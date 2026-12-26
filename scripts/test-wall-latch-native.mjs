import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fields,vector,beginWall,stepWall,planWall,L,R,U,D,A,B} from './fixtures/wall-latch-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const e=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const lines=[],expected=[];let s,traceCount=0;
function compare(){
 const got=fields.map((_,i)=>e.wall_get(i));assert.deepEqual(got,vector(s),'exact all-field WASM reference transition '+traceCount);
 expected.push(vector(s).join(','));traceCount++;
}
function begin(t,i,v){s=beginWall(t,i,v);e.wall_begin(t,i,v);lines.push('b '+[t,i,v].join(' '));compare();}
function act(mask=0,n=1,cut=0){for(let i=0;i<n;i++){stepWall(s,mask,cut);e.wall_tick(mask,cut);lines.push('t '+mask+' '+cut);compare();}}
function replay(kind){const p=planWall(s,kind);for(const k of p.events)act(k);assert.deepEqual(s,p.s);return p;}
const shortBoards=new Set(),fullBoards=new Set();
for(let t of [0,1])for(let i=0;i<8;i++){
 begin(t,t?0:i,i);(t?shortBoards:fullBoards).add([s.lw,s.rw,s.ltop,s.rtop,s.padl,s.bafflex,s.baffley,s.maxfuel].join(':'));
 const w=replay('near');assert.equal(s.phase,1);assert.equal(s.readings,2);assert.equal(s.readmask,3);assert.equal(s.safe,1);assert.equal(s.departs,2);assert.equal(s.latches,2);assert.equal(s.flights,3);assert.equal(s.dup,2);assert(s.reject>=1&&s.crawl>=20&&s.score>0);
 // Genuine moving body, stationary wall, inverse departure, actual flight between walls, no score before safe landing.
 assert(w.states.some(z=>z.mode===2&&z.readings===0&&z.x>(z.lw+3)*8));assert(w.states.some(z=>z.mode===3&&z.wall===-1&&z.vx===0&&z.vy===0));
 assert(w.states.some(z=>z.mode===1&&z.departs===1&&z.vx>0));assert(w.states.some(z=>z.mode===3&&z.wall===1&&z.chain===3));
 assert(w.states.filter(z=>z.readmask===3&&z.phase===0).every(z=>z.score===0));const terminal=vector(s);act(16,12);assert.deepEqual(vector(s),terminal);
 begin(t,t?0:i,i);replay('right');assert.equal(s.phase,1);assert.equal(s.first,1);assert.equal(s.readmask,3);assert.equal(s.safe,1);
 begin(t,t?0:i,i);replay('fuel');assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.readings,0);assert.equal(s.fuel,0);assert.equal(s.latches,0);assert.equal(s.score,0);
 begin(t,t?0:i,i);replay('drop');assert.equal(s.phase,2);assert.equal(s.drops,1);assert.equal(s.departs,0);assert.equal(s.reason,2);assert.equal(s.chain,1);
 begin(t,t?0:i,i);replay('unsafe');assert.equal(s.phase,2);assert.equal(s.readings,2);assert.equal(s.readmask,3);assert.equal(s.safe,0);assert.equal(s.reason,2);assert.equal(s.score,0);
 begin(t,t?0:i,i);replay('idle');assert.equal(s.qual,0);assert.equal(s.phase,0);assert.equal(s.readings,0);
 if(t){
  begin(1,0,i);act(0,2700);assert.equal(s.qual,0);assert.equal(s.fuel,s.maxfuel);replay('win');assert.equal(s.phase,1);assert(s.age>2700);
  begin(1,0,i);act(0,2700);replay('fuel');assert.equal(s.phase,2);assert.equal(s.reason,1);
  begin(1,0,i);act(0,1800);act(0,1,1);assert.equal(s.phase,3);assert.equal(s.reason,3);assert.equal(s.qual,0);
 }
 // A held B gives one actual jump, cannot also toggle flight without a new rising edge.
 begin(t,t?0:i,i);act(B,5);assert.equal(s.mode,1);assert.equal(s.flights,0);act(0);act(B,8);assert.equal(s.mode,2);assert.equal(s.flights,1);act(0);act(B);assert.equal(s.mode,1);assert.equal(s.flights,1);
 // Arbitrary input traces also compare every field, including obstacle/boundary events.
 let rng=137+i+t*19;
 for(let q=0;q<900;q++){if(s.phase)begin(t,t?0:i,i);rng=(Math.imul(rng,1664525)+1013904223)>>>0;act((rng>>>25)&63);}
}
assert.equal(shortBoards.size,8);assert.equal(fullBoards.size,8);
// Explicit hanging-divider collision. Work with a genuine hop into flight, climb 
// under the divider, then navigate away. No contact counts as a wall reading.
begin(1,0,0);act(B);act(0,5);act(B);act(U,25);assert(s.block>0||s.y<=96);
if(s.block===0){act((s.x<s.bafflex*8?R:L),30);assert(s.block>0);}
act(A);assert.equal(s.readings,0);assert.equal(s.latches,0);
const result=spawnSync(native,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:120*1024*1024});
assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trim().split('\n'),expected);
console.log('PASS independent wall model / native / WASM '+traceCount+' transitions × '+fields.length+' fields');
console.log('PASS 8+8 course geometry; actual sidewall contact, no vertical crawl, separate inverse departure vs drop/flight, one mark per side, early/near/flight-only no credit, physical divider, natural fuel/unsafe return failure, safe mat win, late win & loss, exact host cut.');

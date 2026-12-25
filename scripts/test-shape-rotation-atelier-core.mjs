import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createShape,transition,flatten,solveParts} from './fixtures/shape-rotation-atelier-reference.mjs';
const [exe,wasm]=process.argv.slice(2);
assert.ok(exe,'native executable required');
const lines=[],expected=[];let cur;
function begin(stage,short,seed){lines.push(['b',stage,+short,seed].join(' '));cur=createShape(stage,short,seed);expected.push(flatten(cur));}
function press(k){lines.push('p '+k);cur=transition(cur,k);expected.push(flatten(cur));}
const certificates=[];
for(const trial of [false,true]){
 for(let i=0;i<8;i++){
  begin(i,trial,i);
  assert.equal(cur.phase,0);assert.ok(cur.minimum>=3);
  assert.equal(cur.parts.filter(p=>p.current===p.target).length,1);
  const init=cur;
  // Each rotor has exactly four independent orientations; summed shortest
  // distances give a tight lower bound because movement is free.
  const plan=solveParts(cur),min=cur.minimum;
  for(const k of plan)press(k);
  assert.equal(cur.phase,1);assert.equal(cur.moves,min);assert.equal(cur.stars,3);
  const score=cur.score;
  const frozen=flatten(cur);for(const k of [0,16,32,63,8])press(k);assert.deepEqual(flatten(cur),frozen);
  // Two deliberately wasted turns but the real legal optimal solution
  // still fits the authored slack, with fewer stars than the optimum.
  begin(i,trial,i);press(32);press(16);for(const k of solveParts(cur))press(k);
  assert.equal(cur.phase,1);assert.equal(cur.moves,min+2);assert.equal(cur.stars,1);assert.ok(cur.score<score);
  // Real exhaustion: spend all legal turns on the one matched pivot while
  // other parts are still mismatched.
  begin(i,trial,i);const aligned=cur.parts.findIndex(p=>p.current===p.target);
  while(cur.cursor%cur.cols!==aligned%cur.cols)press(2);
  while(cur.cursor!==aligned)press(8);
  let k=32;while(!cur.phase){press(k);k=k===32?16:32;}
  assert.equal(cur.phase,2);assert.equal(cur.moves,cur.budget);assert.equal(cur.score,0);assert.ok(cur.parts.some(p=>p.current!==p.target));
  // Invalid multi-inputs, idle, edge selection and unsupported buttons
  // cannot consume rotations; timer never progresses.
  begin(i,trial,i);const b=flatten(cur);for(const k of [0,3,12,48,63,64,1,4,-1])press(k);
  assert.deepEqual(flatten(cur),b);for(const k of plan)press(k);assert.equal(cur.phase,1);assert.equal(cur.moves,min);
  certificates.push({trial,stage:init.stage,variant:init.variant,minimum:min,budget:init.budget,score,optimalInputs:plan});
 }
}
let rnd=0x177dec25>>>0;
const next=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd;};
for(let i=0;i<2000;i++){
 begin(next()%8,!!(next()&1),next()&7);
 for(let k=0;k<36;k++)press([0,1,2,4,8,16,32,3,5,48,63,64][next()%12]);
}
const native=spawnSync(exe,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(native.status,0,native.stderr);
const actual=native.stdout.trim().split('\n').map(line=>line.split(' ').map(Number));
assert.equal(actual.length,expected.length);
for(let i=0;i<expected.length;i++)assert.deepEqual(actual[i],expected[i],'native transition '+i+' '+lines[i]);
if(wasm){
 const buf=await readFile(wasm),module=await WebAssembly.compile(buf);
 assert.deepEqual(WebAssembly.Module.imports(module),[]);
 const {exports:c}=await WebAssembly.instantiate(module,{});
 for(let i=0;i<lines.length;i++){
  const [k,...args]=lines[i].split(' ');const values=args.map(Number);
  if(k==='b')c.shape_begin(...values);else c.shape_press(values[0]);
  assert.deepEqual(Array.from({length:48},(_,j)=>c.shape_get(j)),expected[i],'wasm '+i);
 }
}
console.log(JSON.stringify({states:expected.length,fields:48,certificates,independentNative:true,wasmVerified:!!wasm},null,2));

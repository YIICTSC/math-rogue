import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const mod=await WebAssembly.compile(await readFile(process.argv[2]??'public/arcade/go-home-specimen-lab/core.wasm'));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const go=(await WebAssembly.instantiate(mod)).exports;
const q=f=>go.go_read(f), board=()=>Array.from({length:128},(_,i)=>q(16+i));
const tap=n=>{go.go_tick(n);go.go_tick(0);};
const bits={L:1,R:2,U:4,D:8};
const path=s=>{for(const c of s)tap(bits[c]);};
const reset=(p=0,t=1)=>go.go_reset(p,t);
const solutions=["LURD","LDRU","LURU","DLURD","RDLURD","LURDRUL","RDRDLDRU","URDLULDR","LURDLURDL","LDRURDLULD","LDLURDRURD","LDRURDLDLUR","LURDLULDRDRD","RDLDLURULURDL","LURULULDRDLULD","ULDLULDLURDLURULD","DRULDRURDLDLULURDL"];

reset();
const trial0=board();
assert.deepEqual([q(0),q(1),q(2),q(3),q(4),q(11),q(12),q(13),q(14),q(15)],[1,0,0,0,0,16,16,8,5,4]);
tap(16);assert.deepEqual(board(),trial0);
go.go_tick(1);
const left=board();
for(let i=0;i<80;i++)go.go_tick(1);
assert.deepEqual(board(),left);assert.equal(q(3),1,'direction hold cannot repeat');
go.go_tick(0);tap(1);assert.equal(q(3),1,'blocked input consumes no move or undo');
tap(16);assert.deepEqual(board(),trial0,'single undo survives blocked commands');
tap(16);assert.deepEqual(board(),trial0,'no multi-step history or redo');
path('LU');const afterUp=board();assert.notDeepEqual(afterUp,left);
tap(16);assert.deepEqual(board(),left);tap(16);assert.deepEqual(board(),left);
tap(32);assert.deepEqual(board(),trial0);tap(16);assert.deepEqual(board(),trial0);
tap(2|8);const downWins=board();reset();tap(8);assert.deepEqual(board(),downWins,'last fresh D-pad bit wins as in original');
reset();tap(1);tap(2|16);assert.deepEqual(board(),trial0,'A takes precedence over directions');
tap(1);tap(8|16|32);assert.deepEqual(board(),trial0,'B takes precedence over A and directions during a puzzle');
path(solutions[0]);
assert.deepEqual([q(0),q(2),q(3),q(4)],[2,0,solutions[0].length,3]);
for(let i=0;i<120;i++)go.go_tick(0);
assert.deepEqual([q(0),q(2)],[2,0],'trial does not progress or save full campaign');
reset(5,0);assert.equal(q(0),0);tap(32);assert.equal(q(1),5);assert.equal(q(0),1);
reset(5,0);tap(16|32);assert.equal(q(1),0,'title A+B starts new as original assignments');
const fullBoards=[];
for(const [i,s] of solutions.slice(1).entries()){
 reset(i,0);tap(32);
 assert.equal(q(1),i);
 const level=board();fullBoards.push(level.join(','));
 assert.notDeepEqual(level,trial0);
 path(s);
 assert.deepEqual([q(0),q(1),q(2),q(3),q(4)],[2,i,i,s.length,3],'original authored board '+(i+1)+' needs a genuine clear');
 let n=q(10);while(n-- > 1)go.go_tick(0);
 assert.deepEqual([q(0),q(2)],[2,i],'clear stays visible for 90 ticks');
 go.go_tick(0);
 assert.deepEqual([q(0),q(1),q(2)],i<15?[1,i+1,i+1]:[0,0,0]);
}
assert.equal(new Set(fullBoards).size,16);

const oracle=process.argv[3];
if(oracle){
 // Independently load original, unmodified source MOVE / UNDO / INPUT functions
 // into a headless shim. Replay our authored maps only, never upstream layouts.
 let rand=0xa75e113, frames=0;const inputs=[],expected=[];
 const number=()=>rand=(Math.imul(rand,1664525)+1013904223)>>>0;
 const lib=[1,2,4,8,16,32,3,5,6,9,10,17,20,24,34,40,48,51,63];
 for(let scenario=0;scenario<85;scenario++){
  const trial=scenario%17===0, level=(scenario+15)%16;
  reset(level,trial?1:0);
  if(!trial)tap(32);
  const initial=board().map(n=>n===5?1:n);
  const events=[];
  for(let i=0;i<128;i++){
   const mask=lib[(number()>>>16)%lib.length];
   tap(mask);events.push(mask);++frames;
   expected.push(board().map(n=>n===5?1:n).join(' ')+' '+q(4));
   if(q(0)===2)break;
  }
  inputs.push(initial.join(' ')+' '+events.length+' '+events.join(' '));
 }
 const r=spawnSync(oracle,[],{input:inputs.join('\n'),encoding:'utf8',maxBuffer:8_000_000});
 assert.equal(r.status,0,r.stderr);
 assert.deepEqual(r.stdout.trimEnd().split('\n'),expected);
 console.log('PASS upstream original controls/undo/grid versus WASM: '+frames+' turn checks, 128 cells and dock count');
}
console.log('PASS 16 original full board solutions + distinct trial; preserved D-pad edges, simultaneous priority, single undo, blocked moves, restart and automatic progression.');

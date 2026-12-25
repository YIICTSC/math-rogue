import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {puzzles,solveCounts,solutionMasks} from './fixtures/dot-mosaic-puzzles.mjs';
assert.equal(solutionMasks.length,9);assert.equal(solutionMasks[8],793);
const size=54,commands=[],expected=[];
let p,state;
function counts(){
 const a=[];for(let y=0;y<p.h-1;y++)for(let x=0;x<p.w-1;x++){
  const vertices=[y*p.w+x,y*p.w+x+1,(y+1)*p.w+x,(y+1)*p.w+x+1];
  a.push(vertices.reduce((sum,k)=>sum+Number(!!(state.board&(1<<k))),0));
 }
 return a;
}
function snapshot(){
 const v=counts(),satisfied=v.filter((n,i)=>n===p.clues[i]).length;
 return [state.phase,state.cursor,p.w,p.h,state.board,state.board.toString(2).replace(/0/g,'').length,satisfied,p.clues.length,state.errors,3-state.errors,state.checks,state.toggles,state.moves,state.actions,state.score,-1,state.untimed,state.level,state.trial,state.reason,state.feedback,state.last,...p.clues,...Array(16-p.clues.length).fill(-1),...v,...Array(16-v.length).fill(-1)];
}
function begin(level,trial,untimed){
 p=puzzles[trial?8:level];state={phase:0,cursor:0,board:0,errors:0,checks:0,toggles:0,moves:0,actions:0,score:0,untimed:+!!untimed,level:trial?8:level,trial:+!!trial,reason:0,feedback:0,last:0};
 commands.push(['b',level,trial,untimed]);expected.push(snapshot());
}
function step(k){
 commands.push(['s',k]);
 if(!state.phase){
  const x=state.cursor%p.w,y=Math.floor(state.cursor/p.w),delta=k===1&&x>0?-1:k===2&&x<p.w-1?1:k===4&&y>0?-p.w:k===8&&y<p.h-1?p.w:0;
  if(delta){state.cursor+=delta;state.moves++;state.actions++;}
  else if(k===16){state.board^=1<<state.cursor;state.toggles++;state.actions++;state.feedback=0;}
  else if(k===32&&state.board!==state.last){
   state.last=state.board;state.checks++;state.actions++;
   const good=counts().every((n,i)=>n===p.clues[i]);
   if(good){state.phase=1;state.feedback=2;state.score=Math.max(1,300+20*p.clues.length+40*(3-state.errors)-2*state.toggles);}
   else{state.errors++;state.feedback=1;if(state.errors===3){state.phase=2;state.reason=1;}}
  }
 }
 expected.push(snapshot());
}
function move(target){while(state.cursor%p.w!==target%p.w)step(state.cursor%p.w<target%p.w?2:1);while(Math.floor(state.cursor/p.w)!==Math.floor(target/p.w))step(state.cursor<target?8:4);}
function put(mask){for(let i=0;i<p.w*p.h;i++)if((state.board^mask)&(1<<i)){move(i);step(16);}}
for(let i=0;i<9;i++){
 const a=solveCounts(puzzles[i].w,puzzles[i].h,puzzles[i].clues);assert.equal(a.length,1);
 begin(i===8?0:i,+Number(i===8),1);step(32);assert.equal(state.checks,0);
 put(a[0]);assert.equal(state.phase,0);step(32);assert.equal(state.phase,1);assert.ok(state.score>0);
 for(let k of [1,2,4,8,16,32])step(k);assert.equal(state.phase,1);
 begin(i===8?0:i,+Number(i===8),0);
 for(let m of [1,2,4]){put(m);step(32);step(32);assert.equal(state.errors,Math.log2(m)+1);}
 assert.equal(state.phase,2);assert.equal(state.reason,1);
 begin(i===8?0:i,+Number(i===8),1);put(1);step(32);assert.equal(state.errors,1);put(a[0]);step(32);assert.equal(state.phase,1);
}
let seed=0x184;
for(let round=0;round<96;round++){
 begin(round%8,+(round%9===0),round%2);
 for(let i=0;i<160;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;step([1,2,4,8,16,32,0,64][(seed>>>16)&7]);
 }
}
assert.ok(expected.every(row=>row.length===size));
const binary=process.argv[2],wasm=process.argv[3];
assert.ok(binary,'native binary path required');
const run=spawnSync(binary,[],{input:commands.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(run.status,0,run.stderr);
const native=run.stdout.trim().split('\n').map(x=>x.split(',').map(Number));
assert.equal(native.length,expected.length);
for(let i=0;i<native.length;i++)assert.deepEqual(native[i],expected[i],'native mismatch '+i);
if(wasm&&wasm!=='--native-only'){
 const c=(await WebAssembly.instantiate(readFileSync(wasm))).instance.exports;
 for(let i=0;i<commands.length;i++){const [cmd,...arg]=commands[i];if(cmd==='b')c.mosaic_begin(...arg);else c.mosaic_step(...arg);assert.deepEqual(Array.from({length:size},(_,k)=>c.mosaic_get(k)),expected[i],'WASM mismatch '+i);}
}
console.log('PASS '+expected.length+' exact transitions × '+size+' fields; 9 unique solutions, all 9 true wins and integrity losses, repeated B/no-play, recovery, native'+(wasm&&wasm!=='--native-only'?'/WASM/oracle':'/oracle only'));

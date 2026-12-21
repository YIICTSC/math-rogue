import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {StarGrid,starGridSequence} from './fixtures/star-number-grid.mjs';
const [exe,wasm]=process.argv.slice(2);
const module=await WebAssembly.compile(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:{grid_begin:begin,grid_tick:tick,grid_get:at}}=await WebAssembly.instantiate(module);
const writes=[],frames=[];
const record=(command,result)=>{writes.push(command);frames.push([result,...Array.from({length:48},(_,i)=>at(i))]);return result;};
const start=(r,short=0,host=0)=>{begin(r,short,host);record(`0 ${r} ${short} ${host}`,0);};
const run=k=>record('1 '+k,tick(k));
const value=()=>Array.from({length:16},(_,i)=>at(16+i)).join('');
// Independent solver uses explicit mathematical groups rather than the kernel’s coordinate predicates.
const rows=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15]];
const cols=[[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15]];
const groups=[[0,1,4,5],[2,3,6,7],[8,9,12,13],[10,11,14,15]];
const all=[...rows,...cols,...groups];
function unique(grid){
 const solution=[];
 function dfs(a){
  if(solution.length>1)return;
  const p=a.indexOf(0);
  if(p<0){solution.push(a.join(''));return;}
  for(let n=1;n<=4;n++){
   if(all.some(row=>row.includes(p)&&row.some(i=>a[i]===n)))continue;
   a[p]=n;dfs(a);a[p]=0;
  }
 }
 dfs(Array.from(grid,Number));return solution;
}
let completed=0;
for(let i=0;i<=8;i++){
 const s=i===8,v=s?StarGrid.short:StarGrid.full[i];
 assert.deepEqual(unique(v.grid),[v.solve]);
 start(i,+s,+s);
 assert.equal(value(),v.grid);assert.equal(at(5),v.decisions);
 for(const k of starGridSequence(v.solve,v.grid,at(2))){
  const e=run(k);if(e===1){completed++;assert.equal(value(),v.solve);}
 }
 assert.equal(at(0),1);
 assert.equal(at(5),0);
 assert.equal(at(8),s?100:100+i*20);
 assert.equal(run(32),0,'cannot double-award');
}
start(0,1,1);
assert.equal(at(4),-1);assert.equal(run(32),0);assert.equal(at(10),(1<<0)|(1<<6)); // all row/column/block clashes
assert.equal(value(),StarGrid.short.grid);run(1);assert.equal(run(32),0);assert.equal(at(6),6);assert.equal(value(),StarGrid.short.grid);
run(2);run(16);run(16);run(32);assert.equal(at(5),1);
run(16);run(16);run(32);assert.equal(at(5),2);assert.equal(at(6),4);
for(let i=0;i<400;i++)assert.equal(run(0),0);
const wants=starGridSequence(StarGrid.short.solve,StarGrid.short.grid,at(2),at(3));for(const k of wants)run(k);assert.equal(at(0),1);
start(0,1,0);for(let i=0;i<299;i++)assert.equal(run(0),0);assert.equal(run(0),-1);assert.equal(at(0),3);assert.equal(at(5),2);
start(7,0,1);assert.equal(at(4),2700);for(let i=0;i<2699;i++)run(0);assert.equal(run(0),-1);
let r=31268;
for(let repeat=0;repeat<28;repeat++){
 start(repeat%8,repeat%2,1);
 for(let i=0;i<500;i++){
  r=(Math.imul(r,1664525)+1013904223)>>>0;
  run([0,0,1,2,4,8,16,32][r>>>29]);
  const cells=Array.from(value(),Number);
  const caseDef=repeat%2?StarGrid.short:StarGrid.full[repeat%8];
  for(let p=0;p<16;p++)if(caseDef.grid[p]!=='0')assert.equal(cells[p],+caseDef.grid[p]);
  for(const g of all){const used=g.map(p=>cells[p]).filter(Boolean);assert.equal(new Set(used).size,used.length);}
  assert.equal(at(5),cells.filter(x=>!x).length);
 }
}
const remote=spawnSync(exe,[],{input:writes.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(remote.status,0,String(remote.stderr));
const lines=remote.stdout.trim().split('\n');assert.equal(lines.length,frames.length);
for(let i=0;i<lines.length;i++)assert.equal(lines[i],frames[i].join(','),'native/WASM difference at step '+i);
console.log(`${completed} uniquely solvable authored boards; ${frames.length} exact native/WASM state transitions`);

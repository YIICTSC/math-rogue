import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [native,wasm,ref]=process.argv.slice(2);
assert(native&&wasm&&ref);
const blob=await readFile(wasm);
const module=await WebAssembly.compile(blob);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:w}=await WebAssembly.instantiate(module);
const line=(await readFile(ref,'utf8')).split(/\r?\n/);
assert.match(line[1],/Copyright 2019 Thomas Hartmann/);
assert.match(line[3],/Apache License, Version 2\.0/);
assert.match(line[15],/MicroTank.*Arduboy/);
assert.match(line[86],/checkItemsCatch\(\)/);
assert.match(line[88],/checkEnemyChrush\(\)/);
assert.match(line[118],/if \(isPlayMode\)/);
assert.match(line[119],/playMode\(\)/);
assert.match(line[121],/menuMode\(\)/);
const log=[],want=[];
function snapshot(){return Array.from({length:38},(_,j)=>w.rc_get(j)).join(',')+':'+board();}
const get=n=>w.rc_get(n);
const board=()=>Array.from({length:84},(_,i)=>String.fromCharCode(w.rc_cell(i))).join('');
function record(c=1,u=0,v=0){
 log.push(c+' '+u+' '+v);
 if(!c)w.rc_start(u,v);else if(c===1)w.rc_tick(u);else w.rc_cancel();
 want.push(snapshot());
}
const run=n=>{for(let i=0;i<n;i++)record();};
const step=n=>record(1,n);
function until(cond,cmd=0,max=250){for(let i=0;i<max;i++){if(cond())return;step(cmd);}throw Error('native wait '+snapshot());}
const at=()=>get(3)+14*get(4);
function move(mask,{brake=true}={}){
 until(()=>get(6)===0,brake?32:0);
 step(mask|(brake?32:0));
 step(brake?32:0);
}
function path(goal){
 const now=at(),map=board();
 if(now===goal)return [];
 const q=[[now,[]]],visited=new Set([now]);
 for(let i=0;i<q.length;i++){
  const [j,route]=q[i];
  for(const [d,key] of [[-1,1],[1,2],[-14,4],[14,8]]){
   const io=j+d;
   if(!map[io]||map[io]==='#'||visited.has(io)||(io!==goal&&/[grf]/.test(map[io])))continue;
   if(io===goal)return [...route,key];
   visited.add(io);q.push([io,[...route,key]]);
  }
 }
 throw Error('unreachable '+goal+' '+map);
}
function walk(target){const goal=typeof target==='string'?board().indexOf(target):target;assert(goal>=0);for(const k of path(goal))move(k);assert.equal(at(),goal);}
function tap(n){step(n);step(0);}
function fix(symbol,k,option={wrong:false}){
 walk(symbol);tap(16);assert.equal(get(10),1);assert.equal(get(12),1<<k);
 if(option.wrong){
  const [yard,xy,clock,refs]=[get(2),at(),get(1),get(20)];
  for(let i=0;i<24;i++)step(1);
  assert.equal(get(2),yard);assert.equal(at(),xy);assert(get(1)>clock);
  tap(8);
  while(get(11)===k)tap(2);
  tap(16);assert.equal(get(20),refs+1);assert.equal(get(10),1);
 }
 for(let i=0;i<3&&get(11)!==k;i++)tap(2);
 assert.equal(get(11),k);tap(16);assert.equal(get(10),0);
}
const allBasis=new Set();
for(let level=0;level<8;level++){
 record(0,level,0);const original=board();allBasis.add(original);
 assert.equal(get(33),level+1);assert.equal(get(32),0);assert.equal(get(8),4);
 for(const [letter,symbol,k] of [['g','G',0],['r','R',1],['f','F',2]]){
  walk(letter);assert(get(13)&(1<<k));fix(symbol,k);assert.equal(get(13)&(1<<k),0);
 }
 assert.equal(get(17),3);assert.equal(get(0),1);assert.equal(get(8),4);assert(get(30)>0);
 const done=snapshot();run(60);assert.equal(snapshot(),done);
}
assert.equal(allBasis.size,8);
record(0,0,1);assert(!allBasis.has(board()));
walk('g');walk('r');assert.equal(get(24),2);assert.equal(get(13),3);
fix('G',0,{wrong:true});assert.equal(get(20),1);assert.equal(get(17),1);assert.equal(get(0),0);
fix('R',1);assert.equal(get(17),2);assert.equal(get(0),1);
assert(get(1)<780);const end=snapshot();run(840);assert.equal(snapshot(),end);
record(0,0,1);
// Enter a warming coil on a genuinely active icy cell with no brake.
walk(1+4*14);walk(3+4*14);assert.equal(get(25),0);until(()=>get(6)===0&&get(34)<27,32);
step(4);assert.equal(get(25),1);assert.equal(get(21),1);assert.equal(get(22),1);assert.equal(get(8),3);assert.equal(get(9),0);
step(32);
walk(3+4*14);
for(let i=0;i<3;i++){
 until(()=>get(6)===0&&get(34)<27,32);step(4);
 assert.equal(get(23),i+1);assert.equal(get(8),2-i);assert.equal(at(),3+4*14);
}
assert.equal(get(0),2);assert(get(1)<780);
record(0,0,1);walk('G');tap(16);assert.equal(get(10),1);
tap(16);assert.equal(get(17),0);assert.equal(get(20),1);
const yard=get(2);until(()=>get(0)!==0,0,850);
assert.equal(get(1),780);assert.equal(get(2),yard);assert.equal(get(0),3);assert.equal(get(17),0);
// Add repeated native seed-independent input coverage including cancel/reload.
let x=29181;
for(let lev=0;lev<9;lev++){
 record(0,lev,lev===8?1:0);
 for(let k=0;k<777;k++){
  x=(Math.imul(x,1103515245)+12345)>>>0;
  if(k%89===0)record(2);else step((x>>>14)&63);
 }
}
const a=spawnSync(native,{input:log.join('\n')+'\n',encoding:'utf8',maxBuffer:10_000_000});assert.equal(a.status,0,a.stderr);
assert.deepEqual(a.stdout.trimEnd().split('\n'),want);
console.log('PASS Snowline Repair Cart',want.length,'exact native/WASM snapshots; eight original full courses; independent short; pickup before frost; workshop isolation; native loss and deadline');

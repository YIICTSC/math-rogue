import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {rooms,seed,reach,solve} from './fixtures/lantern-bracket-lab.mjs';
const [, ,native,wasm]=process.argv;
const compiled=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(compiled),[]);
const c=new WebAssembly.Instance(compiled).exports;
const commands=[],frames=[];
const snap=r=>[r,...Array.from({length:58},(_,i)=>c.lantern_get(i))];
function begin(stage,trial=0,external=0){c.lantern_begin(stage,trial,external);commands.push('b '+[stage,trial,external].join(' '));frames.push(snap(0));}
function tick(m){const p=c.lantern_tick(m);commands.push('t '+m);frames.push(snap(p));return p}
function cursor(at){for(let K=c.lantern_get(2),dx=at%7-(K%7),dy=Math.floor(at/7)-Math.floor(K/7);dx!==0||dy!==0;){
  if(dx<0){tick(1);dx++;}else if(dx>0){tick(2);dx--;}else if(dy<0){tick(4);dy++;}else{tick(8);dy--;}
 }assert.equal(c.lantern_get(2),at);}
const board=()=>Array.from({length:42},(_,i)=>c.lantern_get(16+i)%4);
let paths=0;
for(let i=0;i<rooms.length;i++){
 const s=rooms[i],a=solve(s),short=+(i===8),initial=seed(s);
 assert.ok(a.wins.length&&a.dead.length,s.name);
 assert.ok(a.wins.some(w=>w.length===s.cap),s.name);
 if([3,5,6].includes(i)){assert.equal(a.wins.length,1);assert.equal(reach(initial,a.wins[0][1]).length,0,'second bracket depends on first');}
 begin(i,short,1);assert.deepEqual(board(),initial);
 for(let j=0;j<42;j++){
  cursor(j);assert.equal(c.lantern_get(11),reach(initial,j).length,s.name);
  if(reach(initial,j).length===0){assert.equal(tick(16),0);assert.deepEqual(board(),initial);assert.equal(c.lantern_get(3),0);}
 }
 for(const [pathsToTest,win] of [[a.wins,true],[a.dead,false]]){
  for(const moves of pathsToTest){
   begin(i,short,1);
   for(const at of moves){
    const before=board(),n=c.lantern_get(3);cursor(at);const expected=reach(before,at);
    assert.ok(expected.length);tick(16);
    const next=[...before];for(const j of [at,...expected])next[j]=2;
    assert.deepEqual(board(),next);assert.equal(c.lantern_get(9),expected.length);
    if(c.lantern_get(0)!==1){
     tick(32);assert.equal(c.lantern_get(3),n);assert.deepEqual(board(),before);assert.equal(c.lantern_get(0),0);
     tick(16);assert.deepEqual(board(),next);
    }
   }
   assert.equal(c.lantern_get(0),win?1:2);
   if(win){assert.equal(c.lantern_get(6),0);assert.ok(c.lantern_get(10)>=110);}else assert.equal(c.lantern_get(10),0);
   paths++;
  }
 }
}
begin(0,1,1);for(let i=0;i<450;i++)assert.equal(tick(0),0);
assert.equal(c.lantern_get(5),-1);cursor(15);assert.equal(tick(16),0);cursor(29);assert.equal(tick(16),1);
begin(0,1,0);for(let i=0;i<359;i++)assert.equal(tick(0),0);
assert.equal(c.lantern_get(5),1);assert.equal(tick(16),3);assert.equal(c.lantern_get(10),0);
for(let i=0,r=8216;i<18000;i++){
 r=(Math.imul(r,1664525)+1013904223)>>>0;
 if(i%73===0)begin((r>>>17)%9,+(i%146===0),+(r&1));else tick([0,1,2,4,8,16,32][(r>>>23)%7]);
}
const result=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:12e6});
assert.equal(result.status,0,result.stderr);
const lines=result.stdout.trim().split('\n');assert.equal(lines.length,frames.length);
for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(' ').map(Number),frames[i],'native/WebAssembly step '+i);
console.log(paths+' exhaustive decisive paths across 8 rooms + trial, oracle independently verified each placement/undo');
console.log(frames.length+' native-to-WASM exact transitions, no imports, two clock authorities verified');

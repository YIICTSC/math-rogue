import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {matches} from './fixtures/single-ennead-starcard-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const bytes=await readFile(wasm);const module=await WebAssembly.compile(bytes);assert.equal(WebAssembly.Module.imports(module).length,0);
const {exports:c}=await WebAssembly.instantiate(module);
const lines=[],snapshots=[];
function run(op,a,b){lines.push(op+' '+a+' '+b);
 if(op==='b')c.star_begin(a,b);else c.star_tick(a,b);
 const state=Array.from({length:80},(_,i)=>c.star_get(i));snapshots.push(state);
 const placed=state.slice(20,29).filter(Boolean).length,owners=state.slice(30,39);
 assert.equal(state[8],placed);assert.equal(state[5]+state[6],10);
 for(let i=0;i<9;i++)assert.equal(owners[i]===-1,state[20+i]===0);
 for(const who of [0,1]){
   const used=Array.from({length:5},(_,i)=>(state[7]>>(who*5+i))&1).reduce((a,b)=>a+b,0);
   assert.equal(state[5+who],owners.filter(x=>x===who).length+5-used);
 }return state;
}
const val=n=>c.star_get(n),state=()=>Array.from({length:80},(_,i)=>val(i));
const neighbor=(p,d)=>{const dr=[[-3,0],[1,1],[3,0],[-1,-1]][d],n=p+dr[0];return n>=0&&n<9&&n%3===p%3+dr[1]?n:-1};
function stronger(a,b,rule){return a>b||(rule===1&&a===b)||(rule===2&&a===1&&b===9)}
function verify(before,after,id,p,side){
 assert.equal(before[20+p],0);assert.equal(!!(before[7]&(1<<id)),false);
 assert.equal(after[7],before[7]|(1<<id));assert.equal(after[20+p],id+1);
 const expected=before.slice(30,39);expected[p]=side;
 let mask=0;
 for(let d=0;d<4;d++){const n=neighbor(p,d);if(n<0||!before[20+n]||expected[n]===side)continue;
  const a=before[40+id*4+d],b=before[40+(before[20+n]-1)*4+(d+2)%4];
  if(stronger(a,b,before[9])){expected[n]=side;mask|=1<<n}
 }
 assert.deepEqual(after.slice(30,39),expected);assert.equal(after[11],mask);assert.equal(after[12],p);assert.equal(after[13],side);
}
function move(id,p){let count=0;while(val(4)!==id){assert(count++<5);run('t',2,0)}run('t',16,0);count=0;
 while(val(3)%3!==p%3){assert(count++<3);run('t',2,0)}
 count=0;while(Math.floor(val(3)/3)!==Math.floor(p/3)){assert(count++<3);run('t',8,0)}
 const before=state(),after=run('t',16,0);verify(before,after,id,p,0);
 if(after[0]===0){assert.equal(after[2],2);const rival=run('t',128,0);
   const next=rival[12];verify(after,rival,rival[20+next]-1,next,1);
   // AI compares the number of captures first; exposed edge strengths break ties.
   const ranking=[];
   for(let card=5;card<10;card++)if(!(after[7]&(1<<card)))for(let pos=0;pos<9;pos++)if(!after[20+pos]){
     const peers=Array.from({length:4},(_,di)=>({n:neighbor(pos,di),di}));
     const flips=peers.filter(({n,di})=>n>=0&&after[20+n]&&after[30+n]===0&&stronger(after[40+card*4+di],after[40+(after[20+n]-1)*4+(di+2)%4],after[9])).length;
     const guard=peers.filter(({n})=>n>=0&&!after[20+n]).reduce((t,{di})=>t+after[40+4*card+di],0);
     ranking.push({card,pos,value:128*flips+guard});
   }
   ranking.sort((a,b)=>b.value-a.value||a.card-b.card||a.pos-b.pos);
   assert.equal(rival[20+next]-1,ranking[0].card);assert.equal(next,ranking[0].pos);
 }
}
for(let k=0;k<9;k++){
 const level=matches[k];for(const outcome of ['win','lose']){
  run('b',k,1);assert.equal(val(8),k===8?6:0);assert.equal(val(9),level.rule);
  // Untimed mode ignores an external expiration, then legal gameplay continues.
  run('t',0,1);assert.equal(val(0),0);
  for(const [id,pos] of level[outcome])move(id,pos);
  assert.equal(val(8),9);assert.equal(val(0),outcome==='win'?1:2);
  assert.equal(val(5)>val(6),outcome==='win');
  if(outcome==='win')assert(val(10)>=240);else assert.equal(val(10),0);
 }
 run('b',k,0);run('t',0,1);assert.equal(val(0),3);assert.equal(val(10),0);
}
run('b',8,1);for(const [id,pos] of matches[8].draw)move(id,pos);assert.equal(val(5),5);assert.equal(val(6),5);assert.equal(val(0),2);assert.equal(val(10),0);
run('b',8,1);for(const [id,pos] of matches[8].lose)move(id,pos);assert(val(5)<val(6));
run('b',8,1);run('t',16,0);run('t',1,0);const bad=state();run('t',16,0);
 assert.equal(val(14),1);assert.equal(val(7),bad[7]);assert.equal(val(8),bad[8]);run('t',32,0);assert.equal(val(2),0);
// Deterministic independent random legal sequences exercise alternative hands, edges and both result outcomes.
let seed=147;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
for(let s=0;s<12;s++)for(let k=0;k<9;k++){
 run('b',k,1);
 while(!val(0)){
  const hand=Array.from({length:5},(_,i)=>i).filter(i=>!(val(7)&(1<<i)));
  const empty=Array.from({length:9},(_,i)=>i).filter(i=>!val(20+i));
  move(hand[rand(hand.length)],empty[rand(empty.length)]);
 }assert.equal(val(8),9);
}
const got=spawnSync(native,{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:25*1024*1024});assert.equal(got.status,0,got.stderr);
const rows=got.stdout.trim().split('\n').map(x=>x.split(' ').map(Number));assert.equal(rows.length,snapshots.length);
rows.forEach((r,i)=>assert.deepEqual(r,snapshots[i],'native state '+i));
console.log('PASS '+rows.length+' native/WASM states; nine deck wins/losses; '+(12*9)+' alternative games; independent edge, ownership, hand scoring and AI checks; invalid placement and expiry.');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {glimmerFields,initialGlimmer,advanceGlimmer,snapshot,actualClue,planSurvey} from './fixtures/hidden-glimmer-reference.mjs';
const [binary,wasm]=process.argv.slice(2);assert(binary&&wasm);
const e=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const lines=[],expected=[];let s;
function check(){const values=glimmerFields.map((_,i)=>e.glimmer_get(i));assert.deepEqual(values,snapshot(s));expected.push(snapshot(s).join(','));}
function begin(t,st,v){s=initialGlimmer(t,st,v);e.glimmer_begin(t,st,v);lines.push('b '+[t,st,v].join(' '));check();}
function tick(mask=0,cut=0,n=1){for(let i=0;i<n;i++){s=advanceGlimmer(s,mask,cut);e.glimmer_tick(mask,cut);lines.push('t '+mask+' '+cut);check();}}
function tap(k){tick(k);tick();}
function choose(row,mark){while(s.row!==row)tap(8);while(s.symbol!==mark)tap(2);}
function observe(){
 const memo={};
 for(let i=0;i<2000&&!s.phase;i++){const {id,row,mark}=actualClue(s),p=memo[id]??{row:-1,mark:-1};if(row>=0)p.row=row;if(mark>=0)p.mark=mark;memo[id]=p;
  assert(!(row>=0&&mark>=0),'never shows both halves at once');
  if(p.row>=0&&p.mark>=0)return p;tick();
 }throw Error('No seen clue');
}
function resolve(){for(let i=0;i<40&&s.pending;i++)tick();assert.equal(s.pending,0);}
const shortBoards=new Set(),fullBoards=new Set();
for(let trial=0;trial<=1;trial++)for(let v=0;v<8;v++){
 const stage=trial?0:v;begin(trial,stage,v);
 const signature=JSON.stringify(Array.from({length:s.count},(_,i)=>[s['row'+i],s['mark'+i]]));
 (trial?shortBoards:fullBoards).add(signature);
 assert.equal(new Set(Array.from({length:s.count},(_,i)=>s['row'+i])).size,s.count);
 assert.equal(new Set(Array.from({length:s.count},(_,i)=>s['mark'+i])).size,s.count);
 const plan=planSurvey(trial,stage,v,{wrongFirst:true,duplicate:true});
 for(const [mask,n] of plan.commands)tick(mask,0,n);
 assert.equal(s.phase,1);assert.equal(s.records,s.goal);assert.equal(s.misses,1);assert(s.duplicates>=1);assert.equal(s.seals,trial?2:3);
 assert.equal(s.score,plan.state.score);const end=snapshot(s);tick(16,0,10);assert.deepEqual(snapshot(s),end);
 begin(trial,stage,v);
 const p=observe();choose(p.row,p.mark);const old=p.row,epoch=s.epoch;tap(16);
 assert(s.pending>0);const accepted=s.accepted;tap(16);tap(32);assert.equal(s.accepted,accepted);assert.equal(s.blocked,1);assert.equal(s.pendingrow,old);
 resolve();assert.equal(s.records,1);assert.equal(s.epoch,epoch);const oldMask=s.mask;choose(p.row,p.mark);tap(16);assert.equal(s.pending,0);assert.equal(s.mask,oldMask);assert.equal(s.duplicates,1);
}
assert.equal(shortBoards.size,8);assert.equal(fullBoards.size,8);
for(let v=0;v<8;v++){
 begin(1,0,v);
 // Even the real private pair before its two clue phases is a wrong observation.
 choose(s.row0,s.mark0);assert.equal(s.seenmark,0);tap(16);resolve();assert.equal(s.records,0);assert.equal(s.misses,1);assert.equal(s.epoch,1);
 const old=observe();choose((old.row+1)%4,old.mark);const prior=Array.from({length:s.count},(_,i)=>s['row'+i]);tap(16);resolve();assert.equal(s.misses,2);assert.equal(s.seenrow,0);assert.equal(s.seenmark,0);
 assert(prior.every((r,i)=>r!==s['row'+i]));
 // Re-observe the new epoch before using a stale old-row clue.
 tick(0,0,3*s.period);assert.equal(s.seenrow,3);assert.equal(s.seenmark,3);
 choose(old.row,old.mark);tap(16);resolve();assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.seals,0);assert.equal(s.records,0);
 begin(1,0,v);
 // Rapid early A, arbitrary D-pad and extra button cannot bypass single pending/hidden clues.
 for(let i=0;i<3;i++){
  tap(32);tap(2);tap(16);for(let t=0;t<5;t++)tap(16);resolve();
 }
 assert.equal(s.phase,2);assert.equal(s.records,0);assert.equal(s.accepted,3);assert(s.blocked>=9);
 begin(1,0,v);tick(0,0,2700);tap(32);tap(1);tap(4);assert.equal(s.phase,0);assert.equal(s.records,0);assert.equal(s.accepted,0);
 while(!s.phase){const p=observe();choose(p.row,p.mark);tap(16);resolve();}
 assert.equal(s.phase,1);assert.equal(s.records,2);assert(s.age>2700);
 begin(1,0,v);tick(0,0,3600);assert.equal(s.records,0);assert.equal(s.phase,0);assert.equal(s.accepted,0);tick(0,1);assert.equal(s.phase,3);assert.equal(s.reason,2);
}
const result=spawnSync(binary,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trim().split('\n'),expected);
console.log('PASS native/WASM/independent glimmer observation model '+expected.length+' transitions × '+glimmerFields.length+' fields');
console.log('PASS 8+8 distinct boards; genuine records, stale observations, exclusive pending, exact identity/duplicate, premature guesses, rapid random loss, no-A idle, late untimed and host cut.');

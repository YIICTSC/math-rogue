import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fields,vector,beginTwin,stepTwin,planTwin,verifyConservation,components,board,type,id,legal,at,L,R,U,D,A,B} from './fixtures/falling-twin-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const e=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports,lines=[],expected=[];let s,checks=0;
function compare(){verifyConservation(s);const a=fields.map((_,i)=>e.twin_get(i));assert.deepEqual(a,vector(s),'physical twin reference/WASM transition '+checks);expected.push(vector(s).join(','));checks++;}
function begin(t,i,v){s=beginTwin(t,i,v);e.twin_begin(t,i,v);lines.push('b '+[t,i,v].join(' '));compare();}
function tick(mask=0,n=1,cut=0){for(let j=0;j<n;j++){stepTwin(s,mask,cut);e.twin_tick(mask,cut);lines.push('t '+mask+' '+cut);compare();}}
function pulse(k){if(s.prev&k)tick();tick(k);}
function use(kind){const p=planTwin(s,kind);for(const k of p.events)tick(k);assert.deepEqual(s,p.s);return p;}
function recent(s){const out=[];for(let i=0;i<120;i++)if(s['recent'+Math.floor(i/30)]&(1<<(i%30)))out.push(i+1);return out;}
function loc(s,id0){return board(s).findIndex(x=>id(x)===id0);}
function diagonalSeparate(s){
 const groups=components(s),tag=new Map();for(let j=0;j<groups.length;j++)for(const k of groups[j].cells)tag.set(k,j);
 const c=board(s);
 return c.some((x,i)=>x&&[[-1,-1],[-1,1],[1,-1],[1,1]].some(([dx,dy])=>{const nx=i%6+dx,ny=Math.floor(i/6)+dy,k=at(nx,ny);return nx>=0&&nx<6&&ny>=0&&ny<8&&c[k]&&type(c[k])===type(x)&&tag.get(k)!==tag.get(i);}));
}
const short=new Set(),full=new Set();let bent=0,simultaneous=0,splitProof=0;
for(let trial of [0,1])for(let v=0;v<8;v++){
 const stage=trial?0:v;begin(trial,stage,v);(trial?short:full).add(board(s).map(type).join(':'));const initial=vector(s);
 const p=use('win');assert.equal(s.phase,1);assert.equal(s.marks,3);assert.equal(s.markcount,2);assert.equal(s.totalstages,4);assert.equal(s.cascades,2);assert.equal(s.bestchain,2);assert(s.splitframes>=2&&s.score>0&&s.clears>=16);
 let previous=beginTwin(trial,stage,v);const removedSets=[],stageByBatch=new Map(),beforeSecond=new Map();
 for(const q of p.states){
  if(q.placements>previous.placements){
   assert(q.contact===1||q.contact===2,'uneven actual contact: precisely one original footprint supported');
   assert(q.locky0===q.locky1);assert.equal(loc(q,q.id0),at(q.lockx0,q.locky0));assert.equal(loc(q,q.id1),at(q.lockx1,q.locky1));
  }
  if(q.splitframes>previous.splitframes){
   const a=loc(previous,previous.id0),b=loc(previous,previous.id1),aa=loc(q,q.id0),bb=loc(q,q.id1);
   assert((aa===a-6&&bb===b)||(bb===b-6&&aa===a),'one physical specimen falls one row, other stays fixed');splitProof++;
  }
  if(q.mode===3&&previous.mode!==3){
   const gs=components(q).filter(x=>x.cells.length>=4);
   for(const g of gs){const xx=new Set(g.cells.map(k=>k%6)),yy=new Set(g.cells.map(k=>Math.floor(k/6)));if(xx.size>1&&yy.size>1)bent++;}
   if(q.chain===1){assert(q.fallsince>0);beforeSecond.set(q.batch,q.clearcount);}
  }
  if(q.clears>previous.clears){
   const ids=recent(q),delta=q.clears-previous.clears;assert.equal(ids.length,delta);
   assert.equal(q.score-previous.score,delta*10*q.chain);assert.equal(q.totalstages,previous.totalstages+1);
   for(const ident of ids){assert(loc(previous,ident)>=0);assert(loc(q,ident)<0);assert(removedSets.every(set=>!set.includes(ident)));}
   removedSets.push(ids);stageByBatch.set(q.batch,(stageByBatch.get(q.batch)??0)+1);
   if(q.chain===2){assert(beforeSecond.get(q.batch)>=4);assert(q.cascades>previous.cascades);}
  }
  previous=q;
 }
 assert.equal(removedSets.length,4);assert.deepEqual([...stageByBatch.values()],[2,2]);const done=vector(s);tick(A,20);assert.deepEqual(vector(s),done);
 begin(trial,stage,v);assert.deepEqual(vector(s),initial);use('contrast');assert.equal(s.totalstages,1);assert.equal(s.lastchain,1);assert.equal(s.cascades,0);assert.equal(s.markcount,0);assert.equal(s.score,10*s.clears);
 if(s.maxgroups>=2){assert.equal(s.lastgroups,s.maxgroups);simultaneous++;}
 begin(trial,stage,v);use('finite');assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.score,0);assert.equal(s.clears,0);assert.equal(s.pairsused,3);assert.equal(s.placements,3);assert.equal(s.markcount,0);
 assert(components(s).every(g=>g.cells.length<4));
 begin(trial,stage,v);use('cascade');assert.equal(s.mode,3);assert.equal(s.chain,1);use('resume-resolution');assert.equal(s.phase,1);
 begin(trial,stage,v);use('partial');assert.equal(s.pairlive,1);assert.equal(s.mode,1);assert.equal(s.py,5);use('resume');assert.equal(s.phase,1);
 begin(trial,stage,v);use('middle');assert.equal(s.batch,1);assert.equal(s.markcount,1);assert.equal(s.mode,0);assert.equal(s.phase,0);const bank={...s};tick(0,2700);assert.equal(s.age,bank.age+2700);for(const k of fields.filter(k=>k!=='age'&&k!=='prev'))assert.equal(s[k],bank[k]);use('win');assert.equal(s.phase,1);
 if(trial){begin(1,0,v);tick(0,2700);assert.equal(s.qual,0);assert.equal(s.mode,0);assert.equal(s.score,0);use('win');assert.equal(s.phase,1);assert(s.age>2700);}
 begin(trial,stage,v);tick(0,1800);tick(0,1,1);assert.equal(s.phase,3);assert.equal(s.reason,3);assert.equal(s.qual,0);
 let rng=215+trial*90+v;
 begin(trial,stage,v);
 for(let j=0;j<700;j++){if(s.phase)begin(trial,stage,v);rng=(Math.imul(1664525,rng)+1013904223)>>>0;tick((rng>>>26)&63);}
}
assert.equal(short.size,8);assert.equal(full.size,8);assert(bent>0&&simultaneous>=4&&splitProof>=32);
// Actual two opposite rotations from identical initial pair and tray.
begin(1,0,0);const base=vector(s),a0=s.id0,b0=s.id1;tick(A);assert.equal(s.orient,3);assert.equal(s.id0,a0);assert.equal(s.id1,b0);assert.equal(s.qual,1);
begin(1,0,0);assert.deepEqual(vector(s),base);tick(B);assert.equal(s.orient,1);assert.equal(s.id0,a0);assert.equal(s.id1,b0);
begin(1,0,0);pulse(L);tick();pulse(L);assert.equal(s.px,0);const old={...s};pulse(A);assert.equal(s.orient,0);assert.equal(s.px,old.px);assert.equal(s.py,old.py);assert.equal(s.id0,old.id0);assert.equal(s.id1,old.id1);assert.equal(s.rejects,old.rejects+1);
begin(1,0,0);tick(D,3);assert.equal(s.py,5);tick();pulse(B);tick();assert.equal(s.orient,1);const prior={...s};assert(!legal(s,s.px,s.py,2));pulse(B);assert.equal(s.orient,1);assert.equal(s.px,prior.px);assert.equal(s.py,prior.py);assert.equal(s.id0,prior.id0);assert.equal(s.id1,prior.id1);assert.equal(s.rejects,prior.rejects+1);
begin(1,0,0);use('contrast');assert.equal(s.lastgroups,2);assert.equal(s.lastchain,1);assert.equal(s.totalstages,1);assert.equal(s.clears,8);assert.equal(s.score,80);assert.equal(s.cascades,0);
begin(1,0,0);use('overflow');assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.score,0);assert.equal(s.clears,0);assert(components(s).every(g=>g.cells.length<4));assert(components(s).some(g=>g.cells.length===3));assert(diagonalSeparate(s));
begin(1,0,3);use('finite');assert(components(s).some(g=>g.cells.length===2));assert(components(s).some(g=>g.cells.length===3));assert(diagonalSeparate(s));assert.equal(s.score,0);
begin(1,0,0);tick(0,2700);use('finite');assert.equal(s.phase,2);assert.equal(s.reason,1);assert(s.age>2700);
const result=spawnSync(native,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:256*1024*1024});assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trim().split('\n'),expected);
console.log('PASS independent twin physical identity / JS / native / WASM '+checks+' transitions × '+fields.length+' fields');
console.log('PASS 8+8 distinct trays; real opposite rotation and both footprint blocked; one tile at rest while other falls; bent/orthogonal clusters ≥4, two/three/diagonal no clear; simultaneous two groups one chain; real different-ID auto cascade after fall, masses/scores unique, finite and overflow losses, actual 45s safe late and active resume.');

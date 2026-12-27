import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {begin,act,state,flatten,plan,query,choosePlacement,legalPlacements,totals,cpuChoice,cells,L,R,U,D,A,B,move} from './fixtures/hidden-shape-reference.mjs';
const {instance}=await WebAssembly.instantiate(await readFile(process.argv[3])),c=instance.exports;
assert.deepEqual(Object.keys(c).sort(),['memory','shape_act','shape_begin','shape_get','shape_tick']);
assert.equal(c.shape_get(10000),-1);
const traces=[];
const add=(stage,short,seed,timed,moves,name)=>traces.push({stage,short,seed,timed,moves,name});
let setups=0;
for(let i=0;i<8;i++){
 for(const short of [true,false]){
  const p=plan(i,short,i);add(i,short,i,false,p.moves,'genuine public-clue win');
  const s=begin(i,short,i);const seen=new Set();
  // Exhaustively verify no legal partial placement strands later required
  // strips. Enumerate all legal two/three-strip placements, not just seed plan.
  function recurse(q){if(q.mode)return;const choices=legalPlacements(q);assert.ok(choices.length,'all partial placements remain completable');setups++;for(const [at,r] of choices){
   const child=structuredClone(q);choosePlacement(child,at,r);const key=child.player.board.join('')+':'+child.placed;
   if(!seen.has(key)){seen.add(key);recurse(child);}
  }}
  if(!short||i===0)recurse(s);
 }
 for(const r of [1,2]){const p=plan(i,true,i,2,r);add(i,true,i,false,p.moves,'natural loss '+r);}
 const p=plan(i,true,i),q=begin(i,true,i);
 const setup=p.moves.slice(0,p.setup);for(const a of setup)act(q,a);
 const test=[...setup];
 // Real actual partially occupied cell: never whole identity after one.
 const cell=q.rival.board.findIndex(Boolean);test.push(...query(q,cell));assert.equal(q.rival.seen[cell],2);assert.equal(q.rival.done.size,0);
 const t=q.turn,b=q.cpuTurns;test.push(A);act(q,A);assert.equal(q.turn,t);assert.equal(q.cpuTurns,b);assert.equal(q.event,3);
 // Timeout is not a success and idle has no qualification.
 add(i,true,i,false,test,'partial identity + duplicate');
 add(i,true,i,true,Array(551).fill(0),'native idle timeout');
 // Rotation is real geometry; rejected fit cannot spend a placement.
 const r=begin(i,true,i),invalid=[...move(r,r.w-1),A];act(r,A);assert.equal(r.event,1);assert.equal(r.placed,0);
 invalid.push(B,A);act(r,B);act(r,A);assert.equal(r.placed,1);assert.deepEqual(r.player.board.flatMap((v,j)=>v?[j]:[]),[r.w-1,2*r.w-1]);
 // Next placement at same anchor invalid: overlapping horizontal and vertical.
 invalid.push(A);act(r,A);assert.equal(r.event,1);invalid.push(B,A);act(r,B);act(r,A);assert.equal(r.event,1);assert.equal(r.placed,1);
 add(i,true,i,false,invalid,'rotate/overlap/OOB');
 // Genuine late clear on the exact same short trace, hosted untimed.
 add(i,true,i,false,[...setup,...Array(620).fill(0),...p.moves.slice(p.setup)],'late win');
}
// CPU observation equivalence: find two independent legal boards with the
// same public totals and different occupied cells, without opponent secrets.
const layouts=new Map();let pair;
for(const [a,ar] of legalPlacements(begin(0,true,0))){
 const q=begin(0,true,0),first=choosePlacement(q,a,ar);
 for(const [b,br] of legalPlacements(q)){
  const r=structuredClone(q),m=[...first,...choosePlacement(r,b,br)],tot=totals(r.w,r.h,r.player.board),key=tot.rows.join(',')+'/'+tot.cols.join(',');
  const old=layouts.get(key);
  if(old&&old.state.player.board.some((v,i)=>Boolean(v)!==Boolean(r.player.board[i]))){pair=[old,{state:r,m}];break;}
  layouts.set(key,{state:r,m});
 }
 if(pair)break;
}
assert.ok(pair,'same totals distinct hidden layouts');
const [left,right]=pair;assert.notDeepEqual(left.state.player.board,right.state.player.board);
const clue=totals(left.state.w,left.state.h,left.state.player.board);assert.deepEqual(clue,totals(right.state.w,right.state.h,right.state.player.board));
const choice=cpuChoice(left.state.w,left.state.h,left.state.player.seen,clue.rows,clue.cols,left.state.cpuSeed,0,0);
assert.equal(choice,cpuChoice(right.state.w,right.state.h,right.state.player.seen,clue.rows,clue.cols,right.state.cpuSeed,0,0));
for(const {state:s,m} of pair){const moves=[...m,...query(s,0)];assert.equal(s.lastCpu,choice);add(0,true,0,false,moves,'observationally indistinguishable hidden layouts');}
// Deterministic adversarial arbitrary input and actual terminal traces.
let rnd=0x8bba11;function rand(n){rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd%n;}
for(let i=0;i<130;i++){
 const short=i%2===0,stage=i%8,seed=rand(8),timed=i%5===0;
 const m=Array.from({length:180},()=>[0,L,R,U,D,A,B][rand(7)]);
 add(stage,short,seed,timed,m,'mixed actual actions');
}
const input=traces.map(t=>[t.stage,+t.short,t.seed,+t.timed,...t.moves,-1].join(' ')).join('\n')+'\n';
const native=spawnSync(process.argv[2],[],{input,encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(native.status,0,native.stderr);const lines=native.stdout.trim().split('\n');let index=0;
for(const t of traces){
 const s=begin(t.stage,t.short,t.seed,t.timed);c.shape_begin(t.stage,+t.short,t.seed,+t.timed);
 for(let step=0;step<=t.moves.length;step++){
  if(step){const k=t.moves[step-1];const a=act(s,k),b=k?c.shape_act(k):c.shape_tick();assert.equal(+a,b,t.name+' accepted '+step);}
  const expected=flatten(s),wasm=Array.from({length:expected.length},(_,i)=>c.shape_get(i));assert.equal(expected.length,138);
  assert.deepEqual(wasm,expected,t.name+' WASM '+step);assert.deepEqual(lines[index++].split(',').map(Number),expected,t.name+' native '+step);
  // Entire rival clue board remains secret until placement, and partial
  // identities are never reported. Every confirmed public component exact.
  const x=state(s);if(!x.mode)assert.ok(x.rows.every(v=>!v)&&x.cols.every(v=>!v));
  for(let id=1;id<=s.lens.length;id++){const got=x.view.filter(v=>v===id+2).length;assert.ok(got===0||got===s.lens[id-1]);}
  assert.equal(x.mine,s.rival.done.size);assert.equal(x.theirs,s.player.done.size);
 }
}
assert.equal(lines.length,index);
console.log(JSON.stringify({traces:traces.length,observations:index,fields:138,exhaustivePartialSetups:setups,privacyPair:pair.map(p=>p.state.player.board),sameChoice:choice,all8ShortAndFull:true,trueCpuBudgetClockLoss:true,partialAndDuplicate:true,rotateOverlapOOB:true,late:true,errors:0}));

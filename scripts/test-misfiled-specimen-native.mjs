import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {begin,act,tick,state,vector,fields,winPlan,recoveryPlan,faultPlan,budgetPlan,takePlan,refilePlan,seek,play,clone,canonical,L,R,U,D,A,B} from './fixtures/misfiled-specimen-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const c=(await WebAssembly.instantiate(await readFile(wasm))).instance.exports,traces=[];
const manhattan=(a,b)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
function integrity(s){
 const q=state(s);
 assert.ok(q.loc0!==q.loc1||q.loc0===-3,'two specimens cannot share a live shelf/custodian');
 assert.equal(q.filed,(q.loc0===-3?1:0)|(q.loc1===-3?2:0));
 assert.equal(q.held,q.loc0===-1?1:q.loc1===-1?2:0);
 assert.equal(q.cartheld,q.loc0===-2?1:q.loc1===-2?2:0);
 assert.equal(q.faults,q.thefts);assert.ok(q.recoveries<=q.relocations&&q.relocations<=q.thefts);
 if(q.cartheld)assert.ok(q.cartsteps>=0&&q.pickupfrom>=0);
 assert.equal(manhattan(q.cart,q.nextcart),1);
}
function run(label,stage,short,variant,timed,commands,verify){
 const s=begin(stage,short,variant,timed),samples=[vector(s)],observations=[state(s)];
 c.specimen_begin(stage,+short,variant,+timed);assert.deepEqual(fields.map((_,i)=>c.specimen_get(i)),samples[0],label);
 for(const k of commands){
  const expected=k?Number(act(s,k)):tick(s),before=observations.at(-1);
  assert.equal(k?c.specimen_act(k):c.specimen_tick(),expected,label+' action');
  integrity(s);const actual=state(s);const observation=vector(s);samples.push(observation);observations.push(actual);
  assert.deepEqual(fields.map((_,i)=>c.specimen_get(i)),observation,label+' observation '+samples.length);
  if(k&&expected){assert.equal(manhattan(before.cart,actual.cart),1,'cart moved precisely one physical cell per accepted turn');assert.equal(actual.turn,before.turn+1);}
  if(k&&!expected)assert.deepEqual(actual,before,'invalid action had no effect');
  for(const id of [0,1])if(before['loc'+id]===-3)assert.equal(actual['loc'+id],-3,'submitted specimen protected');
 }
 verify?.(s,observations);traces.push({label,line:[stage,+short,variant>>>0,+timed,...commands,-1].join(' '),samples});return state(s);
}
const receipts=[];
for(let seed=0;seed<8;seed++)for(const short of [true,false]){
 const b=begin(seed,short,seed),w=winPlan(b),r=recoveryPlan(b),f=faultPlan(b),u=budgetPlan(b);
 run('avoid all contact theft '+short+' '+seed,seed,short,seed,false,w.moves,(s,z)=>{assert.equal(s.phase,1);assert.equal(s.faults,0);assert.equal(state(s).filed,3);assert.equal(s.player,s.g.desk);assert.equal(s.relocations,0);assert.equal(s.recoveries,0);assert.ok(z.some(x=>x.filed===1||x.filed===2));});
 run('actual custody, moves, refile & clear '+short+' '+seed,seed,short,seed,false,r.moves,(s,z)=>{
  const take=z[r.taken],previous=z[r.taken-1],drop=z[r.dropped],recover=z[r.recovered];
  assert.equal(previous.loc0,-1,'player actually held first');assert.equal(take.loc0,-2);assert.equal(take.held,0);assert.equal(take.cartheld,1);
  assert.ok(previous.cart===take.pos||take.cart===take.pos,'physical contact at prior/post cart location');
  const journey=z.slice(r.taken,r.dropped);assert.ok(journey.length>=2,'meaningful multi-turn carrying, not teleport');
  assert.ok(journey.every(x=>x.loc0===-2));assert.ok(new Set(journey.map(x=>x.cart)).size>=2);
  assert.ok(journey.at(-1).cartsteps>=2);
  assert.equal(drop.loc0,drop.cart);assert.notEqual(drop.loc0,take.pickupfrom);assert.notEqual(drop.loc0,take.old0);assert.equal(drop.cartheld,0);assert.equal(drop.relocations,1);
  assert.equal(recover.loc0,-1);assert.equal(recover.recoveredmask&1,1);assert.equal(recover.lastpickup,drop.loc0);assert.equal(recover.recoveries,1);assert.equal(s.phase,1);assert.equal(state(s).filed,3);assert.equal(s.faults,1);
 });
 run('repeated three actual thefts '+short+' '+seed,seed,short,seed,false,f.moves,(s,z)=>{
  assert.equal(s.reason,1);assert.equal(s.phase,2);assert.equal(s.faults,3);assert.equal(s.relocations,2);assert.equal(s.recoveries,2);
  assert.equal(z.filter((x,i)=>i&&x.thefts>z[i-1].thefts).length,3);assert.equal(state(s).filed,0);
 });
 run('accepted move & finite turn loss '+short+' '+seed,seed,short,seed,false,u.moves,s=>{assert.equal(s.reason,2);assert.equal(s.turn,s.budget);assert.equal(s.faults,0);assert.equal(s.qualified,1);});
 if(short)run('late continued actual custody '+seed,seed,true,seed,false,[...r.moves.slice(0,r.taken),...Array(620).fill(0),...r.moves.slice(r.taken)],s=>{assert.equal(s.phase,1);assert.equal(s.age,620);assert.equal(s.recoveries,1);});
 receipts.push({seed,short,avoid:w.moves.length,recovery:r.moves.length,contact:r.taken,drop:r.dropped,threeThefts:f.moves.length,score:state(r.s).score});
}
// Distinct negative: no record from early desk; empty contacts and stale old shelf never create it.
const x=begin(0,true,0),a=takePlan(x),d=clone(a.s),trans=[];
while(state(d).cartheld){assert.ok(act(d,B));trans.push(B);}
const drop=state(d).loc0,old=state(d).old0,atOld=seek(d,z=>z.player===old,z=>!z.phase&&z.faults===1,[L,R,U,D,B]);
assert.notEqual(drop,old);
run('stale shelf, empty cart contact, early one-record exit',0,true,0,false,[A,B,...seek(begin(0,true,0),s=>s.emptycontacts>0,s=>!s.phase,[L,R,U,D,B]).moves],(s,z)=>{assert.equal(z[1].turn,0);assert.equal(z[2].qualified,0);assert.ok(s.emptycontacts>0);assert.equal(s.faults,0);assert.equal(state(s).held,0);assert.equal(state(s).filed,0);});
run('relocation followed by stale old shelf A',0,true,0,false,[...a.moves,...trans,...atOld.moves,A],(s,z)=>{const p=z.at(-1);assert.equal(p.pos,old);assert.equal(p.loc0,drop);assert.equal(p.held,0);assert.equal(p.recoveries,0);assert.deepEqual(p,z.at(-2));});
const avoid=winPlan(x),mid=clone(x);let q=[];
for(const k of avoid.moves){q.push(k);act(mid,k);if(state(mid).filed&&state(mid).filed!==3)break;}
assert.equal(mid.player,mid.g.desk);
run('one submitted specimen and extra A at desk rejected',0,true,0,false,[...q,A],(s,z)=>{assert.notEqual(state(s).filed,3);assert.equal(state(s).pos,state(s).desk);assert.equal(s.phase,0);assert.deepEqual(z.at(-2),z.at(-1));});
const pickup=takePlan(x).moves.slice(0,takePlan(x).pickup),atPickup=play(clone(x),pickup);
run('duplicate pickup rejected while holding',0,true,0,false,[...pickup,A],(s,z)=>{assert.equal(state(s).held,1);assert.equal(state(s).loc0,-1);assert.deepEqual(z.at(-2),z.at(-1));});
run('native time distinct',0,true,0,true,Array(550).fill(0),s=>{assert.equal(s.phase,2);assert.equal(s.reason,3);assert.equal(s.qualified,0);assert.equal(s.turn,0);});
run('only wait never qualifies',0,true,0,false,[B,B,B],s=>{assert.equal(s.qualified,0);assert.equal(s.turn,3);assert.equal(s.faults,0);});
const p=canonical();
run('canonical actual cart-held',0,true,0,false,p,s=>{const q=state(s);assert.equal(q.phase,0);assert.equal(q.loc0,-2);assert.equal(q.cartheld,1);assert.ok(q.cartsteps>=1);assert.equal(q.held,0);});
let rng=0x42bbf37;const draw=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng;};
for(let i=0;i<256;i++)run('mixed trace '+i,i%8,Boolean(i&1),draw(),Boolean(i&2),Array.from({length:176},()=>[L,R,U,D,A,B,0,3,63][draw()%9]));
const packet=traces.map(x=>x.line).join('\n')+'\n';
const result=spawnSync(native,{input:packet,encoding:'utf8',maxBuffer:96*1024*1024});assert.equal(result.status,0,result.stderr);
const lines=result.stdout.trim().split('\n');let cursor=0;
for(const t of traces)for(const sample of t.samples){assert.deepEqual(lines[cursor++].split(',').map(Number),sample,t.label+' native');}
assert.equal(cursor,lines.length);console.log('native/WASM/independent custody reference',traces.length,'traces',cursor,'observations',fields.length,'fields');console.log(JSON.stringify(receipts));console.log('canonical',JSON.stringify(p));

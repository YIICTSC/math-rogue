import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {begin,act,tick,state,vector,fields,winPlan,failurePlan,canonical,L,R,U,D,A,B,play,clone} from './fixtures/perimeter-envelope-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const c=(await WebAssembly.instantiate(await readFile(wasm))).instance.exports,traces=[];
function run(label,stage,small,variant,timed,commands,verify){
 const s=begin(stage,small,variant,timed),samples=[vector(s)],snapshots=[state(s)];
 c.envelope_begin(stage,+small,variant,+timed);
 assert.deepEqual(fields.map((_,i)=>c.envelope_get(i)),samples[0],label);
 for(const k of commands){
  const expected=k?Number(act(s,k)):tick(s);
  assert.equal(k?c.envelope_act(k):c.envelope_tick(),expected,label+' action');
  const observation=vector(s);samples.push(observation);snapshots.push(state(s));
  assert.deepEqual(fields.map((_,i)=>c.envelope_get(i)),observation,label+' observation '+samples.length);
 }
 verify?.(s,snapshots);
 traces.push({label,line:[stage,+small,variant>>>0,+timed,...commands,-1].join(' '),samples});
 return state(s);
}
const shortWins=[],fullWins=[];
for(let seed=0;seed<8;seed++){
 const w=winPlan(begin(0,true,seed));shortWins.push(w.moves);
 run('short clear '+seed,0,true,seed,true,w.moves,(s)=>{assert.equal(s.phase,1);assert.equal(s.found,3);assert.equal(s.filed,3);assert.equal(s.returned,1);assert.equal(s.pos,s.hatch);assert.ok(s.unique>=7);assert.ok(s.moves<=s.budget);});
 for(let reason of [1,2]){
  const loss=failurePlan(begin(0,true,seed),reason);
  run('true loss '+seed+' '+reason,0,true,seed,false,loss.moves,s=>{assert.equal(s.phase,2);assert.equal(s.reason,reason);assert.equal(reason===1?s.faults:s.moves,reason===1?s.limit:s.budget);});
 }
 run('late untimed '+seed,0,true,seed,false,[...Array(480).fill(0),...w.moves],s=>{assert.equal(s.phase,1);assert.equal(s.age,480);});
}
for(let stage=0;stage<8;stage++){
 const w=winPlan(begin(stage,false,0));fullWins.push(w.moves);
 run('full clear '+stage,stage,false,0,false,w.moves,s=>{assert.equal(s.phase,1);assert.equal(s.filed,3);assert.equal(s.returned,1);assert.equal(s.pos,s.hatch);});
 const loss=failurePlan(begin(stage,false,0),2);
 run('full budget loss '+stage,stage,false,0,false,loss.moves,s=>{assert.equal(s.phase,2);assert.equal(s.reason,2);});
}
run('shared edge and four independent edges',0,true,0,false,[A,R,R,D,L,R,L,U,A,D,R,D],(s,z)=>{
 assert.equal(z[0].accepted,z[1].accepted,'early hatch rejected');
 assert.equal(z[4].cell1,3,'top and east');assert.equal(z[4].cell2&8,8,'same corridor is cell 2 west');assert.equal(z[4].unique-z[3].unique,1,'shared edge physically counts once');
 assert.equal(z[5].cell1,7);assert.equal(z[5].label1,0);assert.equal(z[5].found,0);
 assert.equal(z[6].unique,z[5].unique);assert.equal(z[7].cell1,7);assert.equal(z[7].label1,0);
 assert.equal(z[8].cell1,15);assert.equal(z[8].label1,1);assert.equal(z[8].found,1);assert.equal(z[9].filed,1);
 assert.equal(z[12].label1,1,'opened label remains unchanged');assert.equal(z[12].filed,1);
});
// Every individual side is necessary, not merely the one illustrated
// in the canonical replay. Search real graph paths, never inject a mask.
for(let missing=0;missing<4;missing++){
 const start=begin(0,true,0),cell=start.g.cells[1],until=15^(1<<missing),queue=[{s:start,path:[]}],seen=new Set();let example;
 for(let i=0;i<queue.length&&!example;i++){
  const {s,path}=queue[i],mask=state(s).cell1;if(s.phase||mask&(1<<missing))continue;
  const hash=[s.pos,s.city,s.moves%s.stride,mask,s.faults].join(':');if(seen.has(hash))continue;seen.add(hash);
  if(mask===until){const edge=[...s.g.neighbors[s.pos]].find(([,e])=>e.key===cell.edges[missing].key);if(edge){const n=clone(s);act(n,edge[0]);if(!n.phase)example={path,close:edge[0]};}}
  for(const k of [L,R,U,D]){const n=clone(s);if(act(n,k))queue.push({s:n,path:[...path,k]});}
 }
 assert.ok(example,'reachable three-side mask '+missing);
 run('all four independent sides necessary '+missing,0,true,0,false,[...example.path,example.close],(s,z)=>{
  assert.equal(z.at(-2).cell1,until);assert.equal(z.at(-2).label1,0);assert.equal(z.at(-1).cell1,15);assert.equal(z.at(-1).label1,1);
 });
}
run('revealed record cannot be filed at unrelated node',0,true,0,false,[...canonical.slice(0,7),L,A,R,A],(s,z)=>{
 assert.equal(z.at(-4).pos,s.hatch);assert.equal(z.at(-4).found,1);assert.equal(z.at(-3).filed,0);assert.equal(z.at(-3).accepted,z.at(-4).accepted);assert.equal(z.at(-1).filed,1);
});
const openBeforeHatch=begin(0,true,0),winning=winPlan(openBeforeHatch).moves,nonHatch=[];let foundNonHatch=false;
for(const k of winning){nonHatch.push(k);act(openBeforeHatch,k);if(openBeforeHatch.filed===3&&openBeforeHatch.pos!==openBeforeHatch.hatch){foundNonHatch=true;break;}}
assert.ok(foundNonHatch,'two actual cards filed away from hatch');
run('both cards still require physical return',0,true,0,false,[...nonHatch,A],(s,z)=>{assert.equal(s.filed,3);assert.notEqual(s.pos,s.hatch);assert.equal(s.returned,0);assert.equal(s.phase,0);assert.equal(z.at(-1).accepted,z.at(-2).accepted);});
const witness=run('canonical actual active state',0,true,0,false,canonical,s=>{assert.equal(s.phase,0);assert.equal(s.filed,1);assert.ok(s.unique>4);});
const open=play(begin(0,true,0),canonical.slice(0,8));assert.equal(open.filed,1);
const pathToHatch=[];let p=open.pos;
while(open.g.nodes[p][0]>0){pathToHatch.push(L);p=open.g.neighbors[p].get(L).next;}
while(open.g.nodes[p][1]>0){pathToHatch.push(U);p=open.g.neighbors[p].get(U).next;}
run('one label cannot return',0,true,0,false,[...canonical.slice(0,8),...pathToHatch,A],(s,z)=>{assert.equal(s.pos,s.hatch);assert.equal(s.filed,1);assert.equal(s.returned,0);assert.equal(s.phase,0);assert.equal(z.at(-1).accepted,z.at(-2).accepted);});
run('no input qualification and hint cannot reveal',0,true,0,false,[B,B,A,...Array(480).fill(0)],s=>{assert.equal(s.qualified,0);assert.equal(s.found,0);assert.equal(s.filed,0);assert.equal(s.moves,0);assert.equal(s.phase,0);});
run('standalone deadline',0,true,0,true,Array(430).fill(0),s=>{assert.equal(s.phase,2);assert.equal(s.reason,3);assert.equal(s.age,420);});
let rng=0x20959ce,random=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
for(let j=0;j<320;j++){const v=random(),codes=[0,L,R,U,D,A,B,64,128,3];run('mixed '+j,v%8,!!(v&8),v>>>4,!!(v&256),Array.from({length:96},()=>codes[random()%codes.length]));}
const out=spawnSync(native,[],{input:traces.map(t=>t.line).join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});
assert.equal(out.status,0,out.stderr);
const lines=out.stdout.trim().split('\n');let count=0;
for(const t of traces)for(const sample of t.samples)assert.deepEqual(lines[count++].split(',').map(Number),sample,t.label+' native '+count);
assert.equal(count,lines.length);
console.log(JSON.stringify({tests:traces.length,samples:count,fields:fields.length,shortWins,fullWins,witness}));

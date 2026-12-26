import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {begin,act,tick,vector,fields,plan,A,B,L,R,D,U,stateVector,fullSeeds} from './fixtures/forked-field-notebook-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const bin=await readFile(wasm),core=(await WebAssembly.instantiate(bin)).instance.exports;
const traces=[],labels=[];
function run(label,stage,short,variant,timed,inputs,inspect){
 const s=begin(stage,short,variant,timed),observations=[vector(s)];
 core.notebook_begin(stage,+short,variant,+timed);
 assert.deepEqual(fields.map((_,i)=>core.notebook_get(i)),observations[0],label+' start');
 const snapshots=[{...s}];
 for(let k of inputs){
  let result=k?Number(act(s,k)):tick(s);assert.equal(k?core.notebook_act(k):core.notebook_tick(),result,label+' accepted/phase');
  let expected=vector(s);observations.push(expected);snapshots.push({...s});
  assert.deepEqual(fields.map((_,i)=>core.notebook_get(i)),expected,label+' sample '+observations.length);
 }
 inspect?.(s,snapshots);
 traces.push({line:[stage,+short,variant,+timed,...inputs,-1].join(' '),observations});labels.push(label);
 return s;
}
for(let variant=0;variant<8;variant++){
 const w=plan(0,true,variant,5);
 run('short win '+variant,0,true,variant,false,w.moves,(s,ss)=>{
  assert.equal(s.records,2);assert.equal(s.crossings,2);assert.ok(s.supplies>0);assert.ok(s.growth>=1);
  assert.ok(ss.some(q=>q.region===1&&q.count>=2));assert.ok(ss.some(q=>q.chosen>=0));
 });
 const loss=plan(0,true,variant,6,{reason:v=>v===2||v===3||v===4});
 run('short true loss '+variant,0,true,variant,false,loss.moves,s=>assert.equal(s.phase,6));
 run('late untimed '+variant,0,true,variant,false,[...Array(510).fill(0),...w.moves],s=>{assert.equal(s.phase,5);assert.equal(s.age,510);});
}
for(let stage=0;stage<8;stage++){
 const w=plan(stage,false,fullSeeds[stage],5);
 run('full '+stage,stage,false,fullSeeds[stage],false,w.moves,s=>{assert.equal(s.phase,5);assert.equal(s.records,s.regions);assert.ok(s.crossings>=3);assert.ok(s.supplies>0);});
 const research=plan(stage,false,fullSeeds[stage],5,{paths:v=>v!==0});
 run('full alternative '+stage,stage,false,fullSeeds[stage],false,research.moves,s=>assert.ok(s.paths));
}
let both=[],erase,shortage;
for(let variant=0;variant<8;variant++){
 try{
  const a=plan(0,true,variant,5,{paths:0}),b=plan(0,true,variant,5,{paths:v=>(v&1)!==0});
  both.push({variant,a,b});
 }catch{}
 if(!erase)try{erase={variant,...plan(0,true,variant,3,{erased:v=>v>0})};}catch{}
 if(!shortage)try{shortage={variant,...plan(0,true,variant,6,{reason:2})};}catch{}
}
assert.equal(both.length,8,'both first-region forks viable on every identical seed');assert.ok(erase,'real provisional erasure');assert.ok(shortage,'real ration failure');
const {variant,a,b}=both[0];
const aState=run('safe path same-seed',0,true,variant,false,a.moves,s=>assert.equal(s.paths,0));
const bState=run('study path same-seed',0,true,variant,false,b.moves,s=>assert.ok(s.paths&1));
assert.notEqual(aState.score,bState.score);
const bad=run('blank extension erases all',0,true,erase.variant,false,erase.moves,(s,ss)=>{
 assert.equal(s.provisional,0);assert.ok(s.erased>0);assert.equal(s.riskvalue,0);assert.ok(ss.at(-2).provisional>=3);assert.equal(s.phase,3);
});
const er=erase.moves.slice(0,-1);const keep=run('same preceding report bank instead',0,true,erase.variant,false,[...er,B]);
assert.equal(keep.phase,4);assert.ok(keep.banked>=3);assert.equal(keep.erased,0);
run('mandatory supply cost shortage',0,true,shortage.variant,false,shortage.moves,(s,ss)=>{
 assert.equal(s.reason,2);assert.ok(s.records>=1);assert.equal(ss.at(-2).phase,4);
});
run('irreversible fork and invalid holds',0,true,variant,false,[A,R,D,L,U,B],(s,ss)=>{
 assert.equal(s.phase,1);assert.equal(s.chosen,0);assert.equal(s.accepted,1);assert.equal(s.supplies,4);assert.deepEqual(vector(s),vector(ss[1]));
});
run('idle no qualifier',0,true,0,false,Array(560).fill(0),s=>{assert.equal(s.qualified,0);assert.equal(s.phase,0);});
run('standalone native deadline',0,true,0,true,Array(460).fill(0),s=>{assert.equal(s.phase,6);assert.equal(s.reason,5);assert.equal(s.qualified,0);});
for(let variant=0;variant<8;variant++)run('untimed full tick persistence '+variant,variant,false,variant,false,Array(570).fill(0),s=>assert.equal(s.phase,0));
// Diverse invalid/valid mixed transitions, including repeated terminal actions,
// all native-visible fields compared at every sample against independent oracle.
let rng=0x25ca1c0f,random=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
for(let j=0;j<260;j++){
 let n=random(),k=[0,L,R,U,D,A,B,63,128];
 const input=Array.from({length:94},()=>k[random()%k.length]);
 run('mixed '+j,n%8,!!(n&8),n>>>4,!!(n&256),input);
}
const input=traces.map(t=>t.line).join('\n')+'\n';
const out=spawnSync(native,[],{input,encoding:'utf8',maxBuffer:128*1024*1024});
assert.equal(out.status,0,out.stderr);
const lines=out.stdout.trim().split('\n');let index=0;
for(let i=0;i<traces.length;i++)for(let w of traces[i].observations)assert.deepEqual(lines[index++].split(',').map(Number),w,labels[i]+' native sample '+index);
assert.equal(index,lines.length);
console.log(JSON.stringify({tests:traces.length,samples:index,fields:fields.length,both:both.map(x=>x.variant),safe:a.moves,research:b.moves,variant,erase:{variant:erase.variant,moves:erase.moves,state:stateVector(bad)},shortage:{variant:shortage.variant,moves:shortage.moves},shortWinners:Array.from({length:8},(_,i)=>plan(0,true,i,5).moves),fullWinners:Array.from({length:8},(_,i)=>plan(i,false,fullSeeds[i],5).moves)}));

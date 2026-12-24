import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {boards,solutionIndex,wordsFor} from './fixtures/leword-vocabulary-driver.mjs';
const binary=process.argv[2],file=process.argv[3];
const mod=new WebAssembly.Module(readFileSync(file));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=new WebAssembly.Instance(mod).exports;
const traces=[];let count=0,solved=0,lost=0,invalid=0,duplicate=0;
function oracle(stage,en,seed,short){
 const level=short?8:stage,words=wordsFor(level,!!en),keys=[...new Set([...words.join('')])].map(c=>c.codePointAt(0)).sort((a,b)=>a-b),answer=[...words[solutionIndex(level,seed)]].map(c=>c.codePointAt(0));
 const o={stage:level,en:+!!en,short:+!!short,limit:short?3:6,turn:0,cursor:0,current:[],help:0,phase:0,invalid:0,score:0,attempted:0,accepted:0,age:0,cut:0,keys,seed:(seed>>>0)%6,history:[],marks:[]};
 function tick(mask){if(mask===-1){if(!o.phase){o.phase=3;o.cut=1;}return;}if(o.phase)return;o.age++;
  if(o.help){if(mask&48)o.help=0;return;}
  let next=o.cursor;if(mask&1)next=(next+keys.length-1)%keys.length;else if(mask&2)next=(next+1)%keys.length;else if(mask&4)next=next>=6?next-6:next;else if(mask&8)next=next+6<keys.length?next+6:next;o.cursor=next;
  if(mask&32){if(o.current.length){o.current.pop();o.invalid=0;}else o.help=1;return;}
  if(!(mask&16))return;
  if(o.current.length<5){o.current.push(keys[next]);o.invalid=0;return;}
  o.attempted++;
  if(!words.includes(String.fromCodePoint(...o.current))){o.invalid=1;return;}
  const counts=new Map(),marks=o.current.map((c,i)=>c===answer[i]?2:0);
  for(let i=0;i<5;i++)if(marks[i]!==2)counts.set(answer[i],(counts.get(answer[i])??0)+1);
  for(let i=0;i<5;i++)if(marks[i]===0&&counts.get(o.current[i])){marks[i]=1;counts.set(o.current[i],counts.get(o.current[i])-1);}
  if(new Set(o.current).size<5)duplicate++;o.history.push(...o.current);o.marks.push(...marks);
  o.turn++;o.accepted++;o.invalid=0;
  if(marks.every(n=>n===2)){o.phase=1;o.score=100+level*10+(o.limit-o.turn)*60;}else if(o.turn===o.limit)o.phase=2;o.current=[];
 }
 function vector(){const a=Array(142).fill(-1);const xs=[o.stage,o.en,o.short,o.limit,o.turn,o.cursor,o.current.length,o.help,o.phase,o.invalid,o.score,o.attempted,o.accepted,o.age,o.cut,o.keys.length,o.seed,o.phase===1||o.phase===2?solutionIndex(level,seed):-1];xs.forEach((x,i)=>a[i]=x);
 for(let i=0;i<30;i++){a[32+i]=keys[i]??0;a[80+i]=o.history[i]??0;a[112+i]=o.marks[i]??0;if(i<5)a[64+i]=o.current[i]??0;}return a}
 return {o,tick,vector,words};
}
const values=()=>Array.from({length:142},(_,k)=>w.leword_get(k));
function run(stage,en,seed,sh,branch){
 const g=oracle(stage,en,seed,sh);w.leword_begin(stage,en,seed,sh);const inputs=[],expected=[];
 function record(){const v=g.vector();assert.deepEqual(values(),v);expected.push(v.join(','));count++;}
 function tick(k){inputs.push(k);g.tick(k);if(k===-1)w.leword_cut();else w.leword_tick(k);record();}
 function put(c){const ix=g.o.keys.indexOf(c.codePointAt(0));while(g.o.cursor!==ix)tick(2);tick(16);}
 function guess(s){for(const c of s)put(c);tick(16);}
 record();const target=solutionIndex(g.o.stage,seed),other=g.words[(target+1)%6];
 tick(32);tick(16); // opening and closing the independently authored vocabulary bank
 if(branch===0){guess(other);guess(g.words[target]);assert.equal(g.o.phase,1);solved++;}
 if(branch===1){for(let i=0;i<g.o.limit;i++)guess(g.words[(target+1+i%5)%6]);assert.equal(g.o.phase,2);lost++;}
 if(branch===2){const s=String.fromCodePoint(g.o.keys[0]).repeat(5);assert(!g.words.includes(s));guess(s);assert.equal(g.o.invalid,1);assert.equal(g.o.turn,0);invalid++;for(let i=0;i<5;i++)tick(32);tick(-1);assert.equal(g.o.phase,3);}
 // Terminal state is immutable for future directional/action edges and host cutoff.
 for(const mask of [1,2,4,8,16,32,-1])tick(mask);
 traces.push({input:[stage,en,seed,sh,...inputs,-999].join(' '),expected});
}
for(let level=0;level<9;level++)for(let en=0;en<2;en++)for(let seed=0;seed<6;seed++)for(let i=0;i<3;i++)run(level,en,seed,+ (level===8),i);
const stdout=spawnSync(binary,{input:traces.map(x=>x.input).join('\n'),encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(stdout.status,0,stdout.stderr);
assert.deepEqual(stdout.stdout.trim().split('\n'),traces.flatMap(x=>x.expected));
assert(solved===108&&lost===108&&invalid===108&&duplicate>0);console.log('PASS native/WASM/independent count oracle '+count+' exact snapshots, '+solved+' wins + '+lost+' genuine exhausted attempts + '+invalid+' invalid/cut trajectories, '+duplicate+' duplicate-word checks; import-free.');

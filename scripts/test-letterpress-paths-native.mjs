import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [exe,wasm,up]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=(await WebAssembly.instantiate(mod)).exports;
const commands=[],log=[];
const v=i=>w.lp_get(i);
function run(cmd,a=0,b=0,c=0){
 commands.push([cmd,a,b,c].join(' '));
 if(cmd==='S')w.lp_begin(a,b);else if(cmd==='T')w.lp_tick(a);else if(cmd==='C')w.lp_cancel();
 const out=Array.from({length:32},(_,i)=>v(i));log.push(cmd==='M'?String(w.lp_deck(a,b,c)):out.join(','));
 return out;
}
const deck=(l,x,at)=>{run('M',l,x,at);return w.lp_deck(l,x,at);};
const tap=k=>{run('T',k);run('T',0);};
function waitFor(fn,cap=200){
 for(let i=0;i<=cap&&!fn();i++)run('T');
 assert(fn(),'authored deck must eventually be ready');
}
function take(l,x,m){
 const d=(m&32)?6:v(10)?7:5;
 const before=v(13);waitFor(()=>deck(l,x,d+1)>0);
 tap(m);waitFor(()=>v(6)===0,25);
 assert.equal(v(2),l);assert.equal(v(3),x);assert.equal(v(13),before+1);
}
function firstLadder(){for(let i=2;i<=6;i++)if(v(29)&(1<<i))return i;throw Error('no ladder');}
function crossing(){
 const ladder=firstLadder();
 for(let x=1;x<=ladder;x++)take(0,x,2);
 take(1,ladder,8);
 for(let x=ladder+1;x<=7;x++)take(1,x,2);
}
function back(){
 const ladder=firstLadder();
 for(let x=7;x>ladder;){
  const d=x-ladder>=2?2:1;
  x-=d;take(1,x,d===2?33:1);
 }
 take(0,ladder,4);
 for(let x=ladder;x>0;){
  const d=x>=2?2:1;
  x-=d;take(0,x,d===2?33:1);
 }
}
function deposit(){
 waitFor(()=>v(30)<45);
 const before=v(9);tap(16);assert.equal(v(9),before+1);assert.equal(v(10),0);
}
const family=new Set();
for(const trial of [0,1])for(let idx=0;idx<(trial?1:8);idx++){
 run('S',idx,trial);
 const schedule=Array.from({length:16},(_,j)=>Array.from({length:23},(_,k)=>deck(j>>3,j%8,3*k)).join('')).join('/');
 assert(!family.has(schedule));family.add(schedule);
 const laps=v(11);
 for(let i=0;i<laps;i++){
  assert.equal(v(9),i);assert.equal(v(10),0);tap(16);assert.equal(v(10),1);assert.equal(v(23),i+1);
  const prev=v(13);tap(34);assert.equal(v(22),i+1);assert.equal(v(13),prev,'heavy vault does not move');
  crossing();assert.equal(v(9),i,'arriving at the press without A cannot finish');
  deposit();if(i+1<laps)back();
 }
 assert.equal(v(0),1);assert.equal(v(9),laps);assert(v(14)>0&&v(24)>0&&v(12)>0);
 assert.equal(v(15),0);const end=Array.from({length:32},(_,i)=>v(i));assert.deepEqual(run('T',16),end);
}
run('S',0,1);tap(16);
for(let i=0;i<3;i++){
 waitFor(()=>deck(0,1,8)===0);tap(2);waitFor(()=>v(6)===0);assert.equal(v(15),i+1);assert.equal(v(9),0);assert.equal(v(10),1);
 if(i<2)waitFor(()=>v(21)===0);
}
assert.equal(v(0),2);assert.equal(v(3),0);assert.equal(v(16),0);
run('S',0,1);for(let i=0;i<840;i++)run('T',i%59===8?16:i%53===3?32:0);
assert.equal(v(0),3);assert.equal(v(1),840);assert.equal(v(9),0);assert.equal(v(12),0);
for(let i=0,n=737;i<4300;i++){
 if(i%201===0)run('S',i%8,+(i%3===0));
 n=(Math.imul(n,1664525)+1013904223)>>>0;run('T',n>>>26);if(i%140===26)run('C');
}
const proc=spawnSync(exe,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:24*1024*1024});
assert.equal(proc.status,0,proc.stderr);assert.deepEqual(proc.stdout.trimEnd().split('\n'),log);
assert.deepEqual(await readFile('public/arcade/letterpress-paths/COPYING.txt'),await readFile(up+'/LICENSE'));
const note=await readFile('public/arcade/letterpress-paths/SOURCE.txt','utf8');
for(const t of ['Press Play On Tape','0c31d9c453a9b7247b57cc487552f116a1a3eaee','L399-L415','L203-L207','No original ROM'])assert(note.includes(t));
console.log('PASS Letterpress Paths '+log.length+' exact snapshots; 8 unique courses plus trial; route/fall/refill/return timing, heavy refusal, explicit score');

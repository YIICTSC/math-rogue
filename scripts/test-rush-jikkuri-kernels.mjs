import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const [id,prefix,previous,current]=process.argv.slice(2);
const create=f=>new WebAssembly.Instance(new WebAssembly.Module(readFileSync(f))).exports;
const old=create(previous),now=create(current);
const start=(m,n,t)=>(m[prefix+'_begin']??m[prefix+'_start'])(n,t,17031);
const read=m=>Array.from({length:80},(_,i)=>m[prefix+'_get'](i));
const tick=(m,a,b)=>m[prefix+'_tick'](a,b);
let cases=0,seed=11667;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>18);
for (const mode of [0,1])for (const room of [0,3,7]){
 start(old,room,mode);start(now,room,mode);assert.deepEqual(read(now),read(old),id+' begin ordinary '+mode);
 for(let f=0;f<3200;f++){
  const input=(f<1200||f%4===0)?0:random()%64, b=input?random()%64:0;
  assert.equal(tick(now,input,b),tick(old,input,b),id+' result '+mode+'/'+room+'/'+f);
  assert.deepEqual(read(now),read(old),id+' ordinary '+mode+'/'+room+'/'+f);cases++;
 }
}
// Real engine states, no injected state. Passive elapsed frames preserve the
// open puzzles well beyond their original limit. Moving courses retain hazards
// and may genuinely terminate on a different (non-timer) condition.
start(now,0,2);const snapshot=read(now);
for(let n=0;n<1900;n++)tick(now,0,0);
const after=read(now);
assert.equal(after.length,snapshot.length);
const open={ 'moonlight-mini-putt':[0,3],'sunbeam-sums':[0,2],'lantern-circuit':[0,3],
 'observatory-lens':[0,3],'frostglass-twin-dock':[0,3],'word-window-archive':[0,3],
 'komorebi-shadow-press':[0,3],'orbit-ledger':[0,2],'tailwind-handoff-lab':[0,2],
 'canal-colorworks':[0,2],'prism-seal-bench':[0,2],'overnight-gear-courier':[0,3],
 'starlight-memory-post':[0,4],'phase-rail-workshop':[0,3],'snowline-repair-cart':[0,3],
 'library-book-relay':[0,3], 'cloud-notebook':[0,2], 'windward-ring-flight':[0,3] };
if(open[id])assert.notEqual(after[open[id][0]],open[id][1],id+' reached native expiry during Jikkuri');
const phaseKey=open[id]?.[0]??0;
 const stillPlaying=id==='starlight-memory-post'?after[phaseKey]===1:after[phaseKey]===0;
 if(stillPlaying){
  const idle=create(current);start(idle,0,2);for(let i=0;i<1900;i++)tick(idle,0,0);
  assert.deepEqual(read(idle),after,id+' independent simulation before late input');
  const press=[2,0,8,0,1,0,4,0,16,0,32,0];
  let lateResponse=false;
  for(let frame=0;frame<96;frame++){
   const input=press[frame%press.length];tick(now,input,input);tick(idle,0,0);
   const quiet=read(idle);if(read(now).some((v,i)=>v!==quiet[i]))lateResponse=true;
  }
  assert(lateResponse,id+' actual controls must change native state beyond old local clock');
 }
 console.log(id+' '+cases+' ordinary exact states; '+(stillPlaying?'late native controls respond':'intrinsic course loss distinct from time'));

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const code=await WebAssembly.compile(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(code),[]);
const first=await WebAssembly.instantiate(code),second=await WebAssembly.instantiate(code);
const w=first.exports,commands=[],snapshots=[],count=()=>w.rain_get(11),handed=()=>w.rain_get(12);
const row=()=>Array.from({length:25},(_,i)=>w.rain_get(i))
 .concat(Array.from({length:6},(_,i)=>w.rain_drop(i>>1,i%2))).join(',');
const begin=(stage,trial)=>{commands.push('b '+stage+' '+trial);assert.equal(w.rain_begin(stage,trial),8);snapshots.push(row());};
const tick=(mask=0)=>{commands.push('t '+mask);w.rain_tick(mask);snapshots.push(row());};
const cancel=()=>{commands.push('c 0');w.rain_cancel();snapshots.push(row());};
const f=i=>w.rain_get(i),tap=n=>{tick(n);tick(0);};
const until=(predicate,why,max=2500)=>{for(let i=0;i<max;i++){if(predicate())return;tick();}assert.fail(why);};
begin(0,1);tick(16);assert.equal(handed(),0,'dry confirmation in interior is inert');
tick(2);tick(2);assert.equal(f(2),2,'held direction is one movement');cancel();tick(2);assert.equal(f(2),3,'cancel releases held edge');
tap(1);until(()=>count()===1,'capture in visible band');
assert.equal(f(3),1);assert.equal(handed(),0,'catch alone does not qualify');
tap(1);tap(1);tick();tick();assert.equal(f(2),0);assert(f(9)<0,'first considered window actually closed');
tap(16);assert.equal(handed(),0);assert.equal(f(3),1,'closed receiver conserves water');
until(()=>f(9)>3,'wait until receiver opens');
tap(1);assert.equal(handed(),1,'an outward nudge actually waters the west bed');
assert.equal(f(5),1);assert.equal(f(6),0);assert.equal(f(0),0);
while(f(2)<3)tap(32);
until(()=>count()===2,'second captured drop');
while(f(2)<5)tap(2);
until(()=>f(10)>3,'east ready');tap(16);
assert.equal(f(0),1);assert.equal(f(5),1);assert.equal(f(6),1);assert.equal(f(13),28);
const freeze=row();tick(2);assert.equal(row(),freeze,'result owns its fixed state');
begin(0,1);until(()=>f(0)!==0,'idle deterministic timeout');assert.equal(f(1),750);assert.equal(f(0),2);assert.equal(handed(),0);
begin(0,0);until(()=>f(0)!==0,'full has its own spill-fail condition');assert.equal(f(14),f(21));assert(f(1)<f(17));
const go=target=>{if(f(2)!==target)tap(f(2)<target?2:1);};
const phases=new Set();
for(let stage=0;stage<8;++stage){
 begin(stage,0);phases.add([f(4),f(7),f(8),f(20),f(24)].join(':'));
 let max=0;
 while(!f(0)){
  const side=f(5)<f(7)?0:1;
  if(f(3)>=f(7+side)-f(5+side)||f(3)===f(4)){
   const bed=side===0?0:5;
   if(f(2)!==bed)go(bed);
   else if(f(9+side)>2)tap(16);
   else tick();
  }else{
   const active=Array.from({length:3},(_,i)=>[w.rain_drop(i,0),w.rain_drop(i,1)]).filter(d=>d[0]>=0).sort((a,b)=>b[1]-a[1]);
   if(active.length&&f(2)!==active[0][0])go(active[0][0]);else tick();
  }
  max=Math.max(max,f(3));assert(f(3)<=f(4)&&f(3)>=0);assert(f(5)<=f(7)&&f(6)<=f(8));
 }
 assert.equal(f(0),1,'solvable original stage '+stage);
 assert.equal(handed(),f(7)+f(8));assert.equal(f(13),handed()*8+12);assert(max>1);
 assert.equal(second.exports.rain_get(0),0,'two cabinets do not share native state');
}
assert.equal(phases.size,8,'all authored stages mechanically distinct');
// Random physical input/chords and neutralization across all stages/modes.
let seed=0x431;
for(let mode=0;mode<16;mode++){
 begin(mode%8,mode&1);
 for(let i=0;i<800;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  if(i%83===5)cancel();
  tick([0,0,0,0,1,2,16,32,17,3][seed%10]);assert(f(3)<=f(4)&&f(3)>=0);
 }
}
const nativeOut=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:9_000_000});
assert.equal(nativeOut.status,0,nativeOut.stderr);
assert.equal(nativeOut.stdout.trim(),snapshots.join('\n'),'every replay frame byte-identical native vs WASM');
console.log('PASS exact native/WASM',snapshots.length,'states; all eight authored full stages solved; capacity, contacts, two beds, false dry and real short limit');

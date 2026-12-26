import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {bitAnswer,bitDigit} from './fixtures/bit-signal-survey-rush-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const instance=(await WebAssembly.instantiate(await readFile(wasm))).instance.exports;
const short=[[0,29,21],[1,8,6],[2,25,7],[3,3,1],[4,26,2],[0,26,13],[1,10,20],[2,11,22]];
const full=[[[0,23,14],[0,17,9]],[[1,16,6],[1,9,18]],[[2,19,10],[2,6,15]],[[3,5,1],[3,7,2]],[[4,27,1],[4,21,3]],[[0,9,18],[1,14,17]],[[3,11,5],[4,29,6]],[[2,31,8],[3,13,2]]];
let state,commands=[],witness=[],prev,rand=0xb1944;
const rng=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand;};
const eq=()=>state.mode?full[state.stage][state.round]:short[state.stage];
const period=()=>state.mode?64-state.stage*2:58+(state.stage%3)*2;
const loc=()=>8+Math.floor((state.age%period())*112/period());
const cyc=()=>Math.floor(state.age/period()),top=()=>(cyc()+state.stage+state.round)%2;
const inWindow=()=>loc()>=76&&loc()<=94,ready=()=>inWindow()&&state.used!==cyc();
function expected(result){
 const s=state,[op,a,b]=eq();
 return [result,s.mode,s.stage,s.seed,s.phase,s.reason,s.age,s.round,op,a,b,bitAnswer(op,a,b),s.pos,s.answer,s.lane,s.energy,s.score,s.reads,s.misses,cyc(),loc(),top(),1-top(),Number(ready()),s.used,s.cue,s.hint,s.mode?2:1,s.wrong,period(),Number(inWindow())];
}
function record(line,actual,result){
 const expect=expected(result);commands.push(line);witness.push(expect.join(' '));
 const got=[actual,...Array.from({length:30},(_,i)=>instance.bit_get(i))];
 assert.deepEqual(got,expect,`mismatch step ${commands.length}: ${line}`);prev=expect;return result;
}
function begin(mode,stage,seed){state={mode:Number(!!mode),stage:mode?Math.max(0,Math.min(stage,7)):(seed>>>0)%8,seed,phase:0,reason:0,age:0,round:0,pos:0,answer:0,lane:0,energy:3,score:0,reads:0,misses:0,used:-1,cue:0,hint:0,wrong:-1};instance.bit_begin(mode,stage,seed);record(`0 ${mode} ${stage} ${seed}`,0,0);}
function step(key=0){
 let result=0;const s=state;
 if(!s.phase){
  s.age=Math.min(1000000000,s.age+1);
  if(key&4)s.lane=0;else if(key&8)s.lane=1;else if(key&1)s.lane=0;else if(key&2)s.lane=1;
  if(key&32)s.hint=1-s.hint;
  if(key&16){
   if(inWindow()&&s.used===cyc())s.cue=5;
   else if(!ready()){s.misses++;s.energy--;s.cue=2;if(s.energy===0){s.phase=2;s.reason=2;}result=-1;}
   else{
    s.used=cyc();const bit=(top()+s.lane)%2,actual=bitDigit(bitAnswer(...eq()),s.pos);s.answer+=bit*2**s.pos;
    if(actual!==bit){s.wrong=bit;s.cue=3;s.phase=2;s.reason=1;result=-1;}
    else{s.pos++;s.reads++;s.score+=10;s.cue=1;result=1;if(s.pos===5){if(s.round+1===(s.mode?2:1)){s.phase=1;result=2;}else{s.round++;s.pos=0;s.answer=0;s.cue=4;}}}
   }
  }
 }
 return record('1 '+key,instance.bit_step(key),result);
}
function end(){if(!state.phase){state.phase=3;state.reason=3;}instance.bit_end();record('2',0,0);}
function restore(round,pos,answer,lane,energy,age,used,hint){
 let ok=0;const s=state;
 if(s.mode===1&&!s.phase&&round>=0&&round<2&&pos>=0&&pos<5&&lane>=0&&lane<2&&energy>=1&&energy<=3&&age>=0&&age<=1e9&&used>=-1&&used<=Math.floor(age/period())&&hint>=0&&hint<2){
  const correct=bitAnswer(...full[s.stage][round])%(2**pos);
  if(answer===correct&&(round*5+pos===0||used>=0)){Object.assign(s,{round,pos,answer,lane,energy,age,used,hint,reads:round*5+pos,score:(round*5+pos)*10,misses:3-energy,cue:0});ok=1;}
 }
 const args=[round,pos,answer,lane,energy,age,used,hint];return record('3 '+args.join(' '),instance.bit_restore(...args),ok);
}
function read(wrong=false){let n=0;while(!ready()&&n++<100)step(0);assert.ok(ready());const expected=bitDigit(bitAnswer(...eq()),state.pos);let lane=top()===expected?0:1;if(wrong)lane=1-lane;return step((lane?8:4)|16);}
function win(){let n=0;while(state.phase===0&&n++<12)read();assert.equal(state.phase,1);}
for(let i=0;i<8;i++){
 begin(0,0,i);assert.ok(bitAnswer(...eq())>0&&bitAnswer(...eq())<31);win();assert.equal(state.reads,5);assert.equal(state.score,50);assert.ok(state.age<540);
 begin(0,0,i);read(true);assert.equal(state.phase,2);assert.equal(state.reason,1);
 begin(1,i,i*67+194);read();const a={...state};begin(1,i,a.seed);assert.equal(restore(a.round,a.pos,a.answer,a.lane,a.energy,a.age,a.used,a.hint),1);
 assert.equal(restore(a.round,a.pos,a.answer^1,a.lane,a.energy,a.age,a.used,a.hint),0);win();assert.equal(state.reads,10);assert.equal(state.score,100);
}
begin(0,0,0);for(let i=0;i<3;i++)step(16);assert.equal(state.phase,2);assert.equal(state.reason,2);
begin(0,0,4);for(let i=0;i<1700;i++)step();assert.equal(state.phase,0);assert.equal(state.energy,3);win();assert.ok(state.age>1700);
begin(0,0,1);read();const a=state.reads;step(16);assert.equal(state.reads,a);assert.equal(state.cue,5);assert.equal(state.energy,3);
begin(0,0,2);step(32);assert.equal(state.hint,1);step(32);assert.equal(state.hint,0);end();assert.equal(state.phase,3);step(16);assert.equal(state.phase,3);
for(let i=0;i<300;i++){
 begin(i%2,i%8,(rng()>>>0)%10000);for(let t=0;t<200;t++){
  const r=rng()%32,k=r<18?0:r<21?4:r<24?8:r<27?32:r<29?16:(r&1?20:24);
  step(k);if(state.phase)break;
 }if(!state.phase)end();
}
for(let i=0;i<120;i++){
 begin(1,i%8,i);for(let t=0;t<4;t++)read();const s={...state};begin(1,s.stage,s.seed);
 assert.equal(restore(s.round,s.pos,s.answer,s.lane,s.energy,s.age,s.used,s.hint),1);win();
}
const child=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:50*1024*1024});assert.equal(child.status,0,child.stderr);
assert.deepEqual(child.stdout.trim().split('\n'),witness);
console.log(JSON.stringify({transitions:commands.length,fields:31,shortWins:8,shortWrong:8,fullWins:8,restoreWins:128,untimedAfterTicks:1700,emptyLoss:3,byteComparable:true}));

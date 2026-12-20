import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

const [native,path]=process.argv.slice(2);
const {module,instance}=await WebAssembly.instantiate(await readFile(path));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const w=instance.exports;
const f={phase:0,tick:1,left:2,max:3,correct:4,wrong:5,goal:6,a:7,b:8,op:9,choice:10,feedback:11,question:12,event:13,note:14,gain:15,score:16,stage:17,trial:18};
const get=k=>w.sun_get(f[k]);
const inputs=[],snapshots=[],qualifiedRooms=new Set();
function record(){snapshots.push([...Array.from({length:19},(_,i)=>w.sun_get(i)),...Array.from({length:5},(_,i)=>w.sun_answer_slot(i))].join(','));}
function boot(stage,trial,seed){inputs.push('b '+stage+' '+trial+' '+seed);w.sun_begin(stage,trial,seed);record();}
function tick(bits=0){inputs.push('t '+bits);w.sun_tick(bits);record();}
function correctValue(){
 const a=get('a'),b=get('b'),op=get('op');
 assert.equal(Number.isInteger(a)&&Number.isInteger(b)&&b>0,true);
 if(op===0)return a+b;
 if(op===1){assert.ok(a>=b);return a-b;}
 if(op===2)return a*b;
 assert.equal(op,3);assert.equal(a%b,0);return a/b;
}
function select(correct){
 const number=correctValue(), vals=Array.from({length:5},(_,x)=>w.sun_answer_slot(x));
 assert.equal(new Set(vals).size,5);
 assert.equal(vals.filter(v=>v===number).length,1);assert.ok(vals.every(v=>v>=0));
 const i=vals.findIndex(v=>correct?v===number:v!==number);
 for(let j=0;j<5&&get('choice')!==i;j++)tick(2);
 assert.equal(get('choice'),i);
}
function next(){const before=get('question');for(let i=0;i<24&&get('question')===before;i++)tick();assert.equal(get('question'),before+1);}
function solve(correct){
 select(correct);const left=get('left'),before=get('correct'),wrong=get('wrong');
 tick(16);assert.equal(get('correct'),before+(correct?1:0));assert.equal(get('wrong'),wrong+(correct?0:1));
 assert.equal(get('feedback'),correct?1:-1);
 if(correct){
  assert.equal(get('gain'),Math.min(135,get('max')-left));
  assert.equal(get('left'),Math.min(left+135,get('max'))-(get('phase')===1?0:1));
 }else assert.equal(get('left'),left-1);
}
const opCoverage=new Set();
for(let stage=0;stage<8;stage++){
 for(let j=0;j<12;j++){
   boot(stage,0,12345+stage*31+j*1009);
   const goal=get('goal');assert.equal(goal,[4,4,5,5,6,6,7,8][stage]);
   opCoverage.add(get('op'));
   if(j%3===0){solve(false);next();}
   while(!get('phase')){
     opCoverage.add(get('op'));solve(true);if(!get('phase'))next();
   }
   assert.equal(get('phase'),1);assert.equal(get('correct'),goal);assert.equal(get('score'),goal*100);
   qualifiedRooms.add(stage);
 }
}
assert.deepEqual([...opCoverage].sort(),[0,1,2,3]);
assert.equal(qualifiedRooms.size,8);
boot(0,1,73);tick(2|16);assert.equal(get('correct')+get('wrong'),0);assert.equal(get('choice'),1);
solve(false);for(let i=0;i<15;i++)tick(16);assert.equal(get('wrong'),1);assert.equal(get('correct'),0);
while(!get('phase'))tick();assert.equal(get('phase'),2);assert.equal(get('left'),0);assert.equal(get('score'),0);
boot(7,1,917);assert.equal(get('op'),0);assert.equal(get('goal'),3);
for(let i=0;i<40;i++)tick();
solve(true);assert.ok(get('gain')>=40);next();solve(true);next();solve(true);
assert.equal(get('phase'),1);assert.equal(get('correct'),3);assert.equal(get('score'),300);
const child=spawnSync(native,{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:12*1024*1024});
assert.equal(child.status,0,child.stderr);
const lines=child.stdout.trimEnd().split('\n');assert.equal(lines.length,snapshots.length);
for(let i=0;i<lines.length;i++)assert.equal(lines[i],snapshots[i],'native/WASM transition '+i);
console.log(snapshots.length+' exact native/WASM snapshots, 96 full clears, short controls/recharge/false/timeout and 4 ops');

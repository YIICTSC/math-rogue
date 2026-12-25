import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createBalloon,advanceBalloon,fields,vector} from './fixtures/observatory-balloon-reference.mjs';
const native=process.argv[2],wasm=process.argv[3];assert.ok(native&&wasm,'native and WASM paths');
const module=new WebAssembly.Module(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(module),[]);
assert.deepEqual(WebAssembly.Module.exports(module).filter(x=>x.kind==='function').map(x=>x.name).sort(),['balloon_begin','balloon_get','balloon_tick']);
const core=new WebAssembly.Instance(module,{}).exports,commands=[],vectors=[],certificates=[];
let current,ticks=0;
function check(state,label){
 const expected=vector(state);commands.push(label);vectors.push(expected);
 assert.deepEqual(fields.map((_,i)=>core.balloon_get(i)),expected,label);
 ticks++;
}
function begin(l,trial,seed){current=createBalloon(l,trial,seed);core.balloon_begin(l,+trial,seed);check(current,'-1 '+l+' '+ +trial+' '+seed);}
function step(input){
 const p=current;current=advanceBalloon(current,input);assert.equal(core.balloon_tick(input),current.phase);check(current,String(input));
 const s=current;assert.ok(s.plate>=0&&s.plate<=1000&&s.air>=0&&s.air<=20000&&s.fuel>=0);
 assert.ok(s.remaining===s.limit-s.strokes&&s.remaining>=0);
 assert.ok(s.air>=p.air&&s.strokes>=p.strokes&&s.strokes-p.strokes<=1&&s.peak>=p.peak);
 if(s.strokes>p.strokes)assert.ok([0,2].includes(p.phase)&&[16,32].includes(input));
 if(s.air>p.air)assert.equal(p.phase,2,'air only comes from compression, not a jump input');
 if(p.phase===3){assert.equal(s.air,p.air);assert.equal(s.fuel,Math.max(0,p.fuel-p.leak));}
 if(s.phase>=4){assert.equal(s.phase===4,s.peak>=s.goal);assert.equal(s.strokes,s.limit);assert.equal(s.remaining,0);}
}
function rand(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x;};}
function run(l,trial,variant,strategy,seed=0){
 begin(l,trial,variant);
 // Waiting before the first jump consumes no strokes, creates no air, and never loses.
 for(let i=0;i<(strategy==='idle'?300:0);i++)step(0);
 const rng=rand(seed+1001);
 let t=0;
 while(current.phase<4&&t++<2600){
  const p=current;let key=0;
  if(strategy==='ideal'||strategy==='idle'){if(p.phase===0)key=32;}
  else if(strategy==='late8'){if(p.phase===0&&p.bottomAge>=8)key=32;}
  else if(strategy==='late30'){if(p.phase===0&&p.bottomAge>=30)key=16;}
  else if(strategy==='short'){if(p.phase===0)key=16;}
  else if(strategy==='early'){if([0,2].includes(p.phase))key=16;}
  else if(strategy==='mixed'){if(p.phase===0)key=p.strokes%2?16:32;}
  else if(strategy==='jitter'){
   if(p.phase===0&&(p.bottomAge>=18||rng()%7===0)||p.phase===2&&rng()%17===0)key=rng()%4?32:16;
   else if(p.phase===1&&rng()%5===0)key=32; // ignored in air
  }
  step(key);
 }
 assert.ok(current.phase>=4,JSON.stringify({l,trial,variant,strategy,current}));
 const final={...current};
 for(const input of [0,16,32,1,64,0])step(input);
 assert.deepEqual(current,final,'terminal state immutable');
 return {phase:final.phase,air:final.air,peak:final.peak,goal:final.goal,score:final.score,stars:final.stars,strokes:final.strokes,frames:final.frame,perfect:final.perfect,fullStrokes:final.fullStrokes};
}
for(const trial of [false,true])for(let level=0;level<8;level++){
 const params=[level,trial,level],ideal=run(...params,'ideal'),short=run(...params,'short'),wait8=run(...params,'late8'),early=run(...params,'early'),late=run(...params,'late30'),idle=run(...params,'idle'),mixed=run(...params,'mixed');
 assert.equal(ideal.phase,4);assert.equal(ideal.stars,3);assert.equal(wait8.phase,4);assert.equal(short.phase,5);assert.equal(early.phase,5);assert.equal(late.phase,5);
 assert.equal(ideal.air,idle.air);assert.equal(ideal.peak,idle.peak);assert.equal(ideal.score,idle.score);
 assert.ok(ideal.air>mixed.air&&mixed.air>short.air&&short.air>early.air);
 assert.ok(ideal.peak>short.peak&&ideal.air>=wait8.air&&ideal.peak>=wait8.peak&&(ideal.air===20000||ideal.air>wait8.air));
 certificates.push({trial,level,ideal,wait8,short,early,late,mixed});
 for(let seed=0;seed<12;seed++)run(...params,'jitter',seed);
}
const result=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:80*1024*1024});
assert.equal(result.status,0,result.stderr);const lines=result.stdout.trim().split('\n');assert.equal(lines.length,ticks);
for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(' ').map(Number),vectors[i],'native trace row '+i);
console.log(JSON.stringify({states:ticks,fields:fields.length,certificates},null,2));
console.log('PASS: 16 courses, ideal and human late wins, real failures, mixed jump/physics and randomized states; C/WASM/independent model each field equal.');

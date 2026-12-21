import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native, wasm]=process.argv.slice(2);
const module=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const engine=new WebAssembly.Instance(module).exports;
assert.deepEqual(Object.keys(engine).sort(),['memory','span_begin','span_cancel','span_get','span_tick']);
const nativeInput=[], wasmOutput=[];
let f;
function sample(op,a,b=0){
 nativeInput.push([op,a,b].join(' '));
 if(op===0)engine.span_begin(a,b);else if(op===2)engine.span_cancel();else engine.span_tick(a);
 f=Array.from({length:19},(_,i)=>engine.span_get(i));
 wasmOutput.push(f.join(' '));
 return f;
}
const start=(level,trial=0)=>sample(0,level,trial);
const tick=(buttons=0)=>sample(1,buttons);
function repeat(buttons,count){for(let j=0;j<count;j++)tick(buttons);}
function aim(length){
 assert.equal(f[2],0);
 const pace=f[6];
 repeat(32,1+(length-1)*pace);
 assert.equal(f[8],length);
 tick();
 assert.equal(f[2],2);
 repeat(0,112);
}
function center(){return f[4]+Math.floor(f[5]/2);}
for(const level of [0,1,2,3,4,5,6,7]){
 start(level);
 for(let j=0;j<3;j++){assert.equal(f[1],j);aim(center());assert.equal(f[12],j+1);}
 assert.equal(f[2],5);assert.equal(f[13],480);assert.equal(f[17],3);assert.equal(f[3],0);
}
start(0,1);
 repeat(0,56);assert.equal(f[1],0);assert.equal(f[2],0);assert.equal(f[12],0);
 aim(center());assert.equal(f[1],1);assert.equal(f[2],0);assert.equal(f[12],1);
 aim(f[4]+f[5]-1);assert.equal(f[2],5);assert.equal(f[12],1);assert.equal(f[13],230);
for(const mode of ['short','last','over','very-long']){
 start(0,1);
 aim(mode==='short'?f[4]-1:mode==='last'?f[4]:mode==='over'?f[4]+f[5]:84);
 if(mode==='last'){assert.equal(f[1],1);assert.equal(f[13],90);assert.equal(f[12],0);}
 else{assert.equal(f[2],6);assert.equal(f[1],0);assert.equal(f[13],0);}
}
start(0,1);repeat(0,599);assert.equal(f[3],1);tick();assert.equal(f[2],7);assert.equal(f[12],0);
start(0,2);repeat(0,900);assert.equal(f[3],0);assert.equal(f[2],0);assert.equal(f[18],1);
aim(center());assert.equal(f[1],1);aim(center());assert.equal(f[2],5);
start(5);repeat(32,350);assert.equal(f[2],1);assert.equal(f[8],84);assert.equal(f[1],0);
start(0);repeat(32,40);assert.equal(f[2],1);sample(2,0);assert.equal(f[2],0);tick();assert.equal(f[13],0);
start(-2);assert.equal(f[0],0);start(999);assert.equal(f[0],7);
let seed=0x46dad;
for(let i=0;i<6144;i++){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 if(i%192===0)start((seed%10)-1,seed%2);
 tick((seed>>>18)&127);
}
const run=spawnSync(native,{input:nativeInput.join('\n')+'\n',encoding:'utf8',maxBuffer:5*1024*1024});
assert.equal(run.status,0,run.stderr);
assert.deepEqual(run.stdout.trim().split('\n'),wasmOutput);
console.log(wasmOutput.length+' exact native/wasm states; 24 center landings, crossing bounds, over/under, idle, and timeout.');

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const c=await WebAssembly.compile(await readFile(process.argv[3]));
assert.deepEqual(WebAssembly.Module.imports(c),[],'no host imports');
const {fork_begin:begin,fork_tick:tick,fork_get:g}=new WebAssembly.Instance(c,{}).exports;
const cmd=[], rows=[];
function trace(result){ rows.push([result,...Array.from({length:19},(_,i)=>g(i))].join(' ')); return result; }
function start(r,t=0,h=0){begin(r,t,h);cmd.push('b '+[r,t,h].join(' '));trace(0);}
function step(m,e=0){cmd.push('t '+[m,e].join(' '));return trace(tick(m,e));}
function go(upper,genuineBrake=false){
 const choose=upper?4:8;step(choose,choose);
 const path=g(4)?[g(16),g(17),g(18)]:[g(13),g(14),g(15)];
 const seg=g(3),t=g(2),[distance,kind,expected]=path;
 // Independent discrete distance oracle for sustained acceleration.
 let travel=0,time=0;while(travel<distance){time++;travel+=Math.min(time*2,[12,4,8][kind]);}
 assert.equal(expected,time);
 step(16,16);
 if(genuineBrake){
   for(let i=0;i<4;i++)step(16);
   const speed=g(6);step(48);
   assert.equal(g(6),Math.max(0,speed-3),'brake beats simultaneous A');
 }
 while(!g(0)&&g(3)===seg)step(16);
 if(!genuineBrake&&g(0)!==2)assert.equal(g(2)-t,time);
}
let combinations=0;
for(let r=0;r<8;r++)for(let bits=0;bits<8;bits++){
 start(r);let reached=0;
 for(let s=0;s<3&&!g(0);s++){go(!(bits&(1<<s)));if(g(0)!==2)reached++;if(g(0)===0){const d=g(7);step(16,0);assert.equal(g(5),0,'held A is not an implicit decision');assert.equal(g(7),d);}}
 if(bits===4||bits===7){ /* Every sequence must still produce a definitive finish or clock event. */ }
 assert(g(0)===1||g(0)===2);if(g(0)===1){assert.equal(reached,3);assert(g(8)>=100);}else assert.equal(g(8),0);
 combinations++;
}
for(let r=0;r<8;r++){
 start(r);for(let s=0;s<3;s++){const fastest=g(15)<=g(18);go(fastest,s===1);if(s<2)step(0);}
 assert.equal(g(0),1,'fastest actual three-leg route for course '+r);
}
start(0,1);assert.equal(g(12),2);assert(g(13)<g(16)&&g(15)>g(18),'the shorter gravel route is not always faster');
go(false);step(0);assert(g(13)>g(16)&&g(15)<g(18));go(true);assert.equal(g(0),1,'real short win');assert(g(8)>260);
start(0,1);go(true);step(0);go(false);assert.equal(g(0),2,'two slower surfaces time out');assert.equal(g(8),0);
start(0,1);go(false);step(16);assert.equal(g(5),0);while(!g(0))step(0);assert.equal(g(0),2);assert.equal(g(8),0);
start(0,1,1);for(let i=0;i<402;i++)step(0);assert.equal(g(0),0,'only the host times this trial');assert.equal(g(11),-1);go(false);step(0);go(true);assert.equal(g(0),1);
start(0);step(16,16);step(16);for(let i=0;i<6;i++)step(32);assert.equal(g(6),0);const stopped=g(7);step(0);assert.equal(g(7),stopped);
const r=spawnSync(process.argv[2],{input:cmd.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),rows.join('\n'),'native and WASM transitions identical');
console.log('PASS',combinations,'original road choices;',rows.length,'native/WASM transitions; all eight real fastest finishes, two-leg short, brake, no phantom route, two clock authorities');

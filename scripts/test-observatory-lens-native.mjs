import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [wasm,native]=process.argv.slice(2);
const module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:e}=await WebAssembly.instantiate(module);
const cmds=[],frames=[];
const v=k=>e.lens_get(k);
function tick(cmd,a=0,b=0){
 cmds.push([cmd,a,b].join(' '));
 if(cmd==='B')e.lens_begin(a,b);else if(cmd==='C')e.lens_cancel();else e.lens_tick(a,b);
 frames.push(Array.from({length:20},(_,i)=>v(i)).join(' '));
}
const advance=n=>{for(let i=0;i<n;i++)tick('T');};
function aim(height,gear=0){
 while(v(6)!==height){const k=v(6)<height?4:8;tick('T',k,k);tick('T');}
 const k=gear?2:1;tick('T',k,k);tick('T');assert.equal(v(11),gear);
}
function holdTo(reach){
 const old=v(4);
 for(let i=0;v(8)<reach&&i<100;i++)tick('T',16,i?0:16);
 assert.equal(v(8),reach);assert.equal(v(12),1);assert.equal(v(4),old,'matching while held is not an observation');
}
const discovered=[];
function course(stage,trial){
 tick('B',stage,trial);const goals=v(3);assert.equal(goals,trial?2:3);
 const seq=[];
 for(let i=0;i<goals;i++){
  const h=v(7),g=v(9),margin=v(10);seq.push([h,g,margin]);
  aim(h);
  holdTo(g);tick('T');assert.equal(v(4),i+1);assert.equal(v(17),g);assert.equal(v(13),3);advance(9);
 }
 assert.equal(v(0),1);assert.equal(v(16),0);assert(v(18)>125*goals);return JSON.stringify(seq);
}
for(let i=0;i<8;i++)discovered.push(course(i,0));assert.equal(new Set(discovered).size,8);
course(0,1);
// Incorrect elevation at exact range, then overshoot, then undershoot: fail, never discover.
tick('B',0,1);aim(0);holdTo(18);tick('T');assert.equal(v(13),2);assert.equal(v(4),0);advance(8);
aim(3,1);holdTo(38);tick('T');assert.equal(v(13),1);advance(8);holdTo(2);tick('T');assert.equal(v(0),2);assert.equal(v(4),0);assert.equal(v(16),3);
// Coarse gear, 2 units / tick, is meaningfully playable and canceling a real extension cannot score.
tick('B',0,1);aim(3,1);holdTo(18);tick('T',32,32);advance(10);assert.equal(v(4),0);assert.equal(v(16),0);
holdTo(18);tick('C');for(let i=0;i<20;i++)tick('T',16,0);
advance(10);assert.equal(v(4),0);assert.equal(v(16),0);assert.equal(v(8),0);
holdTo(18);tick('T');assert.equal(v(4),1);assert.equal(v(17),18);
advance(700);assert.equal(v(0),3);assert.equal(v(4),1);assert.equal(v(5),0);
// After a paused input reset, if A is no longer held, the very first fresh height press works.
tick('B',0,1);aim(3);holdTo(9);tick('C');tick('T',8,8);
assert.equal(v(6),2);assert.equal(v(4),0);assert.equal(v(16),0);assert.equal(v(12),0);
// Idle vs. active overhold have the same no-discovery result.
tick('B',0,1);advance(645);assert.equal(v(0),3);assert.equal(v(4),0);
tick('B',0,1);aim(3,1);holdTo(48);for(let i=0;i<60;i++)tick('T',16);assert.equal(v(8),48);assert.equal(v(4),0);advance(648);assert.equal(v(0),3);assert.equal(v(4),0);
let rand=72;const rem=[0,0,0,0,1,2,4,8,16,16,16,16,16,32];
for(let session=0;session<14;session++){
 tick('B',session%8,session%3===0?1:0);
 let prev=0;
 for(let i=0;i<735;i++){
  rand=(Math.imul(rand,1664525)+1013904223)>>>0;
  const held=rem[(rand>>>10)%rem.length];
  if(i%31===0)tick('C');else tick('T',held,held&~prev);
  prev=held;
 }
}
const p=spawnSync(native,{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:15e6});
assert.equal(p.status,0,p.stderr);assert.deepEqual(p.stdout.trim().split('\n'),frames);
console.log('PASS',frames.length,'identical native/WASM frames: eight original three-star routes, release-only completion, wrong elevation and range, cancel, overshoot, timer and no unlock without a valid release');

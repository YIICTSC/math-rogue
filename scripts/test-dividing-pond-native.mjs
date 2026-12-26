import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {PondReference,planPond,drive,W,H,N} from './fixtures/dividing-pond-reference.mjs';
const [native,wasm]=process.argv.slice(2);
assert(native&&wasm);
const {instance,module}=await WebAssembly.instantiate(readFileSync(wasm),{});
assert.deepEqual(WebAssembly.Module.imports(module),[],'kernel is standalone');
const c=instance.exports;
const cmds=[],expect=[],infos=[];let ref,initial=0,priorFilled=0,priorClosed=0;
function snap(){
 return [...Array.from({length:30},(_,i)=>c.pond_get(i)),...Array.from({length:N},(_,i)=>c.pond_cell(i%W,Math.floor(i/W))),...Array.from({length:16},(_,i)=>c.pond_bead(Math.floor(i/4),i%4))];
}
function record(){
 const s=ref.snapshot(),actual=snap();assert.deepEqual(actual,s,'WASM and independent rules agree at '+cmds.at(-1));
 assert.equal(ref.grid.filter(v=>v===2).length,ref.filled);assert.equal(ref.grid.filter(v=>v===3).length,ref.trail);
 assert(ref.filled>=priorFilled&&ref.closed>=priorClosed);priorFilled=ref.filled;priorClosed=ref.closed;
 assert.equal(ref.markers+ref.starts,initial);assert(ref.closed+ref.miss+ref.active<=ref.starts);
 assert(ref.beads.every(b=>ref.tile(b[0],b[1])===0),'no observation bead trapped in a wall or filled pool');
 if(ref.phase===1)assert(ref.closed>=2&&ref.filled>=ref.goal);
 if(ref.phase===2)assert(ref.reason===4||ref.miss>=3||(!ref.markers&&!ref.active));
 expect.push(s.join(' '));
}
function start(t,s,v){ref=new PondReference(t,s,v);initial=ref.markers;priorFilled=priorClosed=0;c.pond_begin(t,s,v);cmds.push('0 '+t+' '+s+' '+v);record();}
function tick(m,cut=0){ref.tick(m,cut);c.pond_tick(m,cut);cmds.push('1 '+m+' '+cut+' 0');record();}
function replay(commands){for(const [m,n] of commands)for(let k=0;k<n;k++)tick(m);}
function terminal(){const s=snap();for(const m of [0,16,32,1,2,4,8,63]){tick(m);assert.deepEqual(snap(),s,'terminal state stays frozen')}}
for(let t=0;t<=1;t++)for(let v=0;v<8;v++){
 const win=planPond(t,v,v),loss=planPond(t,v,v,{lose:true});
 start(t,v,v);replay(win.commands);assert.equal(ref.phase,1);assert.deepEqual(snap(),win.state);terminal();
 infos.push({trial:t,stage:v,winAge:win.age,filled:win.filled,closures:win.closed,score:win.score});
 start(t,v,v);replay(loss.commands);assert.equal(ref.phase,2);assert.equal(ref.miss,3);assert.equal(ref.reason,1);terminal();
}
const late=planPond(1,0,0,{late:1400});start(1,0,0);replay(late.commands);assert.equal(ref.phase,1);assert(ref.age>1440);terminal();
const exhausted=planPond(1,0,0,{exhaust:true});start(1,0,0);replay(exhausted.commands);assert.equal(ref.phase,2);assert.equal(ref.reason,2);assert.equal(ref.miss,0);assert.equal(ref.markers,0);terminal();
start(1,0,0);for(let i=0;i<1500;i++)tick(0);assert.equal(ref.phase,0);assert.equal(ref.starts,0);assert.equal(ref.closed,0);tick(0,1);assert.equal(ref.phase,3);terminal();
start(1,0,0);tick(16);assert(ref.active);tick(0,1);assert.equal(ref.phase,3);assert.equal(ref.trail,0);terminal();
start(1,0,0);tick(0,2);assert.equal(ref.phase,2);assert.equal(ref.reason,4);terminal();
let rng=0x9274ae13;function next(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0}
for(let i=0;i<80;i++){
 start(i%2,i%8,(i*3)%8);let mask=0;
 for(let j=0;j<300;j++){
  if(next()%4===0)mask=[0,0,0,1,2,4,8,16,32,3,5,9,18,36,63][next()%15];
  tick(mask,j===299&&i%7===0?1:0);
 }
}
const proc=spawnSync(native,[],{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});
assert.equal(proc.status,0,proc.stderr);
const lines=proc.stdout.trimEnd().split('\n');assert.equal(lines.length,expect.length);
for(let i=0;i<lines.length;i++)assert.equal(lines[i].trimEnd(),expect[i],'native/WASM/independent reference transition '+i);
console.log('PASS exact native/WASM/independent graph reference',expect.length,'transitions ×',expect[0].split(' ').length,'fields');
console.log('PASS 16 genuine full/short clears, 16 three-contact losses, finite marker intrinsic loss, host cut, 25.6s untimed true clear, idle/terminal invariants',JSON.stringify({infos,late:{age:late.age,filled:late.filled,closures:late.closed},exhausted:{age:exhausted.age,filled:exhausted.filled,closed:exhausted.closed}}));

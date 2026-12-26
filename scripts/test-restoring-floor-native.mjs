import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {FloorReference,planFloor,FIELDS,W,H,N,M,HOLLOW,LADDER,EXIT,AIR,drive} from './fixtures/restoring-floor-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance,module}=await WebAssembly.instantiate(readFileSync(wasm),{});assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=instance.exports,cmds=[],expect=[],infos=[];let ref,prior,initialGrid;
const snap=()=>FIELDS.map((_,i)=>c.floor_get(i)).concat(Array.from({length:N*2},(_,i)=>c.floor_cell(Math.floor(i/2),i%2)),Array.from({length:M*3},(_,i)=>c.floor_marker(Math.floor(i/3),i%3)));
function record(){
 const a=snap(),b=ref.snapshot();assert.deepEqual(a,b,'actual WASM vs independently authored board model '+cmds.at(-1));
 assert.deepEqual(ref.grid,initialGrid,'floor base never replaced or permanently dug');
 assert.equal(ref.markers.filter(p=>p[2]!==3).length,ref.count,'marker identity count conserved');
 assert.equal(ref.collected,ref.markers.filter(p=>p[2]===2).length);
 assert.equal(ref.carry,+(ref.markers[2][2]===2));assert(ref.released===0||ref.released===1);
 assert(ref.holes.every((n,i)=>n>=0&&n<=ref.life&&(!n||ref.grid[i]===HOLLOW)));
 assert.equal(ref.digs,ref.opena+ref.openb);assert.equal(ref.digs-ref.restored,ref.holes.filter(Boolean).length);
 if(!ref.phase&&ref.tile(ref.x,ref.y)===HOLLOW)assert(ref.timer(ref.x,ref.y)>0,'actual occupied aperture passable');
 if(prior){
  assert(ref.released>=prior.released&&ref.collected>=prior.collected);
  if(ref.released>prior.released){
   assert.equal(prior.bot,1);assert.equal(prior.markers[2][2],1);assert.equal(ref.markers[2][2],0);
   assert.equal(ref.botfall,prior.botfall+1);assert.equal(ref.markers[2][0],prior.bx);assert.equal(ref.markers[2][1],prior.by+1);
   assert.equal(ref.tile(...ref.markers[2].slice(0,2)),HOLLOW);assert(ref.timer(...ref.markers[2].slice(0,2))>0);
   assert.equal(ref.bot,2);
  }
  if(ref.digs>prior.digs&&ref.released===prior.released)assert(ref.markers[2][2]!==0||prior.markers[2][2]===0,'opening alone never releases robot cargo');
  if(ref.collected>prior.collected)for(let i=0;i<ref.count;i++)if(prior.markers[i][2]!==2&&ref.markers[i][2]===2){assert.equal(ref.markers[i][0],ref.x);assert.equal(ref.markers[i][1],ref.y);}
 }
 if(ref.phase===1){assert(ref.carry&&ref.collected===ref.goal&&ref.released===1&&ref.tile(ref.x,ref.y)===EXIT);assert(ref.score<=M*150+200+12+250); }
 if(ref.phase===2)assert([1,2,4,5].includes(ref.reason));
 prior=ref.clone();expect.push(b.join(' '));
}
function start(t,s,v){prior=null;ref=new FloorReference(t,s,v);initialGrid=[...ref.grid];c.floor_begin(t,s,v);cmds.push('0 '+t+' '+s+' '+v);record();}
function tick(m=0,stop=0){ref.tick(m,stop);c.floor_tick(m,stop);cmds.push('1 '+m+' '+stop+' 0');record();}
function replay(cmd){for(const [m,n] of cmd)for(let i=0;i<n;i++)tick(m);}
function terminal(){const a=snap();for(const m of [0,1,2,4,8,16,32,63]){tick(m);assert.deepEqual(snap(),a,'terminal freeze');}}
for(let t=0;t<=1;t++)for(let v=0;v<8;v++){
 const win=planFloor(t,v,v),collision=planFloor(t,v,v,{lose:true}),trap=planFloor(t,v,v,{trap:true}),all=planFloor(t,v,v,{stopAfterAll:true});
 start(t,v,v);replay(win.commands);assert.deepEqual(snap(),win.state);assert.equal(ref.phase,1);assert.equal(ref.released,1);assert.equal(ref.carry,1);assert(ref.restored>=1&&ref.fall>=3);assert(ref.mirror?ref.opena:ref.openb);terminal();
 infos.push({trial:t,stage:v,age:win.age,score:win.score,markers:win.collected,restored:win.restored,carry:win.carry});
 start(t,v,v);replay(collision.commands);assert.equal(ref.reason,1);assert.equal(ref.phase,2);assert.equal(ref.released,0);terminal();
 start(t,v,v);replay(trap.commands);assert.equal(ref.phase,2);assert.equal(ref.reason,2);assert.equal(ref.x,ref.trapx);assert.equal(ref.y,3);terminal();
 start(t,v,v);replay(all.commands);assert.equal(ref.collected,ref.goal);assert.equal(ref.carry,1);assert.equal(ref.phase,0);assert.notEqual(ref.tile(ref.x,ref.y),EXIT);
}
const late=planFloor(1,0,0,{late:2600});start(1,0,0);replay(late.commands);assert.equal(ref.phase,1);assert(ref.age>2700);terminal();
// Invalid ineligible dig and no jump: walk to the upper ladder edge after opening none.
start(1,0,0);tick(4);assert.equal(ref.y,2);assert.equal(ref.moves,0);assert.equal(ref.engaged,0);tick(0);tick(8);assert.equal(ref.y,2);assert.equal(ref.moves,0);tick(0);
tick(1);tick(0); // x3, immutable ladder target x2 below-left
tick(16);assert.equal(ref.invalid,1);assert.equal(ref.digs,0);assert.equal(ref.markers[2][2],1);assert.equal(ref.released,0);tick(0);
tick(1);tick(0);tick(4);assert.equal(ref.tile(ref.x,ref.y),EXIT);assert.equal(ref.phase,0,'exit alone does not win');assert.equal(ref.exitvisits,1);
// Independent A/B holes and repeat-open invalid; explicit life difference and real restoration.
start(1,0,0);tick(16);const left=3*W+ref.trapx,right=3*W+ref.dropx;assert.equal(ref.holes[left],ref.life);assert.equal(ref.holes[right],0);assert.equal(ref.markers[2][2],1);assert.equal(ref.botfall,0);tick(0);tick(16);assert.equal(ref.invalid,1);assert.equal(ref.digs,1);assert.equal(ref.holes[left],ref.life-2);
tick(0);tick(32);assert.equal(ref.holes[right],ref.life);assert.equal(ref.holes[left],ref.life-4);assert.equal(ref.digs,2);assert.equal(ref.markers[2][2],1);
while(ref.holes[left])tick();assert.equal(ref.restored,1);assert(ref.holes[right]>0);assert.equal(ref.released,1);assert.equal(ref.markers[2][2],0);
while(ref.holes[right])tick();assert.equal(ref.restored,2);assert.equal(ref.released,1);assert.equal(ref.markers[2][2],0);assert.equal(ref.markers[2][1],5);
for(let i=0;i<300;i++)tick();assert.equal(ref.released,1);assert.equal(ref.collected,0);assert.equal(ref.phase,0);
// Hold A (no additional apertures), host cutoff/standalone fallback separate from genuine loss.
start(1,0,1);tick(16);for(let j=0;j<200;j++)tick(16);assert.equal(ref.digs,1);assert.equal(ref.released,1);assert.equal(ref.restored,1);tick(0,1);assert.equal(ref.phase,3);terminal();
start(1,0,0);tick(0,2);assert.equal(ref.reason,4);terminal();
start(1,0,0);for(let i=0;i<2600;i++)tick();assert.equal(ref.phase,0);assert.equal(ref.engaged,0);tick(0,1);assert.equal(ref.phase,3);terminal();
let rng=0x4b2a9c15;function rand(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;}
for(let i=0;i<48;i++){start(i%2,i%8,(i*5)%8);let mask=0;for(let j=0;j<280;j++){if(rand()%3===0)mask=[0,0,1,2,4,8,16,32,1|16,2|32,63][rand()%11];tick(mask,j===279&&i%9===0?1:0);}}
const p=spawnSync(native,[],{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:192*1024*1024});assert.equal(p.status,0,p.stderr);const lines=p.stdout.trimEnd().split('\n');assert.equal(lines.length,expect.length);for(let i=0;i<lines.length;i++)assert.equal(lines[i].trimEnd(),expect[i],'native/WASM/JS exact '+i);
console.log('PASS native/WASM independent board reference',expect.length,'transitions ×',FIELDS.length+N*2+M*3,'fields');
console.log('PASS all8 full/8 short true wins, collision and closure-trap true losses (32), actual marker conservation/release once, invalid/independent holes, actual fall/restore, all items and exit distinct, late untimed',JSON.stringify({infos,late:{age:late.age}}));

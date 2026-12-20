import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {route,startCell,center,diffAngle} from './fixtures/rift-glowlane-route.mjs';

const [exe,wasm,pinned]=process.argv.slice(2);
for(const file of ['vendor/sublinear-rift/LICENSE','public/arcade/rift-glowlane/COPYING.txt'])assert.deepEqual(await readFile(file),await readFile(pinned+'/LICENSE'));
const original=(await readFile(pinned+'/player.cpp','utf8')).split(/\r?\n/);
const input=original.slice(46,73).join('\n'),tail=original.slice(82,90).join('\n');
assert.match(input,/arduboy\.pressed\(B_BUTTON\)[\s\S]+dirY[\s\S]+orientation \+= turnSpeed/);
assert.match(tail,/apply friction[\s\S]+momX = MUL32\(momX, friction\)[\s\S]+momY = MUL32\(momY, friction\)/);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const q=(await WebAssembly.instantiate(mod)).exports;
const cmds=[],checks=[];
const get=q.rv_get;
function packet(action,a=0,n=0){
 if(action==='B')q.rv_begin(a,n);else if(action==='C')q.rv_cancel();else for(let i=0;i<n;i++)q.rv_tick(a);
 cmds.push([action,a,n].join(' '));
 checks.push([
  ...Array.from({length:27},(_,i)=>get(i)),
  ...Array.from({length:100},(_,i)=>q.rv_cell(i%10,Math.floor(i/10))),
  ...Array.from({length:8},(_,i)=>q.rv_lamp(i>>1,i%2)),
 ].join(' '));
}
const step=(k,n=1)=>packet('T',k,n);
const mode=(n,trial)=>packet('B',n,+trial);
const grid=()=>Array.from({length:10},(_,y)=>Array.from({length:10},(_,x)=>q.rv_cell(x,y)).join(''));
const pos=()=>startCell(get(2),get(3));
const at=axis=>axis==='x'?get(2):get(3);

mode(0,true);assert.deepEqual([get(4),get(5),get(6)],[0,0,0]);
step(2,5);assert.equal(get(4),5);assert.equal(get(11),5);
step(1,5);assert.equal(get(4),0);
step(32|2,5);assert.equal(get(4),0);assert.equal(get(12),5);assert(get(3)>center(3));
const old=get(6),y=get(3);step(0,1);assert(get(3)>y);assert(Math.abs(get(6))<Math.abs(old));
packet('C');assert.equal(get(5),0);assert.equal(get(6),0);assert.equal(get(26),1);assert.equal(get(8),0);
mode(0,true);step(16,12);assert.equal(get(9),1,'one fresh scan per hold');assert.equal(get(10),1,'dry scan');assert.equal(get(8),0);
step(0,648);assert.equal(get(0),2);assert.equal(get(1),660);

function turn(yaw){
 const d=diffAngle(get(4),yaw);
 if(d)step(d>0?2:1,Math.abs(d));
 step(0,4);
 assert.equal(get(4),yaw);
}
function move(to,axis,dir,yaw){
 turn(yaw);
 for(let n=0;n<60&&get(0)===0;n++){
  const delta=(center(to)-at(axis))*dir;
  if(Math.abs(delta)<=23){step(0,5);if(Math.abs(center(to)-at(axis))<=35)return;}
  else step(delta>0?4:8,Math.max(1,Math.min(12,Math.ceil(Math.abs(delta)/24))));
 }
 if(get(0)===0)throw Error('blocked gallery '+get(19)+', target '+to+'/'+axis+', position '+pos().join('/')+' raw '+at(axis));
}
const proofs=[];
for(let lev=-1;lev<8;lev++){
 mode(Math.max(lev,0),lev===-1);
 const map=grid(),lamps=Array.from({length:get(22)},(_,i)=>[q.rv_lamp(i,0),q.rv_lamp(i,1)]);
 for(const [i,lamp]of lamps.entries()){
  const path=route(map,pos(),lamp);assert(path.length>=1);
  for(const e of path.slice(0,-1))move(e.to[e.axis==='x'?0:1],e.axis,e.dir,e.yaw);
  turn(path.at(-1).yaw);assert.equal(get(18),i,'final facing locks onto the intended lamp for '+lev);
  step(16,3);step(0,3);assert.equal(get(8),i+1);
 }
 const exit=[get(23),get(24)],path=route(map,pos(),exit);
 for(const e of path)move(e.to[e.axis==='x'?0:1],e.axis,e.dir,e.yaw);
 assert.equal(get(0),1,'expected real full clear '+lev);
 proofs.push({level:lev+1,relays:get(8),t:get(1),score:get(17),topology:map.join('/')});
}
assert.equal(new Set(proofs.map(p=>p.topology)).size,9);
let seed=0x1b60811a;
for(let lev=0;lev<8;lev++){
 mode(lev,false);
 for(let i=0;i<470;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  if(i%34===0)packet('C');else step(seed>>>26,seed%4+1);
  if(get(0))mode(lev,false);
 }
}
const native=spawnSync(exe,{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:12*1024*1024});
assert.equal(native.status,0,native.stderr);
assert.equal(native.stdout.trim(),checks.join('\n'),'exact state-space parity');
console.log('Completed 8 original gallery courses plus 22-second trial:',JSON.stringify(proofs.map(({topology,...r})=>r)));
console.log('Rift: '+checks.length+' native/WASM snapshots, full input and friction replay, wall/ray-qualified scans, idle timeout, eight authored galleries and short trial.');

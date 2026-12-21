import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {frostBoards as courses,frostDirections as dir} from './fixtures/frostglass-boards.mjs';
// Independent breadth-first geometry check: not based on the native transition implementation.
function shortestRoom(b,passOther){
 const map=b.terrain.join(''),transitions=[[-1,0],[1,0],[0,-1],[0,1]];
 const todo=[[b.p,b.q,0]],used=new Set([b.p*48+b.q]);
 for(let i=0;i<todo.length;i++){
  const [a,z,moves]=todo[i];if(a===b.gp&&z===b.gq)return moves;
  for(const focus of [0,1])for(const [dx,dy] of transitions){
   const pos=focus?z:a,other=focus?a:z;let x=pos%8,y=Math.floor(pos/8);
   for(;;){
    const nx=x+dx,ny=y+dy,j=ny*8+nx;
    if(nx<0||nx>7||ny<0||ny>5||map[j]==='#'||!passOther&&j===other)break;
    x=nx;y=ny;if(map[j]==='+')break;
   }
   const at=y*8+x;if(at===pos)continue;
   const ua=focus?a:at,uz=focus?at:z,k=ua*48+uz;
   if(!used.has(k)){used.add(k);todo.push([ua,uz,moves+1]);}
  }
 }
 return Infinity;
}
for(const b of courses){
 assert.equal(shortestRoom(b,false),b.plan.length,'the independent shortest path matches actual authored traces');
 assert(shortestRoom(b,true)>b.plan.length+2,'the sample that blocks its partner materially changes the puzzle');
}
const [wasm,oracle]=process.argv.slice(2);
const module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:e}=await WebAssembly.instantiate(module);
const cmds=[],frames=[],v=k=>e.frost_get(k);
function go(c,a=0,b=0){
 cmds.push([c,a,b].join(' '));if(c==='B')e.frost_begin(a,b);else e.frost_tick(a);
 frames.push(Array.from({length:23},(_,k)=>v(k)).join(' '));
}
const pass=n=>{for(let i=0;i<n;i++)go('T');};
function slide(d,settled,reason,steps,probe){
 const before=v(15);go('T',dir[d]);assert(v(9));assert.equal(v(10),settled);
 for(let k=0;k<steps*4-1;k++){go('T');assert.equal(v(15),before,'passing through a dock never gives discovery');if(probe)probe();}
 go('T');assert.equal(v(9),0);assert.equal(v(v(8)?7:6),settled);
 assert.equal(v(22),['edge','wall','other','brake'].includes(reason)?({edge:0,wall:0,other:1,brake:2})[reason]:reason);
}
const masks=[];
for(const [i,b] of courses.entries()){
 const trial=i===8;go('B',trial?0:i,+trial);const expected=b.terrain.join('');
 assert.equal(Array.from({length:48},(_,k)=>String.fromCharCode(e.frost_tile(k))).join(''),expected);
 masks.push(expected);
 assert.equal(v(12),b.gp);assert.equal(v(13),b.gq);assert.equal(v(6),b.p);assert.equal(v(7),b.q);
 for(const [j,s] of b.plan.entries()){
  const [token,d,to,why,steps]=s;if(v(8)!==token)go('T',32);
  slide(d,to,why,steps);assert.equal(v(15),j>=b.first?1:0);
 }
 assert.equal(v(4),b.plan.length);assert.equal(v(0),1);assert.equal(v(14),3);assert(v(19)>=300);
}
assert.equal(new Set(masks).size,9);
// The round specimen crosses its own dock (cell 5), never rests there, and cannot discover.
go('B',0,1);slide(2,2,'edge',2);let crossed=false;
slide(1,7,'edge',5,()=>{if(v(6)===5){crossed=true;assert(v(9));assert.equal(v(15),0);assert.equal(v(14),0,'transient overlap does not count as docked');}});
assert(crossed);assert.equal(v(15),0);assert.equal(v(14),0);
// Real undo returns to the earlier stop, not the time or moves. One undo only.
go('T',16);assert.equal(v(6),2);assert.equal(v(4),2);assert.equal(v(21),0);go('T',16);assert.equal(v(6),2);
slide(1,7,'edge',5);
for(let i=0;v(4)<12;i++)slide(i%2?1:0,i%2?7:0,'edge',7);
assert.equal(v(0),2);assert.equal(v(4),12);assert.equal(v(15),0);
// An actual first dock may discover, but the uncompleted second crate times out.
go('B',0,1);for(const [token,d,to,reason,steps] of courses[8].plan.slice(0,4)){
 if(v(8)!==token)go('T',32);slide(d,to,reason,steps);
}
assert.equal(v(15),1);assert.equal(v(14),2);pass(700);assert.equal(v(0),3);assert.equal(v(14),2);
go('B',0,1);pass(660);assert.equal(v(0),3);assert.equal(v(15),0);
go('B',6,0);pass(1500);assert.equal(v(0),0);assert.equal(v(3),0);
let x=107;const seq=[0,0,0,0,1,2,4,8,16,32];
for(let k=0;k<16;k++){
 go('B',k%8,k%3===0?1:0);
 for(let j=0;j<700;j++){x=(Math.imul(x,1664525)+1013904223)>>>0;go('T',seq[(x>>>11)%seq.length]);}
}
const p=spawnSync(oracle,{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:16e6});
assert.equal(p.status,0,p.stderr);assert.deepEqual(p.stdout.trim().split('\n'),frames);
console.log('PASS',frames.length,'identical native/WASM frames; eight original full rooms, true simultaneous docking, pass-through, cautious undo, varied obstacle stops, budget, timer and truthful discovery');

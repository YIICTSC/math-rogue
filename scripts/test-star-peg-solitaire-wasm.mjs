import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const pool={"trial":{"rows":["#######","###.###","##.o.##","##.o.##","##...##","###o###","#######"],"solution":[[17,24,31],[38,31,24]]},"levels":[{"rows":["#######","###.###","##.o.##","#..*oo#","##...##","###o###","#######"],"solution":[[26,25,24],[17,24,31],[38,31,24]]},{"rows":["#######","##.o.##","#..oo.#","#..*o.#","##..o##","###.###","#######"],"solution":[[17,18,19],[32,25,18],[19,18,17],[10,17,24]]},{"rows":["###.###","###o.##","##.o.##","#.ooo.#","##...##","##..###","###.###"],"solution":[[24,25,26],[10,17,24],[23,24,25],[26,25,24]]},{"rows":["#######","###o###","##.o.##","#.o*o.#","##.o.##","###o###","#######"],"solution":[[38,31,24],[24,25,26],[10,17,24],[23,24,25],[26,25,24]]},{"rows":["#######","##..o.#","##..o.#","#o.*.o#","#...o##","##..o##","#######"],"solution":[[39,32,25],[26,25,24],[11,18,25],[25,24,23],[22,23,24]]},{"rows":["#######","##.oo##","#.o.oo#","#o.*..#","##...##","###o###","#######"],"solution":[[11,10,9],[9,16,23],[19,18,17],[22,23,24],[17,24,31],[38,31,24]]},{"rows":["###.###","##.o.##","#oo.oo#","...o...","#..o..#","##...##","###.###"],"solution":[[24,31,38],[19,18,17],[10,17,24],[15,16,17],[17,24,31],[38,31,24]]},{"rows":["#######","##..###","#..o...","#..o.o.","#oo..oo","###.o##","#######"],"solution":[[34,33,32],[29,30,31],[39,32,25],[24,17,10],[26,25,24],[31,24,17],[10,17,24]]},{"rows":["#######","##.oo.#","##.o..#","#.oo..#","#.ooo##","##..o##","#######"],"solution":[[23,24,25],[32,25,18],[30,31,32],[10,17,24],[11,18,25],[24,25,26],[39,32,25],[26,25,24]]},{"rows":["###.###","##.o.o#","#....o#","...o..o","##...oo","##.oo.#","###o###"],"solution":[[45,38,31],[31,24,17],[12,19,26],[27,26,25],[10,17,24],[24,25,26],[34,33,32],[39,32,25],[26,25,24]]},{"rows":["##..###","##o..##","#.oooo#","...o...","#oo.o.#","##.oo##","###..##"],"solution":[[24,17,10],[19,18,17],[9,16,23],[10,17,24],[29,30,31],[32,31,30],[39,38,37],[24,23,22],[37,30,23],[22,23,24]]},{"rows":["###o###","##.o.##","#...o.#",".ooooo.","#.o..o#","##.oo##","###.###"],"solution":[[3,10,17],[17,24,31],[18,25,32],[39,32,25],[30,31,32],[26,25,24],[33,32,31],[31,24,17],[22,23,24],[17,24,31],[38,31,24]]},{"rows":["##..###","##...##","#.ooo.#",".oo*oo.","#o..oo#","##.oo##","###.o##"],"solution":[[33,32,31],[23,16,9],[46,39,32],[32,31,30],[26,25,24],[18,17,16],[9,16,23],[30,23,16],[29,22,15],[15,16,17],[17,24,31],[38,31,24]]},{"rows":["##...##","##oo.##","ooo....",".o.o.o.",".o.o.o.","##..o##","##.oo##"],"solution":[[15,16,17],[29,22,15],[24,31,38],[33,26,19],[14,15,16],[45,38,31],[46,39,32],[32,31,30],[9,16,23],[30,23,16],[16,17,18],[19,18,17],[10,17,24]]},{"rows":["##...##","##...##",".o.oooo","oooo.oo","..o..o.","##.oo##","##..o##"],"solution":[[46,39,32],[18,17,16],[20,19,18],[15,16,17],[23,30,37],[21,22,23],[32,33,34],[37,38,39],[34,27,20],[17,18,19],[23,24,25],[20,19,18],[18,25,32],[39,32,25],[26,25,24]]},{"rows":["###...#","##.o.oo","#o.oo..","..oo...","ooo.o.#","oo.oo##","#.oo###"],"solution":[[13,12,11],[30,23,16],[35,28,21],[36,29,22],[17,24,31],[21,22,23],[11,18,25],[15,16,17],[32,31,30],[10,17,24],[23,30,37],[24,25,26],[45,38,31],[44,37,30],[30,31,32],[39,32,25],[26,25,24]]}]};
const bytes=readFileSync(process.argv[2]??'public/arcade/star-peg-solitaire/core.wasm');
const m=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(m),[]);
const c=new WebAssembly.Instance(m,{}).exports;
const r=c.peg_read;
const layout=()=>Array.from({length:49},(_,i)=>r(i+16)).join('');
const view=()=>[r(3),r(5),r(6),layout()].join(' ');
const log=[];
const tick=(m)=>{c.peg_tick(m);log.push([String(m),view()]);};
const tap=(m)=>{tick(m);tick(0);};
const start=(level,isTrial)=>{
 c.peg_reset(level,isTrial?1:0);
 assert.equal(r(5),24);
 if(!isTrial){assert.equal(r(0),0);c.peg_tick(32);c.peg_tick(0);}
 assert.equal(r(0),2);
 assert.equal(r(1),level);
 log.push(['r '+layout(),view()]);
};
const dirs=[[1,-1,0],[2,1,0],[4,0,-1],[8,0,1]];
function to(goal){
 const start=r(5),q=[[start,[]]],seen=new Set([start]);
 let result;
 while(q.length){
  const [i,p]=q.shift();
  if(i===goal){result=p;break;}
  for(const [m,dx,dy] of dirs){
   const x=i%7+dx,y=(i/7|0)+dy,n=x+y*7;
   if(x>=0&&x<7&&y>=0&&y<7&&!seen.has(n)&&r(n+16)!==2){seen.add(n);q.push([n,[...p,m]]);}
  }
 }
 assert(result,'reachable cursor');
 for(const mask of result)tap(mask);
 assert.equal(r(5),goal);
}
const mov=([from,over,goal])=>{
 assert.equal(r(over+16),1);
 to(from);tap(16);assert.equal(r(6),from);
 to(goal);tap(16);assert.equal(r(5),goal);
 assert.equal(r(over+16),0);assert.equal(r(from+16),0);assert.equal(r(goal+16),1);
 assert.equal(r(6),-1);
};
for(const [idx,chapter] of [pool.trial,...pool.levels].entries()){
 start(Math.max(0,idx-1),idx===0);
 const expected=chapter.rows.join('').replaceAll('#','2').replaceAll('o','1').replace(/[.*]/g,'0');
 assert.equal(layout(),expected);
 assert.equal(r(4),chapter.solution.length+1);
 assert.equal(r(10),idx===0?1:16);
 if(idx!==0){
  const initial=layout();
  mov(chapter.solution[0]);mov(chapter.solution[1]);assert.equal(r(3),2);
  tap(32);assert.equal(r(5),chapter.solution[1][0]);assert.equal(r(3),1);
  tap(32);assert.equal(r(5),chapter.solution[0][0]);assert.equal(r(3),0);
  assert.equal(layout(),initial);
  tap(32);assert.equal(layout(),initial);
 }
 for(const move of chapter.solution.slice(0,-1))mov(move);
 // Final edge enters Clear before the key release, so record only the actual original comparison frame.
 const [a,b,d]=chapter.solution.at(-1);to(a);tap(16);to(d);tick(16);
 assert.equal(r(0),3);assert.equal(r(4),1);assert.equal(r(24+16),1);assert.equal(r(b+16),0);
 if(idx!==0){
  assert.equal(r(2),Math.min(idx,15));
  for(let i=0;i<84;++i)c.peg_tick(0);
  assert.equal(r(0),idx===16?4:2);
  if(idx!==16)assert.equal(r(1),idx);
 }
}
// Authentic wrong-hole and no-move states remain in play and B recovers.
start(0,false);
for(const move of [[26,25,24],[24,17,10]])mov(move);
assert.equal(r(0),2);assert.equal(r(11),1);tap(32);assert.equal(r(11),0);
start(6,false);
for(const move of [[15,16,17],[18,17,16],[31,24,17],[16,17,18],[19,18,17],[17,10,3]])mov(move);
assert.equal(r(0),2);assert.equal(r(11),2);assert.equal(r(4),1);assert.equal(r(24+16),0);
tap(32);assert.equal(r(11),0);
// Repeated, simultaneous, boundary and invalid-A inputs against pinned routines.
let rng=991;
const mask=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;const n=(rng>>>16)%12;return n<6?1<<n:n<9?0:(rng>>>13)&63;};
for(let stage=0;stage<16;++stage){
 start(stage,false);
 for(let t=0;t<600&&r(0)===2;++t)tick(mask());
}
c.peg_reset(8,0);
 c.peg_tick(16);assert.equal(r(0),1);
 c.peg_tick(16);assert.equal(r(0),1);
 c.peg_tick(0);c.peg_tick(32);assert.equal(r(0),2);assert.equal(r(1),8);
c.peg_reset(8,0);c.peg_tick(16);c.peg_tick(0);c.peg_tick(16);assert.equal(r(0),2);assert.equal(r(1),0);assert.equal(r(2),0);
c.peg_reset(0,1);
 const initial=layout();for(let i=0;i<29*60;++i)c.peg_tick(0);
 assert.equal(r(0),5);assert.equal(r(9),0);assert.equal(layout(),initial);assert.equal(r(3),0);
if(process.argv[3]){
 const out=spawnSync(process.argv[3],[],{encoding:'utf8',input:log.map(([input])=>input).join('\n')+'\n',maxBuffer:4*1024*1024});
 assert.equal(out.status,0,out.stderr);
 const got=out.stdout.trim().split('\n');
 assert.equal(got.length,log.length);
 for(let i=0;i<got.length;++i)assert.equal(got[i],log[i][1],i+': '+log[i][0]);
}
console.log('PASS '+log.length+(process.argv[3]?' upstream/native states matched to WASM,':' WASM input checks,')+' 16 original cleared boards, unique two-jump trial, center-only success, stack undo, stable refresh and independent timeout.');

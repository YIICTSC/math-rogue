import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bin=await readFile(process.argv[2]??'public/arcade/joinery-pilot/core.wasm');
const compiled=await WebAssembly.compile(bin);assert.deepEqual(WebAssembly.Module.imports(compiled),[]);
const {exports:c}=await WebAssembly.instantiate(compiled);
const r=c.joinery_read,tap=m=>{c.joinery_tick(m);c.joinery_tick(0);},a=16,b=32;
const stageFixtures=[[{"id":3,"x":8,"y":3,"r":2},{"id":4,"x":6,"y":4,"r":2}],[{"id":3,"x":8,"y":3,"r":7},{"id":4,"x":7,"y":3,"r":7},{"id":5,"x":10,"y":4,"r":2}],[{"id":3,"x":8,"y":4,"r":6},{"id":4,"x":6,"y":3,"r":6},{"id":5,"x":10,"y":3,"r":6}],[{"id":3,"x":8,"y":2,"r":6},{"id":4,"x":10,"y":2,"r":5},{"id":5,"x":10,"y":4,"r":5},{"id":6,"x":7,"y":4,"r":3}],[{"id":3,"x":8,"y":4,"r":5},{"id":4,"x":10,"y":2,"r":6},{"id":5,"x":7,"y":2,"r":3},{"id":6,"x":10,"y":4,"r":3}],[{"id":3,"x":8,"y":2,"r":7},{"id":4,"x":9,"y":4,"r":5},{"id":5,"x":6,"y":4,"r":5},{"id":6,"x":7,"y":2,"r":7},{"id":9,"x":10,"y":2,"r":6}],[{"id":3,"x":8,"y":4,"r":5},{"id":4,"x":7,"y":2,"r":7},{"id":5,"x":10,"y":2,"r":1},{"id":6,"x":9,"y":4,"r":5},{"id":9,"x":6,"y":4,"r":4}],[{"id":3,"x":8,"y":4,"r":5},{"id":4,"x":9,"y":4,"r":5},{"id":5,"x":10,"y":2,"r":1},{"id":6,"x":6,"y":3,"r":6},{"id":9,"x":6,"y":2,"r":5}]];
const tray=[[2,2],[14,2],[2,6],[14,6],[8,7]],seek=(x,y)=>{
 for(let j=0;r(3)!==x&&j<20;j++)tap(r(3)<x?2:1);
 for(let j=0;r(4)!==y&&j<12;j++)tap(r(4)<y?8:4);
 assert.deepEqual([r(3),r(4)],[x,y]);
};
function solve(i){
 assert.equal(r(0),2);
 for(const [j,p] of stageFixtures[i].entries()){
  seek(...tray[j]);tap(b);assert.deepEqual([r(0),r(5)],[3,p.id]);
  const ri=18+3*p.id;
  if((r(ri)^p.r)&4)tap(a|4);
  for(let k=0;r(ri)!==p.r&&k<4;k++)tap(a|2);
  assert.equal(r(ri),p.r);
  seek(p.x,p.y);tap(b);
 }
 assert.equal(r(0),5);assert.equal(r(6),0);assert.equal(r(8),r(9));
 assert(r(9)>=10);assert(r(7)>0);
}
c.joinery_reset();tap(b);assert.deepEqual([r(0),r(1)],[2,1]);
c.joinery_reset();tap(a);tap(a);
tap(b);const rot=r(27),x=r(3);
c.joinery_tick(a|2);c.joinery_tick(a|2);
assert.equal(r(27),(rot+1)&3);assert.equal(r(3),x);
c.joinery_tick(0);for(let i=0;i<3;i++)tap(a|2);assert.equal(r(27),rot);
tap(a|4);assert.notEqual(r(27),rot);tap(a|8);assert.equal(r(27),rot);
tap(b);assert.equal(r(0),2);assert.equal(r(6),1);
tap(a);assert.equal(r(0),4);tap(b);assert.equal(r(0),2);
for(let i=0;i<8;i++){solve(i);assert.equal(r(2),Math.min(8,i+2));tap(a);}
assert.deepEqual([r(0),r(10),r(13)],[6,1,8]);
const code=[];for(let y=0;y<9;y++)for(let x=0;x<17;x++)code.push(r(256+y*17+x));assert.equal(code.reduce((a,b)=>a+b,0),27);
c.joinery_reset();c.joinery_restore(5);tap(a);for(let i=0;i<7;i++)tap(2);
assert.deepEqual([r(0),r(1)],[1,5]);tap(a);solve(4);
console.log('PASS real OBONO transforms, collision, tray re-pick, 8 independent joined layouts, final score and safe unlocks',bin.length);

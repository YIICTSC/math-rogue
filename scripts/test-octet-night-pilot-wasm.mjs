import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path=process.argv[2]??'public/arcade/octet-night-pilot/core.wasm';
const bin=new WebAssembly.Module(readFileSync(path));
assert.deepEqual(WebAssembly.Module.imports(bin),[]);
const o=new WebAssembly.Instance(bin,{}).exports;
const r=o.oct_read,t=o.oct_tick;
const map=()=>Array.from({length:40},(_,i)=>String.fromCharCode(r(i+32))).join('');
const pos=()=>r(4)*8+r(3);
const tap=b=>{t(b);t(0);};
function go(target){
 const cells=map(), start=pos(), q=[[start,[]]],seen=new Set([start]);
 let moves;
 while(q.length){
  const [i,path]=q.shift();if(i===target){moves=path;break;}
  for(const [mask,dx,dy] of [[1,-1,0],[2,1,0],[4,0,-1],[8,0,1]]){
   const xx=i%8+dx,yy=(i/8|0)+dy,n=yy*8+xx;
   if(xx<0||xx>=8||yy<0||yy>=5||cells[n]==='#'||seen.has(n))continue;
   seen.add(n);q.push([n,[...path,[mask,n]]]);
  }
 }
 assert(moves,'every original destination connected across the clock phases');
 for(const [mask,cell] of moves){
  const tile=cells[cell];let wait=0;
  while(((tile==='='&&r(12)>=4)||(tile===':'&&r(12)<4))&&++wait<121)t(0);
  assert(wait<=120,'phase bridge opens');
  tap(mask);assert.equal(pos(),cell);
 }
}
function stageSolve(hidden){
 assert.equal(r(0),2);
 const tiles=map(),goal=r(13),sun=tiles.indexOf('s'),moon=tiles.indexOf('m'),delivery=tiles.indexOf('D');
 assert(sun>=0&&moon>=0&&delivery>=0);
 for(let i=0;i<goal;i++){
  const target=i%2===0?sun:moon;
  go(target);tap(32);assert.equal(r(80+target),1);assert.equal(r(16),1);
  for(let wait=0;r(80+target)<5&&wait<120;wait++){
   const was=r(80+target),oldWave=r(10); t(0);
   if(r(80+target)>was){assert.equal(oldWave,1);assert.equal(r(10),15);assert.equal(r(12)>=4,target===moon);}
  }
  assert.equal(r(80+target),5);tap(32);assert.equal(r(i%2===0?6:7),(i/2|0)+1);assert.equal(r(80+target),0);
 }
 go(delivery);tap(32);assert.equal(r(0),4);assert.equal(r(8),goal);assert.equal(r(9),3);
 assert.equal(r(15),1);assert.equal(r(2),hidden?1:Math.min(8,r(1)+2));
 return tiles;
}
// Entire original 15-frame oscillator, rollover and half predicate verified
// frame-by-frame through the exported exact compiled author header.
o.oct_reset(1,1,1);
for(let i=0;i<6000;i++){
 const frame=15-(i%15);
 assert.equal(r(10),frame);assert.equal(r(11),frame<=7?1:0);assert.equal(r(12),(i/15|0)%8);
 t(0);
}
o.oct_reset(1,1,0);
tap(32);assert.equal(r(16),0,'empty B does not show discovery');
tap(16);const paused=[r(10),r(12),r(14)];for(let i=0;i<120;i++)t(0);
assert.equal(r(0),3);assert.deepEqual([r(10),r(12),r(14)],paused);
tap(16);const distinct=stageSolve(true);
o.oct_reset(1,1,0);for(let i=0;i<1320;i++)t(0);
assert.equal(r(0),6);assert.equal(r(14),1320);assert.equal(r(16),0);
for(let level=0,seen=new Set([distinct]);level<8;level++){
 o.oct_reset(level+1,0,0);
 tap(16);assert.equal(r(0),1);
 for(let i=0;i<level;i++)tap(2);
 assert.equal(r(18),level);
 tap(16);assert.equal(r(1),level);
 const entry=stageSolve(false);assert(!seen.has(entry));seen.add(entry);
 tap(16);
 assert.equal(r(0),level<7?2:5);
 if(level<7)assert.equal(r(1),level+1);
}
// Real held movement repeats but no harvesting/discovery.
o.oct_reset(1,1,1);
for(let i=0;i<17;i++)t(2);
assert.equal(pos(),12);assert.equal(r(16),0);
console.log('PASS periodic author counter 6000 frames, both crop schedules, all 8 original maps and independent timed trial');

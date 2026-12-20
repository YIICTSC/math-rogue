import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const input=await readFile(process.argv[2]??'public/arcade/ring-puzzle-pilot/core.wasm');
const module=await WebAssembly.compile(input);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {ring_reset:reset,ring_read:r,ring_tick:tick,ring_release:release}=new WebAssembly.Instance(module).exports;
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
const tap=d=>{tick(d);tick(0);};
const grid=()=>Array.from({length:r(1)**2},(_,i)=>r(i+16));
const identity=n=>Array.from({length:n*n},(_,i)=>i);
const engineText=await readFile('vendor/skuratovich-ring-puzzle/ring.cpp','utf8');
const scripts=[...engineText.split('constexpr Byte lessons')[1].split('};')[0].matchAll(/\{([0-9,]+)\}/g)].map(q=>q[1].split(',').map(Number).filter(n=>n!==255));
assert.deepEqual(scripts.map(s=>s.length),[1,2,3,4,5,6,7,8,9,10,11,12]);
const moves=(x,y)=>{while(r(4)!==x)tap(RIGHT);while(r(5)!==y)tap(DOWN);};
const ROT=[LEFT,RIGHT,UP,DOWN];
function manualShift(dir,at){
 moves(dir<2?0:at,dir<2?at:0);
 tick(A);tick(A|ROT[dir]);tick(A);tick(0);
}
// Independent row/column model using direct permutation, rather than a carry loop.
function oracle(n,src,code){
 const d=code%10,line=Math.floor(code/10),dst=src.slice();
 for(let x=0;x<n;x++)for(let y=0;y<n;y++){
  let dx=x,dy=y;
  if(d<2&&y===line)dx=(x+n+(d===0?-1:1))%n;
  if(d>=2&&x===line)dy=(y+n+(d===2?-1:1))%n;
  dst[dx*n+dy]=src[x*n+y];
 }
 return dst;
}
reset(12,1,1234);
assert.deepEqual([r(0),r(1),r(10)],[2,3,1]);assert.deepEqual(grid(),oracle(3,oracle(3,identity(3),1),13));
const trial=grid();
tap(RIGHT);assert.equal(r(4),1);
tick(B);assert.equal(r(6),2);tick(B|UP);assert.equal(r(5),0);assert.equal(r(7),0);assert.deepEqual(grid(),trial);
release();assert.equal(r(6),0);
manualShift(2,1);assert.equal(r(7),1);
manualShift(0,0);assert.equal(r(7),2);assert.equal(r(9),1);assert.deepEqual(grid(),identity(3));
tap(A);assert.equal(r(0),3,'trial cannot open full edition');
reset(NaN,0,1);assert.equal(r(3),1);tap(A);tap(LEFT);assert.equal(r(2),0);tap(A);
manualShift(0,0);assert.equal(r(3),2,'full progression unlocks only after solve');tap(B);assert.equal(r(0),1);
for(let k=0;k<scripts.length;k++){
 reset(13,0,k+1);tap(A);for(let i=0;i<k;i++)tap(RIGHT);tap(A);
 const seq=scripts[k];
 assert.deepEqual(grid(),seq.reduce((g,code)=>oracle(4,g,code),identity(4)));
 assert.notDeepEqual(grid(),identity(4),'authored boards must not start solved');
 assert.deepEqual([...grid()].sort((a,b)=>a-b),identity(4));
 let expect=grid();
 for(const c of [...seq].reverse()){
  const d=(c%10)^1,line=Math.floor(c/10);
  manualShift(d,line);
  expect=oracle(4,expect,line*10+d);assert.deepEqual(grid(),expect);
 }
 assert.deepEqual(grid(),identity(4));assert.equal(r(9),1,'every authored board solvable');
}
for(let seed=1;seed<=256;seed++){
 reset(13,0,seed);tap(A);tap(LEFT);assert.equal(r(2),12);tap(A);
 const start=grid();
 assert.deepEqual([...start].sort((a,b)=>a-b),identity(4));
 assert.notDeepEqual(start,identity(4));
 // A full turn of one column is identity; press/hold repeats must not rotate.
 const cycle=Array.from({length:4},()=>3).reduce((s,c)=>oracle(4,s,c),start);
 assert.deepEqual(cycle,start);
 if(seed===1){const n=r(7);moves(0,0);tick(A);tick(A|DOWN);tick(A|DOWN);assert.equal(r(7),n+1);tick(0);
 for(let i=0;i<3;i++)manualShift(3,0);assert.deepEqual(grid(),start);}
}
console.log('Ring Puzzle WASM: 12 authored solutions, 256 seed round trips, real A-hold/B-preview transitions, no imports, 2-move trial');

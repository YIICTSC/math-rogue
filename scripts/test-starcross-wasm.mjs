import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bytes=await readFile(process.argv[2]??'public/arcade/starcross-pilot/core.wasm');
const mod=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:c}=await WebAssembly.instantiate(mod),r=c.starcross_read;
const tick=(k=0)=>c.starcross_tick(k),tap=k=>{tick(k);tick();};
const start=()=>{c.starcross_reset();tap(16);tap(16);assert.equal(r(0),2);};
function hints(pattern,n){
 const out=[];let keep=0;
 for(let i=0;i<n;i++){
   if(pattern&(1<<i))keep++;else if(keep){out.push(keep);keep=0;}
 }
 if(keep)out.push(keep);
 return out.join();
}
function solveExactly(n){
 const alternatives=new Map();
 for(let pattern=0;pattern<1<<n;pattern++){
  const signature=hints(pattern,n),v=alternatives.get(signature)??[];
  v.push(pattern);alternatives.set(signature,v);
 }
 const readClue=(base,i)=>Array.from({length:8},(_,k)=>r(base+i*8+k)).filter(Boolean).join();
 const row=Array.from({length:n},(_,i)=>alternatives.get(readClue(256,i)));
 const col=Array.from({length:n},(_,i)=>alternatives.get(readClue(384,i)));
 const solutions=[];let visited=0;
 const search=(a,b)=>{
  if(++visited>100000)throw Error('unexpected ambiguous state');
  let changed=true;
  while(changed){
   changed=false;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      if(!a[y].length||!b[x].length)return;
      const off=a[y].some(v=>!(v>>x&1)),on=a[y].some(v=>v>>x&1);
      const off2=b[x].some(v=>!(v>>y&1)),on2=b[x].some(v=>v>>y&1);
      if((!off&&!on2)||(!on&&!off2))return;
      if(!off||!on){const c=b[x].filter(v=>Boolean(v>>y&1)===on);if(c.length!==b[x].length){b[x]=c;changed=true;}}
      if(!off2||!on2){const c=a[y].filter(v=>Boolean(v>>x&1)===on2);if(c.length!==a[y].length){a[y]=c;changed=true;}}
   }
  }
  let index=-1;
  for(let i=0;i<n;i++)if(a[i].length>1&&(index<0||a[index].length>a[i].length))index=i;
  if(index===-1){solutions.push(a.map(v=>v[0]));return;}
  for(const option of a[index]){const c=a.slice();c[index]=[option];search(c,b.slice());if(solutions.length>1)return;}
 };
 search(row,col);assert.equal(solutions.length,1,'the original new puzzle must have one solution from only the published clues');
 return solutions[0];
}
start();tap(1);tap(4);assert.deepEqual([r(3),r(4)],[4,4]);tap(2);tap(8);
tap(32);assert.equal(r(32),2);tick(16);tick(16|2);tick();assert.deepEqual([r(32),r(33),r(3)],[1,1,1]);
tick(32);tick(32|8);tick();assert.deepEqual([r(33),r(38)],[2,2]);
const moves=r(6);for(let j=0;j<63;j++)tick(16|32);assert.equal(r(0),2);
tick(16|32);tick();assert.equal(r(0),3);tap(32);assert.deepEqual([r(0),r(6)],[2,moves]);
start();const sizes=[];
for(let j=0;j<12;j++){
 const n=r(5);sizes.push(n);const answer=solveExactly(n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(answer[y]>>x&1){
   while(r(3)!==x)tap(2);while(r(4)!==y)tap(8);tap(16);
 }
 assert.deepEqual([r(0),r(7),r(15)],[4,2*n,r(8)]);
 tap(16);
}
assert.deepEqual([r(0),r(10)],[5,1]);
start();c.starcross_restore_cell(1,2);c.starcross_restore_cell(2,1);c.starcross_restore_cell(144,1);c.starcross_finish_resume(3,2,19);
assert.deepEqual([r(33),r(34),r(3),r(4),r(6)],[2,1,3,2,19]);
console.log('PASS exact BSD PiCross board engine; all independently unique 12 new puzzles solved from hints; wrap, mark/drag, confirm/cancel and resume',bytes.length,sizes);

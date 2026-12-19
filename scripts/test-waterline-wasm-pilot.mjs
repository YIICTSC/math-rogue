import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const [file='public/arcade/waterline-pilot/core.wasm',testFile]=process.argv.slice(2);
const opening=[0,0,0,0,0],dim=[[5,5],[6,6],[7,7],[8,8],[10,8]];
const load=async p=>{
 const m=await WebAssembly.compile(await readFile(p));assert.deepEqual(WebAssembly.Module.imports(m),[]);
 return (await WebAssembly.instantiate(m)).exports;
};
const c=await load(file), t=await load(testFile);
assert.equal('waternet_test_move' in c,false);
assert.equal('waternet_test_cell' in c,false);
const r=c.waternet_read,q=t.waternet_read;
const tap=k=>{for(const m of [c,t]){m.waternet_tick(k);m.waternet_tick(0);}};
const repeat=(k,n)=>{for(let i=0;i<n;i++)tap(k)};
const check=()=>assert.deepEqual(Array.from({length:32+r(1)*r(2)},(_,i)=>r(i)),Array.from({length:32+q(1)*q(2)},(_,i)=>q(i)));
const choose=(seed,m,d)=>{
 for(const x of [c,t])x.waternet_reset(seed);
 tap(16);repeat(2,m);tap(16);repeat(d<2?1:2,Math.abs(d-2));tap(16);tap(16);
 assert.deepEqual([r(0),r(12),r(13)],[4,m,d]);assert(r(7)<r(1)*r(2));check();
};
const solve=()=>{
 for(let j=0;r(0)===4&&t.waternet_test_move(j)>=0;j++){
  const op=t.waternet_test_move(j),x=(op&15)-1,y=((op>>4)&15)-1;
  const dx=x-r(4),dy=y-r(5);repeat(dx<0?1:2,Math.abs(dx));repeat(dy<0?4:8,Math.abs(dy));
  assert.deepEqual([r(4),r(5)],[x,y]);
  for(let z=0;z<(op>>8)&&r(0)===4;z++)tap(16);
 }
 assert.deepEqual([r(0),r(7),r(9)],[6,r(1)*r(2),r(3)]);check();
};
let wins=0;
for(const seed of [0,31,0xFFFFFFFF]){
 for(let m=0;m<3;m++)for(let d=0;d<6;d++){
  choose(seed,m,d);
  for(let level=1;level<=(d===5?8:25);level++){
   if(d<5)assert.deepEqual([r(1),r(2),r(3),r(8),r(11)],[...dim[d].map(x=>x-(m?2:0)),level,level,25]);
   assert.equal(r(14),d===5?level:1);
   solve();wins++;
   if(d<5)assert.equal(r(16+m*5+d),level+1);
   tap(16);assert.equal(r(0),d<5&&level===25?7:4);check();
  }
 }
}
console.log('PASS',wins,'actual production-WASM board solutions; 375 campaign stages + Random, 3 seeds, no imports/test exports');

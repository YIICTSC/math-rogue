import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const bytes=await readFile(process.argv[2]??'public/arcade/knight-move-pilot/core.wasm');
const {module,instance}=await WebAssembly.instantiate(bytes,{});assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=instance.exports,r=c.knight_read,tick=c.knight_tick,tap=(m)=>{tick(m);tick(0);};
const wait=(p,n=130)=>{while(r(0)!==p&&n-->0)tick(0);assert.equal(r(0),p);};
const align=(x,y)=>{
 while(r(8))tick(0);
 for(let i=0;i<9;i++){if(r(5)===x&&r(6)===y)return;tap(2);}
 assert.fail('Cannot select legal step '+x+' '+y);
};
const leap=()=>{
 const moves=r(16),x=r(5),y=r(6);
 assert.equal(Math.abs(r(3)-x)*Math.abs(r(4)-y),2);
 tap(32);
 for(let i=0;i<30&&r(0)===3&&r(16)===moves;i++)tick(0);
 assert.deepEqual([r(3),r(4)],[x,y]);
};
const counts=[2,3,4,4,6,6,6,7,8,10];
let cleared=0,landed=0;
for(let i=0;i<counts.length;i++){
 c.knight_reset(i+1,0);assert(c.knight_open(i));wait(3);assert.equal(r(12),counts[i]);
 for(let j=0;j<counts[i];j++){
  const x=r(9),y=r(10),v=r(32+y*8+x);
  align(x,y);leap();assert.equal(r(11),j+1);assert.equal(r(32+y*8+x),v-1);landed++;
 }
 assert.deepEqual([r(0),r(17),r(2)],[5,1,i+2]);tap(16);assert.equal(r(0),i===counts.length-1?7:2);cleared++;
}
c.knight_reset(1,1);assert(c.knight_open(0));wait(3);leap();assert.equal(r(32+19),0);align(4,0);leap();assert.deepEqual([r(0),r(17)],[4,-1]);wait(5);
c.knight_reset(1,1);assert(c.knight_open(0));wait(3);leap();align(2,0);leap();assert.deepEqual([r(11),r(0),r(2)],[2,5,1]);
console.log('WASM exact-input routes',cleared,'real beacon landings',landed,'with one-shot short success/fall and local unlock separation');

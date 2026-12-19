import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const path=process.argv[2];
assert(path,'Pass the path to the independently compiled kernel');
const binary=await readFile(path);
const module=await WebAssembly.compile(binary);
assert.deepEqual(WebAssembly.Module.imports(module),[{module:'env',name:'host_cos',kind:'function'}]);
const {exports:{hollow_reset:reset,hollow_tick:tick,hollow_read:r}}=await WebAssembly.instantiate(module,{env:{host_cos:Math.cos}});
const ticks=(n,keys=0)=>{for(let i=0;i<n;i++)tick(keys);};
const boot=(seed=23)=>{reset(seed);ticks(119);assert.equal(r(0),0);ticks(1);assert.equal(r(0),1);};
const traverse=(keys)=>{boot();return Array.from({length:300},()=>{tick(keys);return [r(1),r(3),r(4),r(5),r(7),r(13),r(32),r(100)];});};
assert.deepEqual(traverse(0),traverse(0));assert.deepEqual(traverse(0),traverse(4|8|16|32));
assert.deepEqual(traverse(0),traverse(1|2));assert.notDeepEqual(traverse(0),traverse(1));assert.notDeepEqual(traverse(0),traverse(2));
boot();const initial=[r(1),r(3),r(13),r(7)];ticks(1024);
assert.deepEqual([r(1),r(3),r(13)],initial.slice(0,3));assert.equal(r(2),3);assert.equal(r(0),1);assert(r(14)>=4);
let death;
for(let seed=1;seed<90&&!death;seed++){
  boot(seed);
  let count=0;while(r(0)===1&&count++<8192)tick(2|16);
  if(r(0)===2)death={seed,count,score:r(1)};
}
assert(death&&death.score>0);assert.equal(r(7),0);assert(r(14)<4);
tick(16);assert.equal(r(0),2);tick(0);tick(16);assert.equal(r(0),0);assert.equal(r(9),death.score);assert.equal(r(1),0);
boot(death.seed);ticks(death.count,2);assert.equal(r(0),2);tick(32);assert.equal(r(0),0);
boot(death.seed);ticks(death.count,2);ticks(479);assert.equal(r(0),2);ticks(1);assert.equal(r(0),3);tick(16);assert.equal(r(0),0);
// Seed-1 representative round. Holding past the shelter would reach a higher
// score yet lose; don't interpret score alone as a successful first squeeze.
boot(1);ticks(174,2);
assert.deepEqual([r(0),r(1),r(2),r(14)],[1,12,1,6]);
ticks(336);
assert.deepEqual([r(0),r(1),r(2)],[1,12,1]);
ticks(1);
assert.deepEqual([r(0),r(1),r(2),r(12)],[1,12,2,631]);
for(const key of [16,32]){
  boot(1);ticks(511,2|key);
  assert.deepEqual([r(0),r(1),r(2),r(14),r(12)],[2,43,2,0,631]);
  tick(key);assert.equal(r(0),2,'holding an action through death cannot auto-retry');
  tick(0);tick(key);assert.equal(r(0),0,'a new native A or B press retries');
}
console.log('PASS seeded first-squeeze tradeoff: moving to a refuge with 12 points wins; 43 points without shelter loses.');
console.log('PASS deterministic Hollow Seeker WASM:',JSON.stringify({byteLength:binary.length,death,canvasWidth:128}));

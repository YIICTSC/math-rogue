import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const path=process.argv[2]??'public/arcade/pocketchi-pilot/core.wasm';
const {module,instance}=await WebAssembly.instantiate(await readFile(path),{});
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=instance.exports,r=c.pet_read,tick=c.pet_tick;
const steps=(n)=>{while(n--)tick(0);};
const tap=(m)=>{tick(m);tick(0);};
const expect=(p)=>{for(let i=0;i<130&&r(0)!==p;i++)tick(0);assert.equal(r(0),p);};
const aim=(hit)=>{
 for(let j=0;j<28;j++){if(Boolean(r(7)&(1<<r(6)))===hit){tap(16);steps(56);return;}tick(0);}
 assert.fail('No intended slot exists');
};
for(const seed of [1,0xffffffff,5,76,199,2026,123423]){
 c.pet_reset(seed);tap(32);tap(32);expect(4);
 let pos=r(6);
 for(let i=0;i<52;i++){tick(0);const next=r(6);assert.equal(Math.abs(next-pos),1,JSON.stringify({seed,i,pos,next,phase:r(0),tick:r(14),frames:r(8)}));assert(next<=13&&next>=0);pos=next;}
 // Alternate held input and release; hit tests both face buttons in native smoke.
 aim(true);assert.equal(r(10),1);expect(1);
 const save=[r(15),r(3),r(1),r(4),r(13),r(10)];c.pet_reset(seed);assert.equal(c.pet_restore(...save),1);tap(32);
 assert.deepEqual([r(3),r(1),r(4),r(13),r(10)],save.slice(1));
}
c.pet_reset(6);tap(32);let battles=0,scores=[];
while(r(3)<8&&battles<40){
 tap(32);expect(4);
 for(let hits=0;hits<9&&r(0)===4;hits++)aim(true);
 assert.equal(r(0),7);
 scores.push(r(3));battles++;
 if(r(3)<8)expect(1);
}
assert.equal(r(3),8);assert.equal(battles,23);
expect(9);assert.equal(r(10),23);
assert.deepEqual([...new Set(scores)],[1,2,3,4,5,6,7,8]);
c.pet_reset(7);assert.equal(c.pet_restore(99,3,1,1,3,7),1);tap(32);tap(32);expect(4);aim(false);
assert.equal(r(0),8);assert.equal(r(1),0);steps(50);tap(32);expect(7);
assert.equal(r(1),4);assert.equal(r(10),7);
console.log('WASM',module?'validated':'missing',': 7 seed/input traces, 7 full chapters and 23 real wins, lawful continue/rest/limits');

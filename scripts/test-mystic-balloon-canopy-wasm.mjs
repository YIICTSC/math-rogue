import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {canopyInput} from './fixtures/mystic-balloon-canopy-route.mjs';
const wasm=await readFile(process.argv[2]??'public/arcade/mystic-balloon-canopy-lab/core.wasm');
const module=await WebAssembly.compile(wasm);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:w}=await WebAssembly.instantiate(module);
const r=w.mb_read,tick=w.mb_tick;let checked=0;
for(let v=-22;v<=22;v++)for(let n=0;n<=4;n++)for(let delta=0;delta<=8;delta++)for(const active of [0,1])
 for(const gravity of [1,2,4])for(const max of [4,7,16]){
  let y=v>-max?v-gravity:-max,offset=delta;
  if(active){if(offset>0)offset-=2;else y=Math.max(n-5,y);}
  assert.equal(w.mb_ref(v,n,delta,active,gravity,max),(y+128)*256+offset+128);checked++;
 }
const press=n=>{tick(n);tick(0);};
function read(){return {phase:r(0),x:r(5),y:r(6),vy:r(7),ground:r(8),jumps:r(17),soil:Array.from({length:r(22)},(_,i)=>[r(40+3*i),r(41+3*i),r(42+3*i)])};}
const layouts=new Set(),wins=[];
function fly(allowGlide){
 for(let i=0;i<850&&r(0)===2;i++){const {mask,frames}=canopyInput(read(),allowGlide);for(let j=0;j<frames&&r(0)===2;j++)tick(mask);}
}
w.mb_reset(1,1,0);
for(let i=0;i<75;i++)tick(32);
assert.equal(r(10),42);assert.equal(r(15),0);assert.equal(r(18),0);assert.equal(r(8),1,'holding B on ground neither spends nor qualifies');
tick(0);fly(false);
assert.equal(r(0),5);assert.equal(r(13),1);assert.equal(r(15),0);assert.equal(r(11),0);assert.equal(r(17),1,'an actual dry jump over the gap does not qualify');
for(const host of [0,1]){
 w.mb_reset(1,1,host);for(let i=0;i<1325;i++)tick(0);
 assert.equal(r(0),host?2:6);assert.equal(r(15),0);assert.equal(r(4),host?1325:1320);
}
w.mb_reset(1,1,0);layouts.add(JSON.stringify(read().soil));fly(true);
assert.equal(r(0),4);assert.equal(r(15),1);assert.equal(r(11),1);assert.equal(r(3),1);assert(r(18)>0);
w.mb_reset(1,0,0);assert.equal(r(0),0);press(16);assert.equal(r(0),1);press(16);
for(let stage=0;stage<8;stage++){
 assert.equal(r(1),stage);
 const before=JSON.stringify(read().soil);assert(!layouts.has(before));layouts.add(before);
 if(stage===0){press(64);assert.equal(r(0),3);const tickHold=r(4);for(let n=0;n<40;n++)tick(2|32);assert.equal(r(4),tickHold);press(64);assert.equal(r(0),2);}
 fly(true);
 assert.equal(r(0),4,JSON.stringify({stage,x:r(5),y:r(6),caught:r(11),need:r(23),jumps:r(17),air:r(10)}));
 assert.equal(r(11),r(23));assert.equal(r(15),1);assert.equal(r(10),r(21),'landing fully replenishes air');assert.equal(r(3),Math.min(8,stage+2));
 wins.push({stage,caught:r(11),feathers:r(18),frames:r(4)});press(16);
}
assert.equal(r(0),7);assert.equal(layouts.size,9);
console.log('PASS Mystic Balloon scoped fall/offset oracle '+checked+' states; genuine sustained glide only; unique trial and all eight authored terraces '+JSON.stringify(wins));

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const path=process.argv[2]??'public/arcade/pixelportal-pilot/core.wasm';
const mod=new WebAssembly.Module(await readFile(path));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const c=new WebAssembly.Instance(mod).exports,r=c.pa_read;
const step=(n=1,mask=0)=>{for(let i=0;i<n;i++)c.pa_tick(mask);},tap=m=>{step(1,m);step(1);};
const jumps=[-1,10,-1,8,4,10,-1,8,-1],layout=[];
function begin(s,host=0){
 c.pa_reset(s===8?1:s+1,s===8?1:0,host);
 if(s<8){tap(16);for(let i=0;i<s;i++)tap(2);tap(16);}
 assert.equal(r(0),2);
}
const proofs=[];
for(let s=0;s<=8;s++){
 begin(s);
 layout.push(Array.from({length:14},(_,i)=>r(21+i)).join(','));
 let first=0,wait=0,shape=0;
 for(let i=0;i<240&&r(0)===2;i++){
  let mask=r(13)&&r(4)/100>=r(28)-6?0:2;
  if(i===jumps[s])mask|=16;
  step(1,mask);
  if(r(12)===1&&!first){
   first=i;shape=r(16);
   assert.equal(+r(15),1,'only a real traversal awards discovery');
   assert.equal(r(11),10);assert.equal(r(4)/100,r(23));assert.equal(r(5)/100,r(24));
   assert.notEqual(r(17),0,'source carried real vertical momentum');
   assert.equal(r(18),r(17)*(r(25)?-1:1),'paired gate carries the source vertical sign or reverses it');
   assert(r(19)>=1670&&r(19)<=1673,'exact original 1.1 horizontal boost of held 1.52 input');
  }else if(first&&i-first<10){assert.equal(r(12),1);assert.equal(r(11),10-(i-first));++wait;}
 }
 assert.equal(r(0),4,JSON.stringify({s,x:r(4),y:r(5),frame:r(9),collected:r(13)}));
 assert.equal(r(12),1);assert(wait>=9);assert.equal(r(13),1);
 assert.equal(r(14),jumps[s]<0?0:1);
 assert.equal(r(3),s===8?1:Math.min(8,s+2)); // The trial never writes full unlocks.
 proofs.push({s,first,shape,clear:r(9)});
}
assert.equal(new Set(layout).size,9,'all original rooms, including short, have distinct geometry');
assert.deepEqual(new Set(proofs.map(x=>x.shape)),new Set([1,2]));
begin(8);step(8,2);assert(r(4)>1100);assert.equal(r(15),0);
const elapsed=r(9);tap(32);assert.equal(r(20),1);assert(r(9)>elapsed);assert.equal(r(15),0);
step(22*60);assert.equal(r(0),6);assert.equal(r(15),0);
begin(8,1);step(22*60);assert.equal(r(0),2,'embedded host owns deadline');assert.equal(r(15),0);
begin(0);tap(64);const frozen=r(9);step(140,2);assert.equal(r(0),3);assert.equal(r(9),frozen);tap(64);assert.equal(r(0),2);
console.log('PASS exact pair position/1.1 speed/normal and inverted sign, ten-frame lock, eight authored labs and independent short, verified browser-host timer interface, pause and reset',JSON.stringify(proofs));

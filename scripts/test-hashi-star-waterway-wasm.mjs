import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {enumerateWaterway,solveWaterway} from './fixtures/hashi-star-waterway-route.mjs';
const bytes=await readFile(process.argv[2]??'public/arcade/hashi-star-waterway/core.wasm');
const module=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:w}=await WebAssembly.instantiate(module),r=w.hs_read,cmd=w.hs_cmd;
const pts=[];
for(let y=0;y<5;y++)for(let x=0;x<8;x++)pts.push([x,y]);
const perm=[];for(const [x,y] of pts)for(const [a,b] of pts)if(y===b&&x!==a)perm.push([x,y,a,b]);
const vert=[];for(const [x,y] of pts)for(const [a,b] of pts)if(x===a&&y!==b)vert.push([x,y,a,b]);
let tapes=0;
for(const [x,y,a,b] of perm)for(const [u,v,c,d] of vert){
 const want=Number((x<u)!==(a<u)&&(v<y)!==(d<y)&&u!==x&&u!==a&&y!==v&&y!==d);
 const [k,l,m,n]=[y*12+x,b*12+a,v*12+u,d*12+c];
 assert.equal(w.hs_cross(k,l,m,n),want);assert.equal(w.hs_cross(m,n,k,l),want);tapes+=2;
}
assert.equal(w.hs_network(0),0,'equal local pairs are not a joined web');
assert.equal(w.hs_network(1),1,'an actual joining bridge changes reachability');
const observe=()=>({
 phase:r(0),cursor:r(4),moves:r(8),qual:!!r(11),islands:Array.from({length:r(5)},(_,i)=>[r(20+i*4),r(21+i*4),r(22+i*4),r(23+i*4)]),
 bridges:Array.from({length:r(6)},(_,i)=>[r(80+i*3),r(81+i*3),r(82+i*3)]),
});
const solve=()=>solveWaterway({observe,press:cmd});
const layouts=new Set();
w.hs_reset(1,1);layouts.add(JSON.stringify(observe().islands));assert(r(0)===2&&r(5)===4);
cmd(32);assert(r(10)===5&&r(9)===1&&r(11)===0);
cmd(16);assert(r(12)===1&&r(11)===0,'a partial span does not establish an island');
cmd(32);assert(r(12)===0&&r(7)===0&&r(11)===0);
await solve();assert(r(0)===4&&r(13)===1&&r(14)===1&&r(12)===6&&r(11)===1&&r(3)===1);
w.hs_reset(1,0);assert(r(0)===0);cmd(16);assert(r(0)===1);cmd(16);
for(let stage=0;stage<12;stage++){
 assert.equal(r(1),stage);assert.equal(r(0),2);
 const s=observe(),key=JSON.stringify(s.islands);
 assert(!layouts.has(key));layouts.add(key);
 for(const [a,b] of s.bridges){
  const [x,y]=s.islands[a],[u,v]=s.islands[b];assert((x===u)!==(y===v));
  assert(s.islands.every(([cx,cy],i)=>i===a||i===b||!((cx===x&&cx===u&&cy>y&&cy<v)||(cy===y&&cy===v&&cx>x&&cx<u))));
 }
 if(stage===0){cmd(64);assert.equal(r(0),3);cmd(16);assert.equal(r(8),0);cmd(64);assert.equal(r(0),2);}
 if(stage===2){
  cmd(8);assert.equal(r(4),3);cmd(16);assert.equal(r(8),1);cmd(2);cmd(2);assert.equal(r(4),5);cmd(16);
  assert.equal(r(10),4,'orthogonal crossing is rejected before writing or discovering');
  assert(r(8)===1&&r(11)===0&&observe().bridges[5][2]===0);
  cmd(1);cmd(1);cmd(32);assert.equal(r(12),0);
 }
 assert.equal(enumerateWaterway(s.islands,s.bridges).length,1);
 await solve();
 assert.equal(r(0),4,JSON.stringify(observe()));
 assert(r(13)===1&&r(14)===1&&r(11)===1);
 assert.equal(r(3),Math.min(stage+2,12));cmd(16);
}
assert(r(0)===5&&layouts.size===13);
console.log('PASS exact orthogonal crossing oracle '+tapes+' states, disconnected degree-compatible network refused, 13 distinct unique authored boards with solved trial + twelve full routes; no WASM imports.');

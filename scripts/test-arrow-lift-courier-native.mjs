import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Lift} from './fixtures/arrow-lift-courier.mjs';
const [exe,wasm]=process.argv.slice(2),mod=await WebAssembly.compile(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:{lift_begin:boot,lift_tick:input,lift_get:at}}=await WebAssembly.instantiate(mod);
const commands=[],states=[];
const rec=(cmd,r)=>{commands.push(cmd);states.push([r,...Array.from({length:76},(_,i)=>at(i))].join(','));return r;};
const begin=(r=0,s=0,h=0)=>{boot(r,s,h);rec('0 '+r+' '+s+' '+h,0);},tick=k=>rec('1 '+k,input(k));
const diff={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
function beside(p,k){const [dx,dy]=diff[k],x=p%9+dx,y=Math.floor(p/9)+dy;return x<0||x>=9||y<0||y>=5?-1:y*9+x;}
function route(g,allowRide){
 // Coordinate/state graph independent of the C++ movement implementation. Check actual minimum route.
 const q=[[g.grid.indexOf('S'),g.blocks.map(b=>b[0]),false,0,0]], seen=new Set();
 for(let qi=0;qi<q.length;qi++){
  const [p,blocks,have,used,depth]=q[qi];
  if(g.grid[p]==='G'&&have&&(used&(used-1)))return depth;
  const offer=(next,items,flag,mask)=>{
   const h=[next,items.join(','),+flag,mask].join(';');if(seen.has(h))return;seen.add(h);q.push([next,items,flag,mask,depth+1]);
  };
  for(const key of [1,2,4,8]){
   const x=beside(p,key);if(x===-1)continue;const type=g.grid[x];
   if(type==='G'&&(!have||!(used&(used-1))))continue;
   if('S_KG'.includes(type)||blocks.includes(x))offer(x,blocks,have||type==='K',used);
  }
  const ride=blocks.indexOf(p);
  if(allowRide&&ride>=0){
   const x=beside(p,g.blocks[ride][1]);if(x<0||g.grid[x]!=='.'||blocks.includes(x))continue;
   offer(x,blocks.map((v,i)=>i===ride?x:v),have,used|1<<ride);
  }
 }
 return -1;
}
for(let i=0;i<=8;i++){
 const short=i===8,course=short?Lift.short:Lift.full[i];
 assert.equal(course.grid.length,45);assert.equal(route(course,false),-1,'cannot walk to goal');assert.equal(route(course,true),course.route.length,'legal shortest carried route');
 begin(i,+short,+short);
 for(const [j,k] of course.route.entries()){
  const before=at(2),r=at(12),old=Array.from({length:at(11)},(_,b)=>at(64+b));
  assert.equal(tick(k),j===course.route.length-1?1:0);
  if(k===32){assert(r>=0);assert.equal(old[r],before);assert.equal(at(2),beside(before,at(72+r)));assert.equal(at(64+r),at(2));}
 }
 assert.equal(at(3),1);assert.equal(at(5),course.rides);assert.equal(at(0),1);assert.equal(at(13),1);assert.equal(at(8),(short?180:240+i*25)-course.rides);
 assert.equal(tick(32),0);
}
begin(0,1,1);const first=at(2);assert.equal(at(4),-1);tick(32);assert.equal(at(5),0);assert.equal(at(2),first);
tick(2);assert.equal(at(12),0);tick(2);assert.equal(at(2),first+1,'vacant water cannot be walked across');
tick(32);tick(32);assert.equal(at(5),2);assert.equal(at(9),1);tick(32);assert.equal(at(5),2,'raft cannot consume a dock');
tick(2);assert.equal(at(3),1);assert.equal(at(13),0,'one raft plus parcel is not a delivery');
tick(16);assert.equal(at(10),1);tick(4);assert.equal(at(2),Lift.short.grid.indexOf('K'));tick(32);assert.equal(at(2),first);assert.equal(at(5),0);assert.equal(at(9),0);assert.equal(at(3),0);
for(let i=0;i<421;i++)tick(0);assert.equal(at(0),0);
for(const k of Lift.short.route)tick(k);assert.equal(at(0),1);
begin(7);tick(1);assert.equal(at(0),0);assert.equal(at(2),1,'blocked goal adjacent to spawn until actual delivery');
begin(0,1,0);for(let i=0;i<299;i++)assert.equal(tick(0),0);assert.equal(tick(0),-1);assert.equal(at(0),3);
begin(0,0,0);const rem=at(4);tick(16);tick(32);assert.equal(at(4),rem-2,'restarting from the survey does not add time');
let s=89179;
for(let r=0;r<32;r++){
 begin(r%8,r%4===1?1:0,1);
 for(let j=0;j<490;j++){
  s=(Math.imul(s,1664525)+1013904223)>>>0;const k=[0,1,2,4,8,16,32,32][s>>>29];tick(k);
  assert(at(2)>=0&&at(2)<45);assert(at(12)<at(11));
  const list=Array.from({length:at(11)},(_,i)=>at(i+64));assert.equal(new Set(list).size,list.length);
  if(at(0)===1){assert(at(3));assert(at(9)&(at(9)-1));}
 }
}
const proc=spawnSync(exe,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:12*1024*1024});assert.equal(proc.status,0,proc.stderr);
const rows=proc.stdout.trim().split('\n');assert.equal(rows.length,states.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],states[i],'native/WASM mismatch '+i);
console.log(`9 proven original carried crossings and no walking bypass; ${rows.length} exact native/WASM transitions`);

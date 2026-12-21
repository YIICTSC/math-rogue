import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {lighthouseRoutes} from './fixtures/lantern-circuit-routes.mjs';
const [wasmPath,native]=process.argv.slice(2);
const module=await WebAssembly.compile(await readFile(wasmPath));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:e}=await WebAssembly.instantiate(module);
const inputs=[],states=[];
const row=()=>Array.from({length:31},(_,k)=>e.lantern_get(k));
function go(k,a,b=0){inputs.push([k,a,b].join(' ')); if(k==='B')e.lantern_begin(a,b);else e.lantern_tick(a);states.push(row());}
function act(path){
 let beacons=0;
 for(const [which,node] of path){
  if(which===32){
   const before=row();assert.equal(before[3],node);assert(before[26]>=0&&before[27]>0);
   go('T',32);assert.equal(row()[5],before[5]-before[27],'exact beacon debit');assert((row()[7]^before[7])>0);
   assert.equal(+(!!(row()[7]&1))+(!!(row()[7]&2))+(!!(row()[7]&4)),++beacons);
  }else{
   go('T',which===0?4:which===1?2:8);
   const before=row(),dest=before[20+which],cost=before[23+which];assert.equal(dest,node);assert(before[5]>=cost);
   go('T',16);const after=row();assert.equal(after[3],node);
   const receives=(before[14]&(1<<node))&&!(before[8]&(1<<node));
   assert.equal(after[5],Math.min(12,before[5]-cost+(receives?5:0)));
  }
  for(let j=0;j<31;j++)go('T',0);
 }
}
for(let i=0;i<9;i++){
 go('B',i,i===8?1:0);
 go('T',32);assert.equal(row()[7],0);assert.equal(row()[11],3); // At harbor, dry beacon action.
 act(lighthouseRoutes[i]);assert.equal(row()[0],1);assert(row()[12]>0);
 go('B',i,i===8?1:0);const ticks=row()[6];for(let z=0;z<ticks+5;z++)go('T',0);
 assert.equal(row()[0],3);assert.equal(row()[7],0);assert.equal(row()[6],0);
}
// The same sun station cannot be farmed more than once.
go('B',0,1);go('T',16);assert.equal(row()[3],1);assert.equal(row()[8],2);let afterFirst=row()[5];
go('T',2);go('T',16);assert.equal(row()[3],0);go('T',16);assert.equal(row()[3],1);assert(row()[5]<afterFirst);
go('B',0,1);act(lighthouseRoutes[8].slice(0,3));assert.equal(row()[0],0);assert(row()[7]>0);
for(let z=0;z<750;z++)go('T',0);assert.equal(row()[0],3);assert(row()[7]>0);
const proc=spawnSync(native,[],{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:1024*1024*8});
assert.equal(proc.status,0,proc.stderr);const oracle=proc.stdout.trim().split('\n').map(l=>l.split(' ').map(Number));
assert.deepEqual(oracle,states);
console.log('PASS Lantern Circuit',states.length,'native/WASM exact states, 8 distinct full routes, actual short, exact costs, one-time recharge and true/false timeout');

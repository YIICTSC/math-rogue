import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Sunset,sunsetTravel} from './fixtures/sunset-tesserae-box.mjs';
const [exe,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:{sunset_begin:begin,sunset_tick:tick,sunset_get:at}}=await WebAssembly.instantiate(mod);
const writes=[],frames=[];
const record=(command,result)=>{writes.push(command);frames.push([result,...Array.from({length:100},(_,i)=>at(i))].join(','));return result;};
const start=(r,short=0,host=0)=>{begin(r,short,host);record(`0 ${r} ${short} ${host}`,0);};
const run=k=>record('1 '+k,tick(k));
const cells=()=>Array.from({length:36},(_,i)=>at(16+i)).join('');
// Oracles on arrays, not the kernel: use Manhattan distance over immutable connected sets.
function linked(values,index){
 const target=values[index];if(target==='0')return [];
 const pending=new Set([index]);
 for(const a of pending)for(let b=0;b<36;b++)
  if(values[b]===target&&Math.abs(a%6-b%6)+Math.abs(Math.floor(a/6)-Math.floor(b/6))===1)pending.add(b);
 return [...pending];
}
function options(values){const seen=new Set(),g=[];for(let i=0;i<36;i++){if(seen.has(i))continue;const x=linked(values,i);for(const n of x)seen.add(n);if(x.length>1)g.push(i);}return g;}
function wipe(values,start){
 const cut=new Set(linked(values,start)),cols=Array.from({length:6},(_,x)=>Array.from(values).filter((v,i)=>i%6===x&&v!=='0'&&!cut.has(i)));
 const used=cols.filter(a=>a.length).map(a=>'0'.repeat(6-a.length)+a.join(''));
 while(used.length<6)used.push('000000');
 return Array.from({length:36},(_,i)=>used[i%6][Math.floor(i/6)]).join('');
}
function won(values,memo=new Map()){
 if(!values.includes('1')&&!values.includes('2')&&!values.includes('3')&&!values.includes('4'))return true;
 if(memo.has(values))return memo.get(values);
 const result=options(values).some(i=>won(wipe(values,i),memo));memo.set(values,result);return result;
}
function aim(k){for(const n of sunsetTravel(at(2),k))run(n);assert.equal(at(2),k);}
for(let r=0;r<=8;r++){
 const short=r===8,v=short?Sunset.short:Sunset.full[r];
 assert(won(v.grid),'solvable');assert(!won(wipe(v.grid,v.dead)),'real divergent dead-end');
 start(r,+short,+short);assert.equal(cells(),v.grid);
 for(const target of v.route){
  const before=cells();aim(target);const g=linked(before,target);assert(g.length>1);
  assert.equal(at(3),g.length);for(let i=0;i<36;i++)assert.equal(!!at(64+i),g.includes(i));
  run(16);assert.equal(cells(),wipe(before,target));
 }
 assert.equal(at(0),1);assert.equal(at(5),0);assert.equal(at(9),v.route.length);
 assert.equal(at(8),(short?140:180+r*25)-v.route.length*9);assert.equal(run(16),0);
}
start(0,1,1);assert.equal(at(4),-1);aim(32);assert.equal(at(3),1);run(16);assert.equal(at(9),0);assert.equal(cells(),Sunset.short.grid);
aim(24);run(16);assert.equal(at(5),3);aim(30);run(16);assert.equal(at(0),2);assert.equal(at(5),1);assert.equal(at(8),0);
run(32);assert.equal(at(5),3);assert.equal(at(0),0);assert.equal(at(10),0);
start(0,1,1);for(let i=0;i<400;i++)run(0);assert.equal(at(0),0);
for(const p of Sunset.short.route){aim(p);run(16);}assert.equal(at(0),1);
start(0,1,0);for(let i=0;i<299;i++)assert.equal(run(0),0);assert.equal(run(0),-1);assert.equal(at(0),3);
start(7,0,1);assert.equal(at(4),2700);for(let i=0;i<2699;i++)run(0);assert.equal(run(0),-1);
let state=8144;
for(let r=0;r<30;r++){
 start(r%8,r%3===0?1:0,1);
 for(let t=0;t<490;t++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  const n=[0,0,1,2,4,8,16,32][state>>>29],before=cells(),atBefore=at(2),runBefore=at(0);
  run(n);
  if(n===16&&runBefore===0&&at(0)!==3){
   const g=linked(before,atBefore);
   assert.equal(cells(),g.length>1?wipe(before,atBefore):before);
  }
  assert.equal(at(5),cells().split('').filter(v=>v!=='0').length);
 }
}
const processResult=spawnSync(exe,[],{input:writes.join('\n')+'\n',utf8:true,encoding:'utf8',maxBuffer:12*1024*1024});
assert.equal(processResult.status,0,String(processResult.stderr));const actual=processResult.stdout.trim().split('\n');
assert.equal(actual.length,frames.length);for(let i=0;i<frames.length;i++)assert.equal(actual[i],frames[i],'exact native/WASM mismatch '+i);
console.log(`9 original solvable boxes, 9 real branch mistakes; ${frames.length} native/WASM exact steps`);

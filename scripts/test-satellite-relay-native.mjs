import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {relayRoute} from './fixtures/satellite-relay-route.mjs';
const [exe,wasm,up]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=(await WebAssembly.instantiate(mod)).exports;
const cmd=[],log=[];
const get=i=>w.rl_get(i);
function emit(order,a=0,b=0){
 cmd.push([order,a,b].join(' '));
 if(order==='S')w.rl_begin(a,b);else if(order==='T')w.rl_tick(a);else if(order==='C')w.rl_cancel();
 const v=Array.from({length:24},(_,i)=>get(i));log.push(order==='M'?String(w.rl_object(a,b)):v.join(','));
 return v;
}
const press=b=>{emit('T',b);emit('T',0);};
const geometry=()=>[0,1].map(i=>[0,1,2].map(j=>{emit('M',i,j);return w.rl_object(i,j);}));
const left=Math.abs;
emit('S',0,1);
assert.deepEqual([get(4),get(5),get(6),get(7)],[-8,0,8,0]);
const next=emit('T',32);assert.equal(next[8],1);assert.deepEqual(next.slice(4,8),[-7,-1,7,1]);
emit('T',32);assert.equal(get(8),1);assert.deepEqual([get(4),get(5),get(6),get(7)],[-6,-2,6,2]);
emit('T',0);press(32);assert.equal(get(8),2);press(32);assert.equal(get(8),0);
press(16);assert.equal(get(10),0);assert.equal(get(13),1);
for(let i=0;i<8;i++)emit('T',1);assert.equal(get(2),10,'screen left boundary');

const signatures=new Set();
for(const trial of [0,1])for(let s=0;s<(trial?1:8);s++){
 emit('S',s,trial);const debris=geometry(),course=[];
 const count=get(11);let prior=0;
 for(let done=0;done<count;done++){
  const [gx,gy,form]=[get(15),get(16),get(17)];course.push([gx,gy,form]);
  const path=relayRoute(get(2),get(3),gx,gy,debris);
  for(const [mask,ticks] of path)for(let i=0;i<ticks;i++)emit('T',mask);
  emit('T',0);assert(left(get(2)-gx)<=2&&left(get(3)-gy)<=2);
  while(get(8)!==form)press(32);
  for(let i=0;i<20;i++)emit('T',0);
  assert.equal(get(9),7);assert.equal(get(10),done,'alignment without A cannot advance');
  press(16);assert.equal(get(10),done+1);
  assert(get(12)>prior);prior=get(12);
 }
 assert.equal(get(0),1);assert.equal(get(10),count);
 const tag=JSON.stringify([debris,course]);assert(!signatures.has(tag));signatures.add(tag);
 const end=Array.from({length:24},(_,i)=>get(i));assert.deepEqual(end,emit('T',1),'already linked does not score twice');
}
emit('S',0,1);
for(let i=0;i<750;i++){
 const edge=(i%75===30?16:i%72===26?32:0);emit('T',edge);
}
assert.equal(get(0),2);assert.equal(get(1),750);assert.equal(get(10),0);assert.equal(get(12),0);assert(get(13)>0);assert(get(14)>0);
for(let i=0,x=701;i<4900;i++){
 if(i%192===0)emit('S',i%9,i%3===0?1:0);
 x=(Math.imul(x,1664525)+1013904223)>>>0;emit('T',x>>>26);if(i%114===11)emit('C');
}
const proc=spawnSync(exe,[],{input:cmd.join('\n')+'\n',encoding:'utf8',maxBuffer:16*1024*1024});
assert.equal(proc.status,0,proc.stderr);assert.deepEqual(proc.stdout.trimEnd().split('\n'),log);
const p='public/arcade/satellite-relay/';
assert.deepEqual(await readFile(p+'COPYING.txt'),await readFile(up+'/LICENSE'));
const note=await readFile(p+'SOURCE.txt','utf8');
for(const t of ['Freezing Snail','a319c779f01b9c8dd4e95d70e3eb47a4fa92e890','L50-L68','L202-L205','No original ROM'])assert(note.includes(t));
console.log('PASS Satellite Relay Workshop '+log.length+' exact native/WASM outputs; eight distinct complete routes + trial; interpolation/wrap/manual linking/declined idle/cap');

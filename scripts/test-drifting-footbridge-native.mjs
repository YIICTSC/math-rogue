import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fields,vector,beginBridge,stepBridge,planBridge,L,R,U,D,A,B} from './fixtures/drifting-footbridge-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const e=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const lines=[],expected=[];let s,checks=0;
function compare(){const a=fields.map((_,i)=>e.bridge_get(i));assert.deepEqual(a,vector(s),'whole-state WASM + JS reference at '+checks);expected.push(vector(s).join(','));checks++;}
function begin(t,st,v){s=beginBridge(t,st,v);e.bridge_begin(t,st,v);lines.push('b '+[t,st,v].join(' '));compare();}
function tick(mask=0,n=1,cut=0){for(let i=0;i<n;i++){stepBridge(s,mask,cut);e.bridge_tick(mask,cut);lines.push('t '+mask+' '+cut);compare();}}
function run(kind){const p=planBridge(s,kind);for(const k of p.events)tick(k);assert.deepEqual(s,p.s);return p;}
const short=new Set(),full=new Set();
for(let t of [0,1])for(let i=0;i<8;i++){
 begin(t,t?0:i,i);const identity=[s.p0,s.p1,s.p2,s.v0,s.v1,s.v2,s.w0,s.w1,s.w2,s.maxlife,s.padl,s.frontspeed].join(':');
 (t?short:full).add(identity);const p=run('win');assert.equal(s.phase,1);assert.equal(s.marks,3);assert.equal(s.markcount,2);assert.equal(s.opposite,2);assert.equal(s.banks,2);assert.equal(s.buffer,0);assert(s.carried>0&&s.used===2&&s.cleared===2&&s.ignored>=4&&s.buffered>=4&&s.hops===8&&s.landings===8);
 assert(p.states.some(z=>z.hop&&z.buffer&&z.hops===1));assert(p.states.some(z=>z.attach===0&&z.travel>=32));assert(p.states.some(z=>z.attach===1&&z.armed&&z.life<z.maxlife&&z.occupied>0));assert(p.states.some(z=>z.section===1&&z.banks===1&&!z.active&&z.marks===1&&!z.phase));
 assert(p.states.filter(z=>z.attach>=0).every(z=>z.x===z['p'+z.attach]+z.offset));assert(p.states.filter(z=>z.markcount===2&&!z.phase).every(z=>z.score===0));const done=vector(s);tick(16,20);assert.deepEqual(vector(s),done);
 for(const k of ['missing','scroll','skipmark','sink','sinklanding','idle']){
  begin(t,t?0:i,i);const r=run(k);if(k==='idle'){assert.equal(s.qual,0);assert.equal(s.active,0);assert.equal(s.phase,0);assert.equal(s.carried,0);continue;}
  assert.equal(s.phase,2);assert.equal(s.score,0);
  if(k==='missing'){assert.equal(s.reason,1);assert.equal(s.missed,1);assert(Math.abs(s.x-s.p0)>s.w0);}
  if(k==='scroll'){assert.equal(s.reason,3);assert(s.front>=s.y);assert(s.carried>0&&s.sinks===0);}
  if(k==='skipmark'){assert.equal(s.markcount,0);assert.equal(s.reason,5);assert.equal(s.opposite,0);}
  if(k==='sink'){assert.equal(s.sinks,1);assert.equal(s.sinklanding,0);assert(s.occupied>=s.maxlife-2);}
  if(k==='sinklanding'){assert.equal(s.sinks,1);assert.equal(s.sinklanding,1);assert(Math.abs(s.x-s.p1)<=s.w1);assert(r.states.some(z=>z.sunk&&z.hop>0&&!z.phase));}
 }
 // A genuine safe first bank wait, then a real partial, then a physical second section.
 begin(t,t?0:i,i);tick(0,2700);assert.equal(s.qual,0);assert.equal(s.activeticks,0);run('win');assert.equal(s.phase,1);assert(s.age>2700);
 begin(t,t?0:i,i);run('middle');assert.equal(s.phase,0);assert.equal(s.marks,1);run('skipmark');assert.equal(s.phase,2);assert.equal(s.reason,5);assert.equal(s.marks,1);assert.equal(s.banks,1);
 begin(t,t?0:i,i);run('late');assert.equal(s.phase,1);assert(s.age>2700&&s.age-s.activeticks>=2700);assert.equal(s.markcount,2);
 begin(t,t?0:i,i);run('partial');const before={...s};assert.equal(before.attach,1);assert.equal(before.markcount,1);run('resume');assert.equal(s.phase,1);assert.equal(s.markcount,2);
 begin(t,t?0:i,i);tick(0,1800);tick(0,1,1);assert.equal(s.phase,3);assert.equal(s.reason,6);assert.equal(s.qual,0);
 begin(t,t?0:i,i);tick(U,5);assert(s.hop>0);assert.equal(s.hops,1);tick(U,14);assert.equal(s.hops,1);assert.equal(s.attach,0);assert.equal(s.buffer,0);
 let rng=123+i+t*99;
 for(let q=0;q<800;q++){if(s.phase)begin(t,t?0:i,i);rng=(Math.imul(1664525,rng)+1013904223)>>>0;tick((rng>>>26)&63);}
}
assert.equal(short.size,8);assert.equal(full.size,8);
const result=spawnSync(native,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:192*1024*1024});assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trim().split('\n'),expected);
console.log('PASS independent JS/native/WASM drift model '+checks+' transitions × '+fields.length+' fields');
console.log('PASS 8+8 distinct trajectories; real carried world-x and opposite landing; one hop buffer/cancel/use; early A and no-drift rejection; actual occupied sink and post-sink overlapping landing loss; missing support and scroll overtake natural losses; both safe-pad late paths, active restore, exact host cut.');

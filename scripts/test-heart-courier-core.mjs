import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {snapshot,pilot} from './fixtures/heart-courier-driver.mjs';
import {reference} from './fixtures/heart-courier-reference.mjs';
const native=process.argv[2],wasm=process.argv[3]??'public/arcade/love-rush-heart-courier/core.wasm';
assert(native,'native trace executable required');
const module=new WebAssembly.Module(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module,{}).exports,ref=reference(),cmd=[],received=[];
let prior=0;
function state(){
 const v=Array.from({length:71},(_,i)=>c.heart_get(i));assert.deepEqual(v,Array.from({length:71},(_,i)=>ref.heart_get(i)));
 received.push(v.join(' '));return snapshot(c);
}
function begin(stage=0,quick=1,external=1){c.heart_begin(stage,quick,external);ref.heart_begin(stage,quick,external);cmd.push('0 '+stage+' '+quick+' '+external);prior=0;return state();}
function step(k=0){const a=c.heart_tick(k),b=ref.heart_tick(k);assert.equal(a,b);cmd.push('1 '+k);prior=k;return state();}
function move(k){return step(k===prior&&k!==16?0:k);}
function solve(limit=16000,delayCloudUntil=0){
 let s=snapshot(c);
 while(!s.phase&&limit--)s=move(pilot(s,{delayCloudUntil}));
 assert.equal(s.phase,1,JSON.stringify(s));assert(s.hearts>=s.quota&&s.clouds>=s.needCloud);
 return s;
}
for(let i=0;i<8;i++){
 const start=begin(i,0);const done=solve();
 assert(done.hearts>=16&&done.shields>=5&&done.speed>start.speed&&done.fuels>0&&done.boosts>0);
 assert.equal(done.bad,0);assert.equal(done.points,done.hearts*5+done.clouds*10);
}
begin();let s=solve();assert.equal(s.hearts,3);assert.equal(s.clouds,1);assert.equal(s.points,25);
begin();s=solve(12000,1300);assert(s.age>1300,'untimed late win consumes real fuel but no artificial deadline');assert.equal(s.left,-1);
begin(0,0,1);const pa=step(32);assert.equal(pa.paused,1);for(let i=0;i<100;i++)step(0);assert.equal(snapshot(c).age,pa.age);assert.equal(step(32).paused,0);
begin(0,1,0);for(let i=0;i<720;i++){s=move(pilot(snapshot(c),{delayCloudUntil:10000}));if(s.phase)break;}
assert.equal(s.phase,3);assert.equal(s.left,0);
begin(0,0);for(let i=0;i<2000&&snapshot(c).points<15;i++)move(pilot(snapshot(c),{delayCloudUntil:10000}));
let fired=false;for(let i=0;i<1000&&!fired;i++){
 const t=snapshot(c),py=(28+t.row*8)*4;
 const h=t.drops.find(d=>d.type===1&&d.y<=py-20&&d.y>=py-65&&!t.drops.some(q=>q.type!==0&&q!==d&&q.lane===d.lane&&q.y>d.y&&q.y<py-8));
 if(h&&h.lane===t.lane&&!t.cooldown){move(16);fired=true;}else if(h)move(h.lane<t.lane?1:2);else step(0);
}
assert(fired);const before=snapshot(c).points;for(let i=0;i<11&&snapshot(c).bad===0;i++)step(0);
s=snapshot(c);assert.equal(s.bad,1);assert.equal(s.points,before-10,'wrong pulse actually subtracts ten points');
begin();
for(let i=0;i<4000&&!snapshot(c).phase;i++){const t=snapshot(c),py=(28+t.row*8)*4;const target=t.drops.filter(d=>d.type===2&&d.y<py+10).sort((a,b)=>b.y-a.y)[0];move(!target||target.lane===t.lane?0:target.lane<t.lane?1:2);}
s=snapshot(c);assert.equal(s.phase,2);assert.equal(s.shields,0);assert(s.collisions>=4);
begin();
for(let i=0;i<3600&&!snapshot(c).phase;i++){
 const t=snapshot(c),py=(28+t.row*8)*4;
 const blocked=new Set(t.drops.filter(d=>d.type&&d.y>=py-29&&d.y<=py+20).map(d=>d.lane));
 let k=0;if(blocked.has(t.lane)){
  if(t.lane>0&&!blocked.has(t.lane-1))k=1;else if(t.lane<4&&!blocked.has(t.lane+1))k=2;else k=t.row>0?4:8;
 }move(k);
}
s=snapshot(c);assert.equal(s.phase,2);assert.equal(s.fuel,0);assert.equal(s.hearts,0);assert.equal(s.shields,4);
let rng=41899;
for(let i=0;i<48;i++){
 begin(i%8,i%2,i%3===0?0:1);
 for(let j=0;j<160;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;step((rng>>>12)&63);}
}
const n=spawnSync(native,[],{input:cmd.join('\n')+'\n',encoding:'utf8',maxBuffer:48*1024*1024});
assert.equal(n.status,0,n.stderr);const arr=n.stdout.trimEnd().split('\n');assert.equal(arr.length,received.length);
const first=arr.findIndex((l,i)=>l!==received[i]);assert.equal(first,-1,first<0?'all frames equal':('native divergence '+first+' '+arr[first]+' vs '+received[first]));
console.log('PASS: '+received.length+' × 71 native/WASM/independent-JS fields; nine whole real courses; late win, pause, both deadlines, wrong pulse penalty, cloud and battery defeats, shield recovery, supply and speed.');

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {authored,stridePlan,mask} from './fixtures/split-footwork.mjs';
const [native,wasm]=process.argv.slice(2),module=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module).exports,commands=[],results=[];
const g=i=>c.footwork_get(i);
function row(n){results.push([n,...Array.from({length:23},(_,i)=>g(i))].join(' '));}
function begin(stage,trial=0,host=0){c.footwork_begin(stage,trial,host);commands.push('b '+[stage,trial,host].join(' '));row(0);}
function tick(held=0,edge=held){const p=c.footwork_tick(held,edge);commands.push('t '+held+' '+edge);row(p);return p;}
function lane(y){while(g(3)!==y)tick(g(3)>y?4:8);}
function plan(mat, wrongLane=false){
 const path=stridePlan(mat,g(2),g(4));let reserve=g(7);
 lane(wrongLane?(mat[1]+1)%3:mat[1]);
 for(const [i,p] of path.entries()){
  tick(mask(p));
  if(!wrongLane||i!==path.length-1){assert.equal(g(2),p.x);assert.equal(g(4),p.foot);}
  if(i!==path.length-1)assert.equal(g(7),reserve);
  tick();tick();
 }
}
for(const [i,route] of authored.entries()){
 begin(i,+(i===8),1);
 const [,lane,foot]=route[0];
 assert.equal(g(7),2);
 for(const [j,m] of route.entries()){
  assert.equal(g(12),m[0]);assert.equal(g(13),m[1]);assert.equal(g(14),m[2]);assert.equal(g(15),m[3]);
  plan(m);
  assert.equal(g(5),j+1,'actual accepted physical stride and lane');
  assert.ok(g(10)>=100*(j+1));assert.equal(g(7),3,'legitimate mat restores to capped balance');
 }
 assert.equal(g(0),2);
}
begin(0,1,1);plan(authored[8][0],true);assert.equal(g(2),8);assert.equal(g(5),0);assert.equal(g(7),1);assert.equal(g(20),1);
plan(authored[8][0]);assert.equal(g(7),2,'recovers exactly one lost balance on correct mat');assert.equal(g(5),1);
begin(0,1,1);tick(16);for(let i=0;i<24;i++)tick(16,0);assert.equal(g(2),11);assert.equal(g(19),1);assert.equal(g(5),0);
tick(16);tick();tick();tick(48);assert.equal(g(0),3);assert.equal(g(7),0);
for(const host of [0,1]){begin(0,1,host);for(let i=0;i<355;i++)tick();assert.equal(g(0),host?1:4);assert.equal(g(11),host?-1:0);}
let seed=527;
for(let i=0;i<15500;i++){if(i%200===0)begin((i/200|0)%8,+(i%400===0),+(i%600===0));seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)&63,(seed>>>12)&63);}
const proc=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:5e6});
assert.equal(proc.status,0,proc.stderr);assert.equal(proc.stdout.trim(),results.join('\n'));
console.log('Split Footwork: '+results.length+' native/WASM transitions; independent stride route oracle, eight full courts + short, real wrong lane, capped recovery, finite clocks.');

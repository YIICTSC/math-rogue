import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {maps} from './fixtures/cloud-notebook-maps.mjs';
const [exe,wasm]=process.argv.slice(2),bytes=readFileSync(wasm);
const mod=new WebAssembly.Module(bytes),port=new WebAssembly.Instance(mod).exports;
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const tape=[],records=[];
const db=()=>records.push([...Array.from({length:17},(_,i)=>port.cloud_get(i)),...Array.from({length:15},(_,i)=>port.cloud_cell(i))]);
const begin=(k,trial=false)=>{port.cloud_begin(k,+trial);tape.push('0 '+k+' '+Number(trial));db();};
const tick=k=>{const p=port.cloud_tick(k);tape.push('1 '+k+' 0');db();return p;};
const g=i=>port.cloud_get(i);
const tap=k=>{tick(k);tick(0);};
const HOME=5;
function next(p,k){const col=p%5,row=Math.floor(p/5);return k===1&&col?p-1:k===2&&col<4?p+1:k===4&&row?p-5:k===8&&row<2?p+5:-1;}
function cost(ch,k){switch(ch){case '~':return 3;case 'g':return 2;case '>':return k===2?1:3;case '<':return k===1?1:3;default:return 1;}}
function route(map,origin,target){
 const heap=[[0,origin,[]]],best=new Map();
 while(heap.length){
  heap.sort((x,y)=>x[0]-y[0]);const [expense,at,path]=heap.shift();
  if((best.get(at)??Infinity)<=expense)continue;best.set(at,expense);
  if(at===target)return {expense,path};
  for(const k of [1,2,4,8]){const p=next(at,k);if(p<0||map.rows[p]==='#')continue;heap.push([expense+cost(map.rows[p],k),p,[...path,k]]);}
 }
 throw Error('unreachable original survey');
}
function move(map,keys){for(const k of keys){const p=next(g(3),k),old=g(4);tap(k);assert.equal(g(3),p);assert.equal(g(4),old-cost(map.rows[p],k));}}
function finish(stage,trial){
 const area=maps[trial?0:stage+1];begin(stage,trial);assert.equal(g(4),area.cap);
 for (const [j,cloud] of area.clouds.slice(0,trial?2:3).entries()){
  const a=route(area,HOME,cloud),b=route(area,cloud,HOME);
  assert(a.expense+b.expense+1<=area.cap);
  move(area,a.path);assert.equal(port.cloud_cell(cloud)&8,8);tap(16);
  assert.equal(g(6),1);assert.equal(g(7),j,'an unfiled sketch cannot be discovered');
  tap(16);assert.equal(g(6),1,'cannot sketch the same cloud twice');
  move(area,b.path);assert.equal(g(6),1);assert.equal(g(7),j,'arriving at base is not filing');
  tap(16);assert.equal(g(6),0);assert.equal(g(7),j+1);assert.equal(g(4),area.cap);
  assert.equal(port.cloud_cell(cloud)&32,32);
 }
 assert.equal(g(0),1);assert(g(14)>=g(8)*110);
}
for(let k=0;k<8;k++)finish(k,false);
finish(0,true);
begin(0,true);for(let i=0;i<600;i++)tick(0);assert.equal(g(0),2);assert.equal(g(7),0);
begin(0,true);tap(16);assert.equal(g(7),0);tap(2);assert.equal(g(3),5);assert.equal(g(10),3);assert.equal(g(4),16);
for(let i=0;i<3;i++){
 move(maps[0],[4,2]);tap(16);assert.equal(g(6),1);tap(32);assert.equal(g(6),0);assert.equal(g(7),0);
 assert.equal(g(13),i+1);assert.equal(g(3),5);
}
assert.equal(g(0),3);
begin(0,true);for(let i=0;i<100;i++)tick(4);assert.equal(g(3),0);assert.equal(g(7),0);tick(0);
tap(2);tap(16);assert.equal(g(6),1);const planned=Array.from({length:25},(_,i)=>i%2?1:2);
for(const d of planned){tap(d);if(g(13))break;}assert.equal(g(13),1);assert.equal(g(6),0);assert.equal(g(7),0);assert.equal(g(10),6);
let seed=90192133;
for(let j=0;j<9;j++){begin(j-1,j===0);for(let i=0;i<300;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick(seed>>>26);}}
const run=spawnSync(exe,{encoding:'utf8',input:tape.join('\n')+'\n',maxBuffer:10*1024*1024});
assert.equal(run.status,0,run.stderr);const baseline=run.stdout.trim().split('\n');assert.equal(baseline.length,records.length);baseline.forEach((l,i)=>assert.deepEqual(l.trim().split(/ +/).map(Number),records[i],'transition '+i));
console.log('Cloud Notebook independently exact: eight full areas, one trial, all 26 destinations navigated/observed/physically returned/filed, idle/misplay/no false archive');
console.log('Cloud Notebook exact native/Wasm: '+records.length+' transitions; '+bytes.length+' bytes, zero imports');

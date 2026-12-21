import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {bowlCourses,bowlTrial,openMove} from './fixtures/arcane-panel-bowl.mjs';
const [exe,file]=process.argv.slice(2),bytes=await readFile(file);
const mod=new WebAssembly.Module(bytes);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const core=new WebAssembly.Instance(mod).exports;
const queue=[],result=[],g=core.bowl_get;
function record(v){result.push([v,...Array.from({length:41},(_,i)=>g(i))].join(' '));}
function begin(i=0,short=0,host=0){queue.push('b '+[i,short,host].join(' '));core.bowl_begin(i,short,host);record(0);}
function tick(x=0){queue.push('t '+x);const v=core.bowl_tick(x);record(v);return v;}
function idle(n){for(let i=0;i<n;i++)tick();}
function aim(lane,bend,type){while(g(2)!==lane)tick(2);while(g(3)!==bend)tick(g(3)<bend?8:4);if(g(4)!==type)tick(32);}
function shoot(noise=false){
 tick(16);assert.equal(g(13),1);const start=[g(2),g(3),g(4)];let i=0;
 while(g(13)){tick(noise?38:0);assert(i++<35);assert.deepEqual([g(2),g(3),g(4)],start);}
 return g(16);
}
for(const [i,course] of bowlCourses.entries()){
 begin(i);assert.equal(g(17),course.tiles.length);
 for(let j=0;j<course.goal;j++){const flat=g(5),m=openMove(course,flat);aim(m.lane,m.bend,m.type);
  assert.equal(shoot(true),m.i);assert.equal(g(5),flat|(1<<m.i));assert.equal(g(40),j+1);
 }
 assert.equal(g(0),2);assert.equal(g(10),500);assert.equal(g(39),0);
}
for(let lane=0;lane<4;lane++)for(let bend=-1;bend<=1;bend++){
 begin(0,1);aim(lane,bend,1);assert.notEqual(shoot(),4,'all twelve trajectories blocked before front cleanup');assert.equal(g(5),0);
}
begin(0,1);
aim(1,1,1);assert.equal(shoot(),0);assert.equal(g(5),0);assert.equal(g(39),1);
aim(1,1,0);assert.equal(shoot(),0);assert.equal(g(5),1);assert.equal(g(0),1);assert.equal(g(40),1);
aim(1,1,1);assert.equal(shoot(),4);assert.equal(g(5),17);assert.equal(g(0),2);assert.equal(g(10),250);
begin(0,1);aim(0,0,0);for(let i=1;i<=5;i++){assert.equal(shoot(),1);assert.equal(g(39),i);assert.equal(g(5),0);}assert.equal(g(0),3);
begin(0,1);idle(269);assert.equal(g(0),1);idle(1);assert.equal(g(0),4);
begin(0,1,1);idle(440);assert.equal(g(0),1);assert.equal(g(11),-1);
let seed=39305;for(let i=0;i<45;i++){begin(i%8,i%5===0?1:0,i%3===0?1:0);for(let f=0;f<366;f++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)%64);}}
const native=spawnSync(exe,[],{input:queue.join('\n')+'\n',encoding:'utf8',maxBuffer:48*1024*1024});
assert.equal(native.status,0,native.stderr);const lines=native.stdout.trim().split('\n');assert.equal(lines.length,result.length);
for(let i=0;i<result.length;i++)assert.equal(lines[i],result[i],'native/WASM frame '+i);
console.log('Exact native / WASM '+result.length+' transitions; 12 genuine bypass failures; physically reopened gate; all eight courts; frozen flight aiming; miss/retry/deadlines.');

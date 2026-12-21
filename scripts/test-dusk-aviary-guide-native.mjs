import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {authored,sequence} from './fixtures/dusk-aviary-guide.mjs';
const [native,wasm]=process.argv.slice(2),module=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module).exports,commands=[],results=[];
const get=i=>c.aviary_get(i);
function row(n){results.push([n,...Array.from({length:23},(_,i)=>get(i))].join(' '));}
function begin(stage,trial=0,host=0){c.aviary_begin(stage,trial,host);commands.push('b '+[stage,trial,host].join(' '));row(0);}
function tick(edge=0){const p=c.aviary_tick(edge);commands.push('t '+edge);row(p);return p;}
function aim(side,floor){tick(side===0?1:2);while(get(3+side)!==floor)tick(get(3+side)>floor?4:8);}
function reachAge(age){while(get(17)<age&&get(0)===1)tick();}
for(const [i,course] of authored.entries()){
 begin(i,+(i===8),1);
 let score=0;
 for(const [j,p] of course.entries()){
  assert.equal(get(12),j);assert.equal(get(13),p[0]);assert.equal(get(14),p[1]);
  assert.equal(get(15),p[2]);assert.equal(get(16),p[3]);
  const order=sequence(p);
  for(const side of order){
   const before=get(4-side); aim(side,p[side]); assert.equal(get(4-side),before,'independent stable opposite keeper');
   reachAge(p[2+side]-1);tick(16);score+=120;
   if(side===order[0]){assert.equal(get(5),1<<side);assert.equal(get(10),score-120,'one bird is not a pair');}
  }
  assert.equal(get(10),score);
 }
 assert.equal(get(0),2,'both birds in all authored pairs');
}
begin(0,1,1);
aim(0,0);tick(16);assert.equal(get(5),0,'correct perch but early');
aim(0,2);reachAge(41);tick(16);assert.equal(get(5),0,'active but wrong perch');assert.equal(get(22),2);
begin(0,1,1);aim(1,2);reachAge(63);tick(32);assert.equal(get(16),92);tick(32);assert.equal(get(16),92);
reachAge(69);tick(16);assert.equal(get(5),0,'old arrival closed after recall');
reachAge(91);tick(16);assert.equal(get(5),2,'real fresh right arrival at new deadline');
for(const host of [0,1]){
 begin(0,1,host);for(let i=0;i<272;i++)tick();
 assert.equal(get(0),host?1:4);assert.equal(get(5),0);assert.equal(get(11),host?-1:0);
 if(host){for(let i=0;i<50;i++)tick();assert.equal(get(0),3);assert.equal(get(7),3);}
}
let seed=527;
for(let i=0;i<11100;i++){if(i%200===0)begin((i/200|0)%8,+(i%400===0),+(i%600===0));seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)&63);}
const proc=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:5e6});
assert.equal(proc.status,0,proc.stderr);assert.equal(proc.stdout.trim(),results.join('\n'));
console.log('Dusk Aviary Guide: '+results.length+' native/WASM transitions; independent paired arrival oracle, all 8 care routes, recall and both clocks.');

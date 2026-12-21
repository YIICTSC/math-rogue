import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {authored,travel} from './fixtures/sunpatch-nap-nook.mjs';
const [native,wasm]=process.argv.slice(2),module=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module).exports,commands=[],results=[],g=i=>c.nook_get(i);
function row(n){results.push([n,...Array.from({length:23},(_,i)=>g(i))].join(' '));}
function begin(stage,trial=0,host=0){c.nook_begin(stage,trial,host);commands.push('b '+[stage,trial,host].join(' '));row(0);}
function tick(edge=0){const p=c.nook_tick(edge);commands.push('t '+edge);row(p);return p;}
function move(to){for(const p of travel(g(2),to,g(15))){tick(p.mask);assert.equal(g(2),p.at);}}
for(const [i,r] of authored.entries()){
 begin(i,+(i===8),1);
 assert.equal(g(2),r.seat);assert.equal(g(3),r.seat);assert.equal(g(15),r.walls.reduce((m,x)=>m|(1<<x),0));
 assert.deepEqual([g(12),g(13),g(14)],r.stations);
 assert.equal(g(7),r.patience);
 for(const [idx,need] of r.needs.entries()){
  assert.equal(g(4),-1,'the active need is hidden until listening');
  move(r.seat);tick(32);assert.equal(g(4),need);assert.equal(g(16),1);
  tick(32);assert.equal(g(16),1,'silently ignore duplicate listen');
  move(r.stations[need]);tick(16);
  assert.equal(g(5),idx+1,'genuine occupied marker and active cue');
  assert.equal(g(10),125*(idx+1));assert.equal(g(7),r.patience);
 }
 assert.equal(g(0),2);
}
const r=authored[8];begin(0,1,1);
move(r.stations[r.needs[0]]);tick(32);assert.equal(g(18),1);assert.equal(g(4),-1,'cannot listen from the station');
tick(16);assert.equal(g(5),0);assert.equal(g(7),2,'even the correct station fails when not listened');
move(r.seat);tick(32);move(r.stations[0]);tick(16);assert.equal(g(7),1);assert.equal(g(5),0);
move(r.stations[1]);tick(16);assert.equal(g(5),1);assert.equal(g(10),100);assert.equal(g(4),-1);
tick(16);assert.equal(g(0),3);assert.equal(g(7),0,'next care requires a fresh visit and listen');
for(const host of [0,1]){begin(0,1,host);for(let i=0;i<355;i++)tick();assert.equal(g(0),host?1:4);assert.equal(g(11),host?-1:0);}
let seed=137;
for(let i=0;i<15000;i++){if(i%200===0)begin((i/200|0)%8,+(i%400===0),+(i%600===0));seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)&63);}
const proc=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:5e6});
assert.equal(proc.status,0,proc.stderr);assert.equal(proc.stdout.trim(),results.join('\n'));
console.log('Sunpatch Nap Nook: '+results.length+' native/WASM transitions; original room graph oracle, eight rooms plus short, fresh listens, physical stations, no blind progress, both clocks.');

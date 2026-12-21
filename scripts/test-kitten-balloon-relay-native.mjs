import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {authored,optimum,toward} from './fixtures/kitten-balloon-relay.mjs';
const [native,wasm]=process.argv.slice(2),module=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module).exports,commands=[],results=[];
const get=i=>c.balloon_get(i);
function row(n){results.push([n,...Array.from({length:22},(_,i)=>get(i))].join(' '));}
function begin(stage,trial=0,host=0){c.balloon_begin(stage,trial,host);commands.push('b '+[stage,trial,host].join(' '));row(0);}
function tick(mask=0){const p=c.balloon_tick(mask);commands.push('t '+mask);row(p);return p;}
for(let stage=0;stage<authored.length;stage++){
 const trial=+(stage===8),course=authored[stage];begin(stage,trial,1);
 for(let i=0;i<course.length;i++){
  const [start,hoop,high]=course[i],pick=optimum(start,hoop,high);
  assert.equal(get(2),64);assert.equal(get(3),8*start);assert.equal(get(13),hoop);assert.equal(get(15),high);
  assert.ok(pick.gap<=get(19)*8, 'authored hoop reachable by contact offset');
  let frames=0;
  while(get(5)===i&&frames++<108)tick(toward(get(2),pick.player)|(high?16:32));
  assert.equal(get(5),i+1,'authored course '+stage+' hoop '+i);
  assert.equal(get(18),i+1);assert.equal(get(7),0);assert.ok(get(10)>=100*(i+1));
 }
 assert.equal(get(0),2,'all hoops, real geometry, stage '+stage);
}
begin(0,1,1);
for(let i=0;i<200&&get(0)===1;i++)tick();
assert.equal(get(0),3);assert.equal(get(18),0);assert.equal(get(10),0);
begin(0,1,1);
for(let i=0;i<73;i++)tick(toward(get(2),65)|16);
assert.ok(get(18)>0,'wrong power did make an actual high rebound');assert.equal(get(5),0);
begin(0,1,1);
for(let i=0;i<73;i++)tick(toward(get(2),50)|32);
assert.ok(get(18)>0,'wrong side did make an actual soft rebound');assert.equal(get(5),0);
for(const host of [0,1]){
 begin(0,1,host);
 // Stay under the same authored balloon and rebound straight up forever: no hoop while testing time.
 for(let i=0;i<720;i++)tick(toward(get(2),56)|32);
 assert.equal(get(0),host?1:4);assert.equal(get(5),0);assert.equal(get(11),host?-1:0);
}
let seed=539;
for(let i=0;i<11500;i++){if(i%120===0)begin((i/120|0)%8,+(i%240===0),+(i%360===0));seed=(Math.imul(seed,1664525)+1013904223)>>>0;tick((seed>>>24)&51);}
const proc=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:5e6});
assert.equal(proc.status,0,proc.stderr);assert.equal(proc.stdout.trim(),results.join('\n'));
console.log('Kitten Balloon Relay: '+results.length+' native/WASM transitions; independent geometry, 8 courts, two-hoop short, real misses/angle/height/time all verified.');

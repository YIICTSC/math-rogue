import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const [native,wasm,upstream]=process.argv.slice(2);
assert(native&&wasm,'provide native executable and portable asset');
const module=new WebAssembly.Module(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(module),[]);
const k=new WebAssembly.Instance(module).exports,g=n=>k.sk_get(n),all=(n,q)=>Array.from({length:n},(_,i)=>q(i));
const rows=[],commands=[];
function cmd(c,a,b=0){
 commands.push([c,a,b].join(' '));if(c==='r')k.sk_start(a,b);else k.sk_step(a);
 rows.push(all(17,g).join(',')+',');
}
const ticks=(n,input=0)=>{for(let i=0;i<n;i++)cmd('t',input);};
cmd('r',0,1);assert.equal(g(4),150);assert.equal(g(5),150);assert.equal(g(6),18);
ticks(1,1);assert.equal(g(4),146);assert.equal(g(11),-1);
ticks(1,2);assert.equal(g(4),150);assert.equal(g(11),1);
ticks(99,1);assert.equal(g(4),14,'left bound');
cmd('r',0,1);ticks(99,2);assert.equal(g(4),286,'right bound');
cmd('r',0,1);ticks(39);assert.equal(g(6),57);assert.equal(g(12),1,'first pole collision on the source check window');
ticks(7);assert.equal(g(7),-1);assert.equal(g(13),-1);assert.equal(g(14),1);
cmd('r',0,1);ticks(6,2);assert.equal(g(4),174);
ticks(32);assert.equal(g(6),56);assert.equal(g(8),0);
ticks(6);assert.equal(g(8),6);assert.equal(g(7),0);
ticks(1);assert.equal(g(8),7);assert.equal(g(7),0,'points awarded only on the next exact tick');
ticks(1);assert.equal(g(7),1);assert.equal(g(9),1);assert.equal(g(10),1);assert.equal(g(5),122);
ticks(7,1);ticks(39);assert.equal(g(9),2);
ticks(13,2);ticks(33);assert.equal(g(9),3);assert.equal(g(2),1);assert.equal(g(3),138);
ticks(40,1);assert.equal(g(3),138,'trial freezes after 3 actual gates');
let summarized=[];
for(let stage=0;stage<6;stage++){
 const p=all(12,i=>k.sk_gate(stage,i));
 assert(p.every((v,i)=>v>=50&&v<=218&&Math.abs(v-p[(i+1)%12])<=117),'authored gate pair reachable');
 cmd('r',stage,0);
 for(let i=0;i<4800;i++){
  const desired=g(5)+24,dx=desired-g(4);
  ticks(1,dx>2?2:dx< -2?1:0);
 }
 assert.equal(g(2),1);assert.equal(g(3),4800);assert.equal(g(7),99,'positive signed scoring clamp after authentic points');
 assert.equal(g(9),104);assert.equal(g(10),104);
 summarized.push({course:stage+1,frames:g(3),passes:g(9)});
}
cmd('r',0,0);ticks(4800,1);assert.equal(g(2),1);assert.equal(g(7),-99);assert.equal(g(9),0);
let prng=4022;
for(let i=0;i<24;i++){
 cmd('r',i%6,i&1);
 for(let n=0;n<160;n++){
  prng=(Math.imul(prng,1664525)+1013904223)>>>0;ticks(1,(prng>>>28)&3);
  assert(g(4)>=14&&g(4)<=286);assert(g(7)>=-99&&g(7)<=99);
 }
}
const p=spawnSync(native,{encoding:'utf8',input:commands.join('\n')+'\n',timeout:30000,maxBuffer:14000000});
assert.equal(p.status,0,p.stderr);const actual=p.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],rows[i],commands[i]+' at '+i);
if(upstream){
 const meta=JSON.parse(readFileSync('vendor/ardu-skiing/UPSTREAM.json','utf8'));
 const original=readFileSync(join(upstream,meta.source.path),'utf8').split('\n');
 for(const [path,[first,last]] of Object.entries(meta.source.excerpts))
  assert.equal(readFileSync('vendor/ardu-skiing/'+path,'utf8'),original.slice(first-1,last).join('\n')+'\n');
 console.log('PASS original steering, gate checking and score excerpts are byte-exact');
}
console.log(`PASS six two-minute runs, actual three-gate Rush, scoring/clamps/pole feedback; ${rows.length} native/WASM snapshots`);
console.log(JSON.stringify(summarized));

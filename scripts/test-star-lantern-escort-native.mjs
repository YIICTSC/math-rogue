import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const [exe,asset]=process.argv.slice(2);
const bytes=await readFile(asset),module=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:w}=await WebAssembly.instantiate(module);
const N=84, W=14, path=[], observed=[];
const sample=()=>Array.from({length:44},(_,i)=>w.escort_get(i)).concat(Array.from({length:N},(_,i)=>w.escort_get(100+i)));
const b=(stage=0,trial=1,host=1)=>{path.push('B '+[stage,trial,host].join(' '));w.escort_begin(stage,trial,host);observed.push(sample().join(','));};
const s=(keys=0,edge=0)=>{path.push('S '+edge+' '+keys);w.escort_tick(edge,keys);observed.push(sample().join(','));};
const f=i=>w.escort_get(i);
const read=()=>sample();
const tile=p=>String.fromCharCode(f(100+p));
const pos=(x,y)=>x+W*y;
const left=1,right=2,up=4,down=8,dash=16,wait=32;
function next(p,k){return k===left?p-1:k===right?p+1:k===up?p-W:p+W;}
function drive(k,run=false){
 const prior=f(2),dest=next(prior,k);assert.notEqual(tile(dest),'#','destination not a wall');
 for(let i=0;i<13&&f(2)===prior&&f(0)===1;i++)s(k|(run?dash:0),i===0?k:0);
 assert.equal(f(2),dest,'actual one discrete step');s(0);
}
function gather(t=10){for(let i=0;i<t&&f(0)===1;i++)s(wait,i?0:wait);}
function pathTo(target,settle=true){
 const start=f(2), todo=[start],ways=new Map([[start,[]]]);
 for(const p of todo)for(const k of [right,down,left,up]){
  const q=next(p,k);if(q<0||q>=N||tile(q)==='#'||ways.has(q))continue;todo.push(q);ways.set(q,[...ways.get(p),k]);
 }
 assert(ways.has(target),'connected board: '+target);
 for(const k of ways.get(target)){if(f(0)!==1)return;drive(k);if(settle&&f(0)===1)gather();}
}
function beginTwo(slow=false){pathTo(pos(3,2),slow);assert.equal(f(6),1);assert.equal(f(7),1);if(slow)gather();}
b();
const start=read();
beginTwo();
assert.equal(f(32),pos(3,2));
drive(down);
assert.equal(f(2),pos(3,3));assert.equal(f(32),pos(3,2),'the follower physically lags one step instead of teleporting');
pathTo(pos(7,4));assert.equal(f(6),3);assert.equal(f(7),2);assert.equal(f(0),1,'contact with everyone does not win');
pathTo(pos(9,1));assert.equal(f(0),1);assert.equal(tile(f(2)),'G');assert(f(14)<2,'first step on mat cannot skip the tail');
drive(right);gather();assert.equal(f(0),1);assert.equal(f(14),1,'the last mascot is still physically outside');
drive(right);gather(28);assert.equal(f(0),2);assert.equal(f(14),2);assert(f(11)>0);
const plainWin=f(11);
b();
beginTwo();
for(let n=1;n<=3;n++){
 drive(right,true);drive(right,true);
 assert.equal(f(8),n,'each actual gust detaches the animated tail');
 assert.equal(f(33),2);assert.equal(f(7),0);
 if(n<3){assert.equal(f(0),1);pathTo(f(32));assert.equal(f(33),1);assert.equal(f(7),1);}
}
assert.equal(f(0),3);assert.equal(f(11),0);assert(f(4)<0);
b();for(let i=0;i<3300;i++)s();assert.equal(f(0),1);assert.equal(f(3),3300);assert.equal(f(4),-1);
pathTo(pos(3,2));pathTo(pos(7,4));pathTo(pos(9,1));drive(right);drive(right);gather(40);
assert.equal(f(0),2);assert.equal(f(11),plainWin,'late untimed route is still a real qualified clear');
b(0,1,0);for(let i=0;i<=1080;i++)s();assert.equal(f(0),4);assert.equal(f(11),0);
b(0,0,1);assert(f(4)>0,'full archive uses its independent local time');s(left);assert.equal(f(2),start[2],'walls are solid');
for(let stage=0;stage<8;stage++){
 b(stage,0,0);const n=f(5),original=[];
 for(let i=0;i<n;i++)original.push(f(32+i*4));
 for(const p of original)pathTo(p);
 assert.equal(f(6),(1<<n)-1,'every actual contact in full route '+(stage+1));
 pathTo(pos(9,1));if(f(0)===1)pathTo(pos(12,1));
 if(f(0)===1&&n===3)pathTo(pos(12,2));
 if(f(0)===1)gather(40);
 assert.equal(f(0),2,'clears original route '+(stage+1));
 assert.equal(f(14),n);assert.equal(f(8),0);assert(f(11)>=plainWin);
}
let rnd=17;
for(let route=0;route<8;route++){
 b(route,0,route%2);
 for(let i=0;i<1380;i++){
  rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;
  const k=[0,left,right,up,down,left|dash,right|dash,wait][rnd>>>29];
  s(k,i%4===0?k:0);
 }
}
const p=spawnSync(exe,{input:path.join('\n')+'\n',encoding:'utf8',maxBuffer:32e6});
assert.equal(p.status,0,p.stderr);assert.deepEqual(p.stdout.trimEnd().split('\n'),observed);
console.log('Star Lantern Escort WASM/native exact: '+observed.length+' state transitions; all 8 original routes, real follower position/lag/occupancy, lost/found, Jikkuri and ordinary timer; '+bytes.length+' bytes, zero imports.');

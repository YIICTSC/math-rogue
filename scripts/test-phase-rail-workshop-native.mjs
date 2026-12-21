import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const [native,path,licensePath,poittoPath]=process.argv.slice(2);
const core=await readFile(path),mod=new WebAssembly.Module(core);
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
assert.equal(await readFile(licensePath,'utf8'),await readFile('public/arcade/phase-rail-workshop/COPYING.txt','utf8'));
const src=(await readFile(poittoPath,'utf8')).split('\n');
assert.match(src[49],/modes\[group - '0'\] = !modes\[group - '0'\]/);
assert.match(src[51],/group == group/);assert.match(src[52],/->collide = modes\[/);
const w=new WebAssembly.Instance(mod,{}).exports,log=[],frames=[];const n=k=>w.pc_get(k);
const c=(op,...a)=>{log.push([op,...a].join(' '));if(op==='s')w.pc_start(...a);else if(op==='t')w.pc_tick(a[0]);else w.pc_cancel();frames.push(Array.from({length:31},(_,i)=>n(i)).join(','));};
const t=(x,count=1)=>{for(let i=0;i<count;i++)c('t',x);};
const go=x=>{for(let i=0;i<220&&n(2)<x*8;i++)t(2);assert(n(2)>=x*8,'walk '+x+' '+frames.at(-1));t(0);};
const grounded=()=>{for(let i=0;i<32&&!n(26);i++)t(0);assert(n(26));};
const flip=who=>{go(n(24+who));grounded();assert.equal(n(28),who);const old=n(4);t(32);t(0);assert.equal(n(4),old^(1<<who));};
const transition=which=>{const end=n(which?20:18),from=n(which?22:21),to=n(which?23:22);go(end-7);
 if(to<from){t(18,2);t(0);go(end+3);}else go(end+3);
 grounded();
};
const rep=native=>{const rows=new Set();
for(const trial of [1,0])for(let i=0;i<(trial?1:8);i++){
 c('s',i,trial);rows.add(Array.from({length:9},(_,j)=>n(17+j)).join('/'));
 t(0);flip(0);go(n(17)+8);assert.equal(n(5),1);transition(0);
 flip(1);go(n(19)+8);assert.equal(n(5),3);transition(1);go(122);
 assert.equal(n(0),1);assert.equal(n(7),0);assert(n(12)>=140);assert(n(8)>0);
}
assert.equal(rows.size,9);
c('s',0,1);t(32);t(0);assert.equal(n(10),1);assert.equal(n(4),0);
flip(0);t(32);t(0);assert.equal(n(4),0);assert.equal(n(5),0,'toggling on and off without traversal never qualifies');
c('s',0,0);t(0);c('r');const beforeRefocus=n(2);t(2);assert(n(2)>beforeRefocus,'a fresh direction after refocus is effective');
c('s',0,1);t(0);flip(0);t(0,730);assert.equal(n(0),3);assert.equal(n(5),0);
c('s',0,1);t(0);for(let i=0;i<3;i++){t(0);for(let j=0;j<130&&n(7)<=i;j++)t(2);assert.equal(n(7),i+1);if(i<2){assert.equal(n(29),1);t(2,8);assert.equal(n(2),32,'holding right through a fall does not run off again');}}
assert.equal(n(0),2);assert.equal(n(5),0);
for(let i=0;i<8;i++){c('s',i,0);let seed=i+51;for(let j=0;j<656;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;if(j%58===0)c('r');else t((seed>>>25)&63);}}
};
rep(native);
const out=spawnSync(native,{input:log.join('\n')+'\n',encoding:'utf8',maxBuffer:5*1024*1024});
assert.equal(out.status,0,out.stderr);assert.deepEqual(out.stdout.trimEnd().split('\n'),frames);
console.log(JSON.stringify({rooms:9,frames:frames.length,bytes:core.length,imports:0}));

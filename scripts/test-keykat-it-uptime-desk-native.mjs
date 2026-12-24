import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [wasm,native]=process.argv.slice(2);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm));
const g=e.uptime_get,commands=[],trace=[];
const states=()=>Array.from({length:g(5)},(_,i)=>g(32+i));
let ages=0,booted=0,failed=0;
function op(type,a=0,b=0,c=0){
 const before=g(1),phase=g(0),prior=g(10),faults=g(20),ret=type===0?(e.uptime_begin(a,b,c),0):type===1?e.uptime_tick(a):(e.uptime_end(),0);
 commands.push([type,a,b,c].join(' '));
 const v=Array.from({length:56},(_,i)=>g(i));trace.push([ret,...v].join(' '));
 const n=g(5),s=states();
 if(type===0){
  assert.equal(g(1),0);assert.equal(g(10),0);assert.equal(g(22),0);assert.equal(g(20),0);assert.equal(g(21),0);
  ages=0;
 }else if(type===1&&!phase){
  assert.equal(g(1),before+1);ages+=g(6);assert.equal(g(21),ages);
  assert.equal(g(15),Math.floor(100*ages/(n*g(1))));
  assert(g(10)-prior>=0);booted+=g(10)-prior;failed+=g(20)-faults;
 }else{assert.equal(g(1),before);}
 assert(n===8||n===12);for(let i=0;i<4;i++)assert.equal(g(6+i),s.filter(x=>x===i).length);
 assert.equal(g(22),g(23).toString(2).replace(/0/g,'').length);
 assert(g(22)<=g(10));assert(g(4)>=0&&g(4)<n);
 assert(s.every(x=>x>=0&&x<=3));assert.equal(g(25),-1);
 assert.equal(g(0)===2,g(6)*4<n);
 if(g(0)===1){assert(g(22)>=g(11));assert(g(1)>=g(12));}
 return ret;
}
const tick=(k=0)=>op(1,k);
function move(target){
 while(g(4)%4!==target%4)tick(g(4)%4>target%4?1:2);
 while(g(4)>>2!==target>>2)tick(g(4)>>2>target>>2?4:8);
 assert.equal(g(4),target);
}
function restore(target){
 move(target);assert.equal(g(32+target),1);const prior=g(10),unique=g(22),had=(g(23)&1<<target)!==0;
 tick(32);assert.equal(g(32+target),1,'cannot skip OFF');
 tick(16);assert.equal(g(32+target),2);assert.equal(g(10),prior);
 tick(16);assert.equal(g(32+target),2,'OFF is not ON');
 tick(32);assert.equal(g(32+target),3);assert.equal(g(44+target),11);assert.equal(g(10),prior);
 for(let i=0;i<11&&!g(0);i++)tick(i===0?32:0);
 if(g(0)===1&&!g(3)&&g(10)===prior){assert(g(22)>=g(11));assert(g(1)>=g(12));assert.equal(g(32+target),3);return;}
 assert.equal(g(32+target),0);assert.equal(g(10),prior+1);assert.equal(g(22),unique+(had?0:1));
}
function win(seed){
 op(0,1,1,seed);assert.equal(g(7),2);assert.equal(g(6),6);
 const a=states().flatMap((s,i)=>s===1?[i]:[]);restore(a[0]);assert.equal(g(0),0);restore(a[1]);assert.equal(g(0),1);assert.equal(g(22),2);return g(1);
}
const shortWins=[0,1,3,6,9].map(win);
const terminal=trace.at(-1);
for(let i=0;i<600;i++){tick(i%2?16:32);assert.equal(trace.at(-1).split(' ').slice(1).join(' '),terminal.split(' ').slice(1).join(' '));}
// Genuine late untimed clear, not timer expiry disguised as game over.
op(0,1,1,0);restore(1);for(let i=0;i<1280;i++)tick();
assert.equal(g(0),0);assert(g(1)>1290);assert.equal(g(22),1);const lateAge=g(1);restore(5);assert.equal(g(0),1);
assert.equal(g(22),2);
op(0,1,1,0);let boundary=-1;
for(let i=0;i<1800&&!g(0);i++){tick();if(g(6)===2){assert.equal(g(0),0);boundary=g(1);}}
assert(boundary>0);assert.equal(g(0),2);assert.equal(g(6),1);
const lossAt=g(1);
op(0,1,1,0);move(1);tick(16);op(2);assert.equal(g(0),3);assert.equal(g(10),0);
const full=[];
for(let s=1;s<=8;s++)for(const seed of [0,s-1]){
 op(0,0,s,seed);
 const initial=g(13),goal=g(11),n=g(5);
 assert.equal(g(6),n-(n===12?3:2));
 for(let i=0;i<2000&&!g(0);i++){
  const d=states().flatMap((p,i)=>p===1?[i]:[]).sort((a,b)=>Math.abs(a%4-g(4)%4)+Math.abs((a>>2)-(g(4)>>2))-Math.abs(b%4-g(4)%4)-Math.abs((b>>2)-(g(4)>>2)));
  if(d.length)restore(d[0]);else tick();
 }
 assert.equal(g(0),1,'all full desks genuinely repair and clear');
 assert(g(13)<initial);assert(g(22)>=goal);assert(g(15)>=90);
 full.push({stage:s,seed,age:g(1),score:g(16),avg:g(15),faults:g(20),distinct:g(22),pace:g(13)});
}
const x=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(x.status,0,x.stderr);assert.equal(x.stdout,trace.join('\n')+'\n','actual native and WASM exported fields must match byte-for-byte');
console.log('PASS independent fictional uptime desk '+commands.length+' native/WASM transitions ×56 fields; SHA '+createHash('sha256').update(x.stdout).digest('hex'));
console.log(JSON.stringify({shortWins,lateAge,lossAt,booted,failed,full}));

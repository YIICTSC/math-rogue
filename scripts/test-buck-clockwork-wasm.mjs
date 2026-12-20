import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [wasm,exe]=process.argv.slice(2);
const module=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=new WebAssembly.Instance(module,{}).exports;
const r=c.buck_read, clock=c.buck_clock, shown=c.buck_shown;
const title=0,wait=1,play=2,win=3,lose=4,time=5,finish=6,left=1,right=2,up=4,down=8,a=16,b=32;
const press=k=>{c.buck_input(k);c.buck_input(0);};
const aim=()=>{for(let i=0;i<80&&r(0)===wait;i++)clock(16);assert.equal(r(0),play);assert.ok([left,right,up,down,a,b].includes(r(4)));return r(4);};
const fast=ms=>{const prompt=aim();shown();clock(ms);press(prompt);};
const nativeInputs=[];
for(let sec=0;sec<=160;sec++)for(const rt of [0,15,65,199,251,400,998,1345])nativeInputs.push([sec,rt]);
if(exe){
 const lines=nativeInputs.map(p=>p.join(' ')).join('\n')+'\n';
 const oracle=spawnSync(exe,[],{input:lines,encoding:'utf8'});
 assert.equal(oracle.status,0,oracle.stderr);
 const output=oracle.stdout.trim().split('\n').map(x=>x.split(' ').map(Number));
 assert.equal(output.length,nativeInputs.length);
 for(const [[sec,rt],[window,score]] of nativeInputs.map((p,i)=>[p,output[i]])){
  const ours=c.buck_rule_window(sec*1000,0);
  assert.equal(ours,window);assert.equal(rt<ours?10+Math.floor((90*(ours-rt)+Math.floor(ours/2))/ours):-1,score);
  assert.ok(c.buck_rule_window(sec*1000,1)>ours);assert.ok(c.buck_rule_window(sec*1000,2)>c.buck_rule_window(sec*1000,1));
 }
}
c.buck_reset(0,0,1);
const first=aim();press(first);assert.equal(r(12),0,'refuse a press before first painted mark');
for(let i=0;i<25;i++)clock(1000);
assert.equal(r(0),play);assert.equal(r(5),0,'invisible prompt clock does not start');
shown();clock(47);c.buck_input(first);
assert.equal(r(8),1);assert.equal(r(16),47);assert.equal(r(12),1);assert.equal(r(11),97);
let second=aim();assert.notEqual(first,second);shown();c.buck_input(first);assert.equal(r(8),1);assert.equal(r(9),0,'held key never registers again');c.buck_input(0);
press(second);assert.equal(r(8),2);
let third=aim();shown();clock(101);c.buck_reveal_again();clock(500);assert.equal(r(5),0);shown();clock(20);press(third);assert.equal(r(16),20,'reveal gets fair visible timing after blur');
while(r(0)===wait)fast(67);assert.equal(r(0),win);assert.equal(r(8),8);assert.equal(r(2),0,'trial does not grow full progress');
c.buck_reset(0,0,1);
for(let i=0;i<3;i++){aim();shown();const miss=r(4)===left?right:left;press(miss);}
assert.equal(r(0),lose);assert.equal(r(9),3);assert.equal(r(12),1);
c.buck_reset(0,0,1);
for(let i=0;i<3;i++){aim();shown();while(r(0)===play)clock(333);}
assert.equal(r(0),lose);assert.equal(r(12),0,'untouched miss remains unqualified');
c.buck_reset(0,0,0);assert.equal(r(0),title);press(right);assert.equal(r(1),0);
press(up);assert.equal(r(3),1);c.buck_set_rate(2);assert.equal(r(3),2);press(down);assert.equal(r(3),1);press(a);
let p=aim();shown();press(p===left?right:left);assert.equal(r(9),1);
for(let i=0;i<8;i++)fast(15);
assert.equal(r(8),8);assert.equal(r(9),0);assert.equal(r(14),4);fast(22);fast(31);
assert.equal(r(0),win);assert.equal(r(2),1);
const done=[];
for(let i=1;i<8;i++){
 press(a);assert.equal(r(1),i);let last=0;
 while(r(0)===wait){p=aim();assert.notEqual(p,last);last=p;shown();clock(19);press(p);}
 assert.equal(r(0),win);assert.equal(r(2),i+1);done.push([i+1,r(8),r(11)]);
}
press(a);assert.equal(r(0),finish);press(b);assert.equal(r(0),title);
c.buck_reset(8,2,0);assert.equal(r(1),7);assert.equal(r(2),8);assert.equal(r(3),2);
c.buck_reset(0,2,1);
while(r(0)===wait||r(0)===play){
 if(r(0)===wait){aim();shown();}
 const next=Math.max(1,r(6)-r(5)-18);
 if(r(7)+next>=26000){while(r(0)===play&&r(7)<26000)clock(Math.min(700,26000-r(7)));break;}
 for(let ms=next;ms>0;ms-=Math.min(ms,700))clock(Math.min(ms,700));
 if(r(0)===play&&r(8)<7)press(r(4));
 if(r(0)===play&&r(8)===7)clock(300);
}
assert.equal(r(0),time);assert.equal(r(12),1);
console.log('PASS',nativeInputs.length,'source-window/score comparisons; eight course clears',done,'and genuine beat, hold, visibility, settings, deadline and recovery cases');

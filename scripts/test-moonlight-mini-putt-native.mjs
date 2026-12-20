import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const built=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(built),[]);
const w=new WebAssembly.Instance(built).exports;
const keys={L:1,R:2,U:4,D:8,A:16,B:32};
const routes=[[[0,3]],[[3,5]],[[0,4],[9,4]],[[8,3]],[[10,3]],[[1,4]],[[1,5],[13,2]],[[9,5]]];
const cmds=[],out=[];
const n=i=>w.mp_get(i);
const snap=()=>Array.from({length:28},(_,i)=>n(i)).concat(Array.from({length:20},(_,i)=>w.mp_rect(i))).join(',');
function call(c,a=0,b=0){
 cmds.push([c,a,b].join(' '));
 if(c===0)w.mp_start(a,b);else if(c===1)w.mp_tick(a);else w.mp_cancel();
 out.push(snap());
}
const tick=(m=0)=>call(1,m);
function until(fn,msg,cap=180){
 for(let i=0;i<cap;i++){if(fn())return;tick();}
 assert(fn(),msg+': '+snap());
}
function shot(dir,power){
 if(n(5)!==dir){
  const cw=(dir-n(5)+16)%16;
  for(let i=0;i<Math.min(cw,16-cw);i++){tick(cw<=8?keys.R:keys.L);tick();}
 }
 while(n(6)!==power){tick(n(6)<power?keys.U:keys.D);tick();}
 tick(keys.A);assert(n(7)>0);tick();assert.equal(n(8),1);
 until(()=>!n(8),'ball stopped');
}
let bank=0,sand=0;
for(let r=0;r<routes.length;r++){
 call(0,r,0);
 assert.equal(n(2),r);
 for(const [d,p] of routes[r])shot(d,p);
 assert.equal(n(0),1,'authored full route '+(r+1));
 assert.equal(n(9),1);
 assert(n(24)>0);
 bank+=n(12);sand+=n(13);
}
assert(bank>1&&sand>10);
call(0,0,1);
shot(0,3);
assert.equal(n(9),1);assert(n(16)>0);
until(()=>n(2)===1,'auto advance');
shot(14,3);assert.equal(n(0),1);assert.equal(n(9),2);assert.equal(n(10),2);
call(0,0,1);
shot(4,3);assert.equal(n(9),0);assert.equal(n(10),1);assert.equal(n(0),0);
until(()=>n(0)>0,'idle timeout',840);assert.equal(n(0),3);assert.equal(n(1),840);assert.equal(n(9),0);
call(0,0,1);shot(0,3);until(()=>n(2)===1,'first course complete');
until(()=>n(0)>0,'qualified timeout',840);assert.equal(n(9),1);assert.equal(n(0),3);
call(0,0,1);
for(let c=0;c<7;c++){tick(keys.B);tick();}
assert.equal(n(0),2);assert.equal(n(10),7);assert.equal(n(9),0);
call(0,0,0);tick(keys.A);tick(keys.A);call(2);tick();
assert.equal(n(10),0,'blur does not launch');
tick(keys.A);for(let c=0;c<18;c++)tick(keys.A);
assert.notEqual(n(7),3,'meter changes while holding');tick();assert.equal(n(10),1);
call(0,3,0); // from east side to north-east boundary toward water square on far west.
for(let i=0;i<16;i++){
 call(0,3,0);shot(i,5);if(n(14))break;
}
assert.equal(n(14),1,'authored water reachable with a real stroke');
assert.equal(n(10),2,'water costs one stroke');
assert.equal(n(3),n(17)*128);assert.equal(n(4),n(18)*128);
for(let r=0;r<8;r++){
 call(0,r,0);
 let state=0x71c58f30;
 for(let t=0;t<1000;t++){state=(Math.imul(state,1664525)+1013904223)>>>0;tick((state>>>24)&63);}
}
const main=spawnSync(native,[],{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(main.status,0,main.stderr);assert.equal(main.stdout.trim().split('\n').length,out.length);
for(const [i,line] of main.stdout.trim().split('\n').entries())assert.equal(line,out[i],'native vs WASM exact frame '+(i+1));
console.log(`PASS ${cmds.length} exact frames; 8 course wins; two linked trial cups; qualified/unqualified/stroke deadlines; miss, water penalty, braking surfaces, banks and safe cancel`);

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [file='public/arcade/lagunita-lakeshore/core.wasm',oracle]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(file));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:c}=await WebAssembly.instantiate(mod);
if(oracle){
 const r=spawnSync(oracle,[],{encoding:'utf8',maxBuffer:2**22});assert.equal(r.status,0,r.stderr);
 const rows=r.stdout.trim().split('\n');assert.equal(rows.length,15_129);
 for(const row of rows){const [s,p,m,b,w]=row.split(' ').map(Number);assert.equal(c.lag_scope_oracle(s,p,m,b),w);}
 console.log('PASS 15,129 exact inventoried states against the actual upstream event transition');
}
const read=c.lag_read;
const P={title:0,select:1,play:2,clear:3,time:4,finish:5};
const K={left:1,right:2,up:4,down:8,A:16,B:32};
function tick(n=1,mask=0){for(let i=0;i<n;i++)c.lag_tick(mask);}
function tap(mask){tick(1,mask);tick();}
function clean(){for(let j=0;read(10)&&j<80;j++)tap(K.B);assert.equal(read(10),0);}
function wait(ok,why,n=2400){
 for(let j=0;j<n;j++){
  if(ok())return;
  assert.equal(read(0),P.play,why+' before '+read(0));
  if(read(10))clean();else tick();
 }
 assert.fail(why);
}
function pick(build){
 wait(()=>!!(read(25)&(1<<build)),'unlock '+build);
 for(let i=0;read(5)!==build&&i<10;i++){clean();tick(13);tap(K.down);}
 assert.equal(read(5),build);
}
function put(build){
 pick(build);
 for(let i=0;read(26)>0&&i<70;i++){
  clean();
  if(read(26)===2){tick(20);continue;}
  tap(K.right);
 }
 clean();
 assert.equal(read(26),0, 'valid parcel for '+build);
 const cell=read(4);
 tap(K.A);
 assert.equal(c.lag_plot(cell)&255,build);
 assert.equal(read(15),1);
}
function solve(){
 const popGoal=read(22), goal=read(23),count=read(24);
 put(1);
 assert.equal(c.lag_built(1),0,'queued houses do not count as completed prerequisites');
 assert.equal(read(25)&4,0,'a queued prerequisite never unlocks the garden');
 wait(()=>!!(read(25)&4),'real population with completed cottage unlocks the garden');
 assert.equal(read(10),1,'new project bulletin appears');
 assert.equal(read(11),2);clean();
 put(2);
 for(let n=1;n<Math.ceil(popGoal/4);n++)put(1);
 for(let n=1;n<Math.ceil((popGoal-3)/5);n++)put(2);
 if(goal===5){put(3);}
 if(goal===6){put(4);}
 for(let n=0;n<count;n++)put(goal);
 wait(()=>read(0)===P.clear,'actual authored goal complete');
 assert(read(7)>=popGoal);assert(c.lag_built(goal)>=count);
 assert(read(16)>0&&read(17)>0);
 return read(17);
}
c.lag_reset(0,1);assert.equal(read(13),0);
tap(K.right);tap(K.up);tap(K.B);tap(K.B);tap(K.B);
assert.equal(read(15),0,'navigation, picker, and B stats are not construction');
tick(26*32);
assert.equal(read(0),P.time);assert.equal(read(12),26*32);assert.equal(read(2),0);
c.lag_reset(0,1);tap(K.A);tick(26*32);
assert.equal(read(0),P.time);assert.equal(read(15),1,'a real build is remembered even when the target was not met');
c.lag_reset(0,1);const short=solve();
assert(short<26*32);assert.equal(read(2),0,'playing Rush can never update campaign progress');
c.lag_reset(0,0);
const measured=[];
tap(K.A);
for(let i=0;i<8;i++){
 assert.equal(read(1),i);assert.equal(read(28),0);
 measured.push(solve());assert.equal(read(2),i+1);
 tick(70);
}
assert.equal(read(0),P.finish);tap(K.B);assert.equal(read(0),P.title);
c.lag_reset(3,0);tap(K.A);assert.equal(read(1),3);assert.equal(read(28),0);
c.lag_reset(2,0);tap(K.down);tap(K.A);assert.equal(read(0),P.select);
for(let i=0;i<6;i++)tap(K.down);
tap(K.A);assert.equal(read(1),6);assert.equal(read(28),1);
solve();assert.equal(read(2),2,'practice never writes campaign progress');tick(70);assert.equal(read(0),P.select);
console.log('PASS authentic entry controls, nine new routes (8 complete courses and distinct 26s short trial), wait/growth/unlock, win/time, resume/practice',JSON.stringify({short,measured}));

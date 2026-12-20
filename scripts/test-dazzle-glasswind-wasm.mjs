import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const bytes=readFileSync(process.argv[2]??'public/arcade/dazzle-glasswind/core.wasm');
const module=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const e=new WebAssembly.Instance(module,{}).exports,r=e.daz_read;
const snapshots=[{"tape":[[2,4],[18,4],[2,20],[18,8],[2,28],[18,8],[2,32]],"ticks":104,"keys":1,"coins":2,"boosts":0},{"tape":[[2,4],[18,4],[2,20],[18,16],[2,32],[18,16],[2,40]],"ticks":132,"keys":1,"coins":3,"boosts":0},{"tape":[[2,4],[18,4],[2,20],[18,16],[2,32],[18,8],[2,28],[18,12],[2,40]],"ticks":162,"keys":2,"coins":2,"boosts":0},{"tape":[[2,4],[18,4],[2,20],[18,16],[2,32],[18,4],[2,24],[18,16],[2,32],[18,4],[2,28]],"ticks":184,"keys":2,"coins":1,"boosts":0},{"tape":[[2,4],[18,4],[2,20],[18,16],[2,84],[18,16],[2,20],[1,4],[2,24]],"ticks":190,"keys":2,"coins":2,"boosts":1},{"tape":[[2,8],[18,4],[2,20],[18,16],[2,32],[18,8],[2,16],[18,8],[2,28],[18,8],[2,32],[18,8],[2,20]],"ticks":209,"keys":3,"coins":3,"boosts":0},{"tape":[[2,8],[18,12],[2,28],[18,16],[2,32],[18,12],[2,64],[18,4],[2,32]],"ticks":208,"keys":2,"coins":3,"boosts":0},{"tape":[[2,4],[18,4],[2,28],[18,12],[2,52],[18,8],[2,48],[18,8],[2,32]],"ticks":197,"keys":3,"coins":3,"boosts":14},{"tape":[[2,4],[18,4],[2,20],[18,4],[2,24],[18,4],[2,24],[18,8],[2,16],[18,12],[2,32],[18,4],[0,4],[2,16],[0,4],[2,4],[1,4],[0,4],[2,52]],"ticks":243,"keys":3,"coins":4,"boosts":1},{"tape":[[2,8],[18,4],[2,20],[18,8],[2,28],[18,16],[2,20],[18,12],[2,24],[0,4],[2,8],[18,4],[2,24],[18,4],[2,16],[0,8],[18,8],[2,32]],"ticks":248,"keys":3,"coins":5,"boosts":5}];
function tick(mask=0,n=1){for(let i=0;i<n;++i)e.daz_tick(mask);}
function tap(mask){tick(mask);tick(0);}
function course(index){
 e.daz_reset(Math.max(0,index-1),index===0?1:0);
 if(index!==0)tap(16);
 assert.equal(r(0),2);assert.equal(r(1),Math.max(0,index-1));assert.equal(r(5),39000);
}
function play(tape){for(const [mask,ticks] of tape)tick(mask,ticks);}
for(let i=0;i<snapshots.length;++i){
 course(i);const o=snapshots[i];play(o.tape);
 assert.equal(r(0),4,'stage '+i);
 assert.equal(r(15),o.keys);assert.equal(r(16),o.coins);assert.equal(r(32),o.boosts);
 assert.equal(r(23),o.ticks);
}
course(0);tick(2,180);assert.equal(r(0),5,'genuine pit loss without jump');
course(0);tick(0,1300);assert.equal(r(0),7);assert.equal(r(19),0);assert.equal(r(12),0);
course(0);tick(2,35);const at=r(5);tap(32);assert.equal(r(0),3);
const clock=r(11);tick(2,100);assert.equal(r(11),clock);assert.equal(r(5),at);
tap(32);assert.equal(r(0),2);tick(18,15);tick(2,150);assert.equal(r(0),4);assert.equal(r(15),1);
course(1);tick(2,32);tick(18,15);for(let i=0;i<170&&r(0)===2;i++)tick(2);assert.equal(r(0),4);assert.equal(r(2),1);tick(0,74);assert.equal(r(1),1);assert.equal(r(0),2);
e.daz_reset(1,0);tap(8);tap(16);assert.equal(r(0),1);tap(16);assert.equal(r(0),2);assert.equal(r(26),1);
play(snapshots[1].tape);assert.equal(r(0),4);assert.equal(r(2),1);tick(0,74);assert.equal(r(0),1);
for(const [how,hold] of [['tap',1],['hold',15]]){
 course(0);tick(16,hold);tick(0,16-hold);
 assert(how==='tap'?r(6)>78500:r(6)<66000,how+' jump reaches '+r(6));
}
// Numeric frames from the authored game state on a neutral straight patch.
// The CI bridge runs the originally pinned source snippets with an independent
// flat-ground boundary rather than comparing against a copy of our game core.
const stream=[],observed=[];
let seed=771;
for(let trial=0;trial<256;++trial){
 course(0);stream.push('r');
 for(let k=0;k<30;++k){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const bit=(trial%4===0?(k<5?2:k<19?18:2):trial%4===1?(k<5?1:k<19?17:1):
    trial%4===2?(k<2?16:0):[0,1,2,16,17,18][(seed>>>16)%6]);
  // Stop the isolated comparison before walls, tile effects, or the course edge.
  if(r(5)<12000||r(5)>90000)break;
  e.daz_tick(bit);
  if(r(5)<9000||r(5)>98000)break;
  stream.push(String(bit));observed.push([5,6,7,8,13,14].map(r));
 }
}
if(process.argv[3]){
 const run=spawnSync(process.argv[3],[],{encoding:'utf8',input:stream.join('\n')+'\n',maxBuffer:2097152});
 assert.equal(run.status,0,run.stderr);
 const expected=run.stdout.trim().split('\n').map(l=>l.split(' ').map(Number));
 assert.equal(expected.length,observed.length);
 for(let i=0;i<expected.length;i++) for(let j=0;j<6;++j)assert(Math.abs(expected[i][j]-observed[i][j])<=(j<4?2:0),'frame '+i+' field '+j+': '+expected[i][j]+' vs '+observed[i][j]);
}
console.log('PASS '+observed.length+(process.argv[3]?' WASM frames match actual pinned ABC/native kernel; ':' portable motion checks; ')+'all 9 original full courses and the distinct trial clear with genuine input; B pause, coyote/held jump, timeout, failure and replay.');

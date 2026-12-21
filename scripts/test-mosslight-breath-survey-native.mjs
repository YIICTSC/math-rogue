import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {mossMaps,mossFields,mossInit,mossAdvance} from './fixtures/mosslight-breath-survey.mjs';
const [bin,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const e=(await WebAssembly.instantiate(mod)).exports;
const tape=[],frames=[];let s;
function check(){
 frames.push(mossFields.map((p,i)=>{assert.equal(e.moss_get(i),s[p],p+' stage '+s.stage+' tick '+s.t);return s[p];}).join(','));
}
function setup(stage,host=false){
 s=mossInit(stage,host);const trial=+(stage===8);
 tape.push('0 '+(trial?0:stage)+' '+trial+' '+ +host);e.moss_begin(trial?0:stage,trial,+host);check();
}
function tick(edge=0,held=edge){
 tape.push('1 '+held+' '+edge+' 0');
 assert.equal(e.moss_tick(held,edge),mossAdvance(s,edge));check();
}
function press(mask){tick(mask);tick();tick();}
const distinct=new Set(mossMaps.map(x=>x.rows.join('')));assert.equal(distinct.size,9);
for(let i=0;i<9;i++){
 setup(i,true);
 const path=mossMaps[i].plan;
 for(const [index,act] of path.entries()){
  for(const mask of act.steps)press(mask);
  assert.equal(s.room,act.at);
  if(act.button===16&&index!==path.length-1)for(let n=0;s.air<9&&s.pending&&!s.phase&&n<45;n++)tick();
  press(act.button);
 }
 assert.equal(s.phase,1);assert.equal(s.readings,s.need);assert(s.flow>=2&&s.points>=310);
}
setup(8,true);press(32);assert.equal(s.vents,0);assert.equal(s.pending,0);
press(2);press(2);press(2);press(2);assert.equal(s.room,10);press(16);assert.equal(s.stamp,0);assert.equal(s.event,5);
setup(8,true);for(const leg of mossMaps[8].plan){for(const step of leg.steps)press(step);if(leg.button===32)press(32);}press(16);assert.equal(s.phase,0);assert.equal(s.points,0);assert.equal(s.room,11);assert.equal(s.event,5);
setup(8,true);press(2);for(let n=0;n<210;n++)tick();assert.equal(s.phase,2);assert.equal(s.loss,1);
setup(8,true);press(4);press(2);press(32);
assert(s.pending>0&&s.flow===0);
const pending=s.pending;press(32);assert(s.pending<pending&&s.event===2);
while(s.pending)tick();assert.equal(s.flow,0);
setup(8,true);press(4);press(2);press(32);press(2);press(8);
assert(s.pending>0&&s.room===8&&s.flow>0);press(16);assert.equal(s.stamp,1);
setup(8,true);for(let n=0;n<380;n++)tick();assert.equal(s.phase,0);assert(s.air>0);assert.equal(s.left,-1);press(4);assert.equal(s.room,0);
setup(8,false);for(let n=0;n<400;n++)tick();assert.equal(s.phase,3);assert.equal(s.t,360);assert.equal(s.stamp,0);
setup(8,true);press(4);for(let n=0;n<75;n++)tick(0,4);assert.equal(s.room,0);
let seed=0x849231de;
for(let g=0;g<145;g++){setup(g%9,!!(g&1));let prev=0;for(let j=0;j<150;j++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const face=seed&63;tick(face&~prev,face);prev=face;}}
const cpp=spawnSync(bin,{encoding:'utf8',input:tape.join('\n')+'\n',maxBuffer:25*1024*1024});
assert.equal(cpp.status,0,cpp.stderr);assert.deepEqual(cpp.stdout.trim().split('\n'),frames);
console.log('PASS Mosslight '+frames.length+' exact native/WASM/oracle states, all nine authored routes, delayed mobile charge, depletion, both clock models.');

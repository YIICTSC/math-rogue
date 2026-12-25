import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {make,tick,vector,station,atRing} from './fixtures/swing-cloud-relay-reference.mjs';
const [native,wasm]=process.argv.slice(2),{instance:{exports:core}}=await WebAssembly.instantiate(await readFile(wasm),{});
const inputs=[],answers=[];let traceCount=0,winCount=0,lossCount=0,guideCount=0,flightCount=0,reals=0,maxTicks=0;
let s;
const observe=()=>{const v=vector(s);assert.deepEqual([...Array.from({length:42},(_,i)=>core.swing_get(i)),...Array.from({length:12},(_,i)=>core.swing_get(64+i))],v,'independent reference / WASM');answers.push(v.join(','));traceCount++;
 if(s.phase===0){const length=Math.hypot(s.x-s.px,s.y-s.py)/256;assert(Math.abs(length-s.length)<.09,'fixed-length tether');}
};
function begin(l,t,v){s=make(l,t,v);core.swing_begin(l,t,v);inputs.push('b '+l+' '+t+' '+v);observe();}
function step(a){const old=s;s=tick(s,a);inputs.push('t '+a);assert.equal(core.swing_tick(a),s.phase);observe();
 if(old.phase===1&&s.phase===1){assert.equal(s.x,old.x+old.vx);assert.equal(s.vy,old.vy+old.gravity);assert.equal(s.y,old.y+s.vy);flightCount++;}
 if(s.transfers>old.transfers){const p=station(old,old.anchor+1,s.ticks);assert(Math.hypot(s.hitx-p.x,s.hity-p.y-old.length*256)<=old.radius*256+1e-8);assert(atRing(old,s.ticks,s.hitx,s.hity,old.vx));reals++;}
 if(a===32&&old.phase<2){const compare=tick(old,0);assert.deepEqual({...s,guide:compare.guide,event:compare.event},compare,'guide does not modify physical state');guideCount++;}
}
for(let trial=0;trial<2;trial++)for(let n=0;n<8;n++){
 for(const wait of [0,750,1200]){
  begin(n,trial,n);for(let j=0;j<wait;j++)step(j%127===0?32:0);assert.equal(s.phase,0);assert.equal(s.releases,0);
  const start=s.ticks;for(let j=0;j<1200&&s.phase<2;j++)step(s.phase===0&&s.ready?16:0);
  assert.equal(s.phase,2,'all actual courses/short variants');assert.equal(s.transfers,s.goal);assert.equal(s.releases,s.goal);assert(s.score>0);assert(s.distance>0);winCount++;maxTicks=Math.max(maxTicks,s.ticks-start);
  const v=vector(s);step(16);assert.deepEqual(vector(s),v,'terminal state immutable');
 }
 begin(n,trial,n);for(let j=0;j<250&&s.vx>=-200;j++)step(0);
 assert(s.vx<-200);step(16);for(let j=0;j<200&&s.phase===1;j++)step(0);assert.equal(s.phase,3,'backward release is real failure');assert.equal(s.transfers,0);lossCount++;
 begin(n,trial,n);const first=s.length;for(let j=0;j<1200;j++){if(s.phase>=2)break;const edge=j%137===0?32:j%73===25?16: j%13===0?15:0;step(edge);assert.equal(s.length,first);}
}
let rng=0x19d24a3c;for(let k=0;k<160;k++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;begin((rng>>>8)&7,rng&1,rng>>>16);
 for(let j=0;j<300;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const edge=(rng&63)===12?16:(rng&63)===20?32:0;step(edge);if(s.phase>=2)break;}}
assert.equal(core.swing_get(-1),-1);assert.equal(core.swing_get(42),-1);assert.equal(core.swing_get(76),-1);
const result=spawnSync(native,[],{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:180*1024*1024});assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trimEnd().split('\n'),answers,'native / WASM / independently specified integer geometry across every transition');
console.log('SWING CLOUD RELAY PASS',{traceCount,fields:54,winCount,lossCount,guideCount,flightCount,reals,maxTicks});

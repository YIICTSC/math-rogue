import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {decodeRotary,endpoint,dist,holdToReach,planNextPin,FIELDS,BASE,MAX,DROP_WAIT,DEADLINE} from './fixtures/rotary-anchor-driver.mjs';
const native=process.argv[2]??'./rotary-native',wasmPath=process.argv[3];
function trace(ops){
 const r=spawnSync(native,[],{input:ops.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:70*1024*1024});
 assert.equal(r.status,0,r.stderr);
 const rows=r.stdout.trim().split('\n').map(x=>x.split(',').map(Number));
 assert.equal(rows.length,ops.length);rows.forEach(x=>assert.equal(x.length,FIELDS));return rows;
}
const all=[],last=(start,cmd)=>decodeRotary(trace([start,...cmd]).at(-1));
const ticks=cmd=>cmd.map(x=>[1,x]);
const record=(start,cmd)=>{const ops=[start,...cmd];all.push(...ops);return decodeRotary(trace(ops).at(-1));};
const clone=x=>JSON.parse(JSON.stringify(x));
function tip(e){const p=endpoint(e.x,e.height,e.angle,e.length);e.tipX=p.x;e.tipHeight=p.h;}
function predict(p,cmd){
 const e=clone(p);
 if(p.phase)return e;
 if(cmd[0]===2){if(e.mode===1){e.mode=0;e.length=BASE;e.hold=e.atMax=0;tip(e);}e.lock=0;}
 else{
  const mask=cmd[1];e.ticks++;e.event=0;
  if(e.trial&&!e.untimed)e.left=DEADLINE-e.ticks;
  function falling(why){e.mode=2;e.reason=why;e.event=2;e.vy=1;e.vx=Math.sign(e.tipX-e.x);e.length=0;e.fallTicks=0;e.tipX=e.x;e.tipHeight=e.height;}
  if(e.trial&&!e.untimed&&e.ticks>=DEADLINE){e.phase=3;e.reason=3;}
  else if(e.mode===2){e.fallTicks++;e.vy--;e.x=Math.min(94,Math.max(4,e.x+e.vx));e.height+=e.vy;e.tipX=e.x;e.tipHeight=e.height;if(e.height<e.camera-4){e.phase=2;e.event=3;}}
  else{
   e.angle=(e.angle+e.speed)&63;
   if(e.lock){if(!(mask&16))e.lock=0;tip(e);}
   else if(mask&16){
    if(e.mode===0){e.mode=1;e.hold=e.atMax=0;}
    e.hold++;e.started=1;e.length=Math.min(MAX,e.length+2);tip(e);
    const n=e.pins[e.anchor+1],d=dist({x:e.tipX,h:e.tipHeight},n);
    if(d<=e.tolerance**2){
     e.catchX=e.tipX;e.catchY=e.tipHeight;e.catchDistance=d;e.catches++;e.anchor++;e.score=e.catches*100;e.event=1;e.lock=1;
     e.x=n.x;e.height=n.h;e.camera=Math.max(0,n.h-14);e.peak=Math.max(e.peak,n.h);e.length=BASE;e.mode=0;e.hold=e.atMax=e.vy=e.vx=0;tip(e);
     if(e.anchor===e.goal){e.phase=1;e.score+=50;}
    }else if(e.length===MAX&&++e.atMax>=DROP_WAIT)falling(2);
   }else if(e.mode===1){
    if(e.length>=13)falling(1);else{e.mode=0;e.hold=e.atMax=0;e.length=BASE;tip(e);}
   }else tip(e);
  }
 }
 e.hint=e.mode===0&&!e.phase&&!e.lock?holdToReach(e):0;
 return e;
}
function compare(a,b,cmd){
 const p=decodeRotary(a),q=decodeRotary(b);
 assert.deepEqual(q,predict(p,cmd),'actual transitions incl. swept tip distance, gravity, angle, camera & hints '+p.level+'/'+p.ticks+' '+cmd);
 assert.equal(q.catches,q.anchor);assert(q.anchor<=q.goal);assert(q.maximum===MAX&&q.base===BASE);
 if(q.anchor>p.anchor){assert.equal(q.anchor,p.anchor+1);assert.equal(q.event,1);assert(q.catchDistance<=q.tolerance**2);assert.equal(q.catchDistance,dist({x:q.catchX,h:q.catchY},q.pins[q.anchor]));assert(q.height>p.height);}
 if(q.phase===2)assert(q.height<q.camera-4);
}
function solve(start,pre=[]){
 const cmd=[...pre];let s=last(start,cmd);let first;
 while(!s.phase){
  const before=s.anchor,route=planNextPin(s);
  const reachable=Array.from({length:64/s.speed},(_,k)=>(s.angle+k*s.speed)&63).filter(a=>holdToReach(s,a)).length;
  assert(reachable>=2,'at least two reachable start phases for a fair physical cue');
  cmd.push(...ticks(route.commands));s=last(start,cmd);
  assert.equal(s.anchor,before+1);assert.equal(s.mode,0);assert.equal(s.lock,1);
  if(before===0)first={route,state:s,commands:cmd.slice()};
 }
 assert.equal(s.phase,1);assert.equal(s.catches,s.goal);assert.equal(s.score,s.goal*100+50);record(start,cmd);
 return {s,cmd,first};
}
for(let stage=0;stage<8;stage++){
 const start=[0,stage,0,0],result=solve(start);
 console.log('full tower',stage+1,'pins',result.s.goal,'ticks',result.s.ticks,'score',result.s.score);
 const anchors=result.s.pins;for(let i=1;i<anchors.length;i++){
  assert(anchors[i].h>anchors[i-1].h);assert(dist(anchors[i],anchors[i-1])<MAX**2);
  if(i>1)assert(dist(anchors[i],anchors[i-2])>MAX**2);
 }
}
const short=[0,0,1,1],win=solve(short);assert.equal(win.s.goal,3);assert.equal(win.s.score,350);
console.log('short first actual capture',win.first.route,win.first.state);
const held=record(short,[...win.first.commands,...ticks(Array(150).fill(16))]);assert.equal(held.anchor,1);assert.equal(held.mode,0);assert.equal(held.lock,1);
const idle=record(short,ticks(Array(1200).fill(0)));assert.equal(idle.phase,0);assert.equal(idle.anchor,0);assert.equal(idle.started,0);assert.equal(idle.left,-1);
const late=solve(short,ticks(Array(510).fill(0)));assert(late.s.ticks>510);assert.equal(late.s.phase,1);
const wrong=record(short,ticks(Array(32).fill(16)));assert.equal(wrong.phase,2);assert.equal(wrong.reason,2);assert.equal(wrong.anchor,0);assert(wrong.fallTicks>0);
const release=record(short,ticks([16,16,16,...Array(20).fill(0)]));assert.equal(release.phase,2);assert.equal(release.reason,1);assert.equal(release.anchor,0);
const tap=record(short,ticks([16,0,...Array(20).fill(0)]));assert.equal(tap.phase,0);assert.equal(tap.anchor,0);assert.equal(tap.length,BASE);assert.equal(tap.mode,0);
const paused=record(short,[...ticks([16,16,16]),[2],...ticks(Array(25).fill(0))]);assert.equal(paused.mode,0);assert.equal(paused.phase,0);assert.equal(paused.anchor,0);
const lossAfterCapture=record(short,[...win.first.commands,...ticks([0,16,16,16,...Array(20).fill(0)])]);assert.equal(lossAfterCapture.phase,2);assert.equal(lossAfterCapture.anchor,1);assert(lossAfterCapture.height<lossAfterCapture.camera-4);
const cutoff=record([0,0,1,0],ticks(Array(DEADLINE+30).fill(0)));assert.equal(cutoff.phase,3);assert.equal(cutoff.ticks,DEADLINE);assert.equal(cutoff.started,0);assert.equal(cutoff.anchor,0);
const timedWin=solve([0,0,1,0]);assert(timedWin.s.ticks<DEADLINE);
for(let k=0;k<9;k++){
 let r=0xd00645+k;all.push([0,k,k===8?1:0,k%2]);for(let i=0;i<1200;i++){r=(Math.imul(r,1664525)+1013904223)>>>0;all.push(r%257===0?[2]:[1,r>>>18&63]);}
}
const rows=trace(all);for(let i=1;i<all.length;i++)if(all[i][0]!==0)compare(rows[i-1],rows[i],all[i]);
if(wasmPath){const {instance}=await WebAssembly.instantiate(readFileSync(wasmPath),{}),w=instance.exports;for(let i=0;i<all.length;i++){const a=all[i];if(a[0]===0)w.rotary_begin(...a.slice(1));else if(a[0]===1)w.rotary_tick(a[1]);else w.rotary_quiesce();assert.deepEqual(Array.from({length:FIELDS},(_,j)=>w.rotary_get(j)),rows[i],'native/WASM exact '+i);}console.log('Exact native/WASM/geometry',rows.length,'x',FIELDS);}
else console.log('Native geometry only',rows.length,'x',FIELDS,'WASM pending');
console.log('Rotary Anchor all eight genuine higher-pin routes, 3-transfer trial, missed-release + overload actual gravity loss, safe suspension, no held repeat, untimed late clear and timed loss.');

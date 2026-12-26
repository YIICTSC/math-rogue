import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {decodeSignal,planSignalSettings,configureSignals,at,tile,names,choices,FIELDS,DEADLINE,W,H} from './fixtures/timed-signal-driver.mjs';
const native=process.argv[2]??'./signal-native',wasmPath=process.argv[3];
const opsOf=cmd=>cmd.map(x=>[1,x]),idle=n=>Array(n).fill(0);
function trace(ops){const r=spawnSync(native,[],{input:ops.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:100*1024*1024});assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(x=>x.split(',').map(Number));assert.equal(rows.length,ops.length);rows.forEach(x=>assert.equal(x.length,FIELDS));return rows;}
const all=[],last=(start,cmd=[])=>decodeSignal(trace([start,...opsOf(cmd)]).at(-1)),record=(start,cmd)=>{all.push(start,...opsOf(cmd));return last(start,cmd);};
const specs=[[2,5,6,2,1,1,1,2,0,0],[2,6,7,2,2,1,1,2,1,0],[3,6,8,1,1,1,1,2,0,1],[2,6,7,1,1,2,1,3,1,1],[2,5,6,1,1,2,2,2,0,0],[3,6,8,2,2,1,1,3,1,0],[2,6,7,1,3,2,1,2,0,1],[3,6,8,1,3,1,2,2,1,1],[2,5,6,2,1,1,1,3,0,0]];
const empty=()=>({active:0,x:-1,y:-1,dir:-1,tag:-1,wait:0});
function initial(stage,short,untimed){
 const l=short?8:Math.max(0,Math.min(7,stage)),[sx,gx,ax,window,launch,first,minGap,maxGap,mx,my]=specs[l];
 const b=Array(45).fill(0),cell=(x,y)=>(my?4-y:y)*9+(mx?8-x:x),dir=d=>mx&&(d===0||d===2)?2-d:my&&(d===1||d===3)?4-d:d;
 for(const [x,y,v] of [[0,2,1],[8,4,2],[1,2,4],[sx,2,3],[sx,3,5],[sx,4,6],[gx,2,7],[ax,2,8],[ax,0,9],[7,4,10],[6,4,11],[6,3,12],[5,3,13]]){assert.equal(b[cell(x,y)],0);b[cell(x,y)]=v;}
 return {...Object.fromEntries(names.map(k=>[k,0])),level:l,trial:+!!short,untimed:+!!untimed,left:short&&!untimed?DEADLINE:-1,cursor:cell(sx,3),attempts:3,first,minGap,maxGap,window,launch,slots:5,branchDir:dir(1),aDir:dir(0),bDir:dir(2),mirror:mx+2*my,tiles:b,settings:Array(45).fill(0),packets:Array.from({length:6},empty)};
}
const vec=[[1,0],[0,1],[-1,0],[0,-1]],clone=x=>JSON.parse(JSON.stringify(x));
function oracle(prev,mask){
 const e=clone(prev);if(e.phase)return e;e.ticks++;e.event=0;
 const finish=()=>{e.count=e.packets.filter(p=>p.active).length;return e;};
 const fail=why=>{e.attempts--;e.failures++;e.reason=why;e.running=0;e.score=0;e.event=8;e.packets=e.packets.map(empty);if(!e.attempts)e.phase=2;return finish();};
 const add=(x,y,dir,tag)=>{const i=e.packets.findIndex(p=>!p.active);if(i<0)return false;e.packets[i]={active:1,x,y,dir,tag,wait:0};return true;};
 if(e.trial&&!e.untimed)e.left=DEADLINE-e.ticks;
 if(e.trial&&!e.untimed&&e.ticks>=DEADLINE){e.phase=3;e.running=0;e.reason=6;e.packets=e.packets.map(empty);return finish();}
 const x=e.cursor%W+(+!!(mask&2)-+!!(mask&1)),y=Math.floor(e.cursor/W)+(+!!(mask&8)-+!!(mask&4));
 if(x>=0&&x<W&&y>=0&&y<H)e.cursor=y*W+x;
 const n=choices(e.tiles[e.cursor]);
 if(mask&16&&n){e.settings[e.cursor]=(e.settings[e.cursor]+1)%n;e.edits++;if(e.running)e.liveEdits++;e.started=1;e.event=1;}
 if(mask&32&&!e.running){
  e.running=1;e.clock=e.splits=e.detected=e.switchHits=e.gatePass=e.gateUntil=e.arrivalA=e.arrivalB=e.reason=e.spawned=e.holdTicks=e.routeMoves=e.lastArrival=0;e.batches++;e.started=1;e.event=2;e.packets=e.packets.map(empty);return finish();
 }
 if(!e.running)return finish();
 e.clock++;
 const motions=[];
 for(const [i,p] of e.packets.entries()){
  if(!p.active)continue;
  if(p.wait){p.wait--;e.holdTicks++;motions.push({i,x:p.x,y:p.y,move:false});continue;}
  const [dx,dy]=vec[p.dir],x=p.x+dx,y=p.y+dy;e.routeMoves++;
  if(x<0||x>=W||y<0||y>=H)return fail(1);
  motions.push({i,x,y,move:true});
 }
 const occupied=new Set();for(const q of motions){const k=q.y*W+q.x;if(occupied.has(k))return fail(4);occupied.add(k);}
 const switches=motions.filter(q=>q.move&&e.tiles[q.y*W+q.x]===tile.SWITCH);
 if(switches.length){for(const q of switches){if(e.packets[q.i].tag!==2)return fail(5);e.packets[q.i]=empty();}e.switchHits+=switches.length;e.gateUntil=e.clock+e.window;e.event=4;}
 for(const q of motions){
  if(!q.move||switches.includes(q))continue;
  const p=e.packets[q.i];p.x=q.x;p.y=q.y;const k=q.y*W+q.x,t=e.tiles[k],v=e.settings[k];
  if(t===tile.SPLIT){if(p.tag!==1||e.splits||!add(p.x,p.y,e.branchDir,2))return fail(4);e.splits++;e.event=3;}
  else if(t===tile.DETECT){if(p.tag===1)e.detected++;}
  else if(t===tile.DELAY_BRANCH||t===tile.DELAY_B){if(p.tag!==(t===tile.DELAY_BRANCH?2:3))return fail(5);p.wait=v*(t===tile.DELAY_B?2:1);}
  else if(t===tile.GATE){if(p.tag!==1||e.clock>=e.gateUntil)return fail(2);e.gatePass++;e.event=5;}
  else if([tile.TURN_A,tile.TURN_B1,tile.TURN_B2].includes(t)){p.dir=(p.dir+(v===1?3:v===2?1:0))&3;}
  else if(t===tile.RECV_A||t===tile.RECV_B){
   const receiver=t===tile.RECV_A?1:2;
   if(p.tag!==(receiver===1?1:3)||(receiver===1?e.arrivalA:e.arrivalB))return fail(5);
   const earlier=e.arrivalA||e.arrivalB;
   if(!earlier){if(receiver!==e.first)return fail(3);e.event=6;}
   else{const gap=e.clock-earlier;if(receiver===e.first||gap<e.minGap||gap>e.maxGap)return fail(3);}
   if(receiver===1)e.arrivalA=e.clock;else e.arrivalB=e.clock;e.lastArrival=receiver;
   if(earlier&&(!e.splits||!e.detected||!e.switchHits||!e.gatePass))return fail(5);
   e.packets[q.i]=empty();
  }
 }
 if(e.clock===1){const k=e.tiles.indexOf(tile.START_A);if(!add(k%W,Math.floor(k/W),e.aDir,1))return fail(4);e.spawned|=1;}
 if(e.clock===e.launch){const k=e.tiles.indexOf(tile.START_B);if(!add(k%W,Math.floor(k/W),e.bDir,3))return fail(4);e.spawned|=2;}
 const cnt=e.packets.filter(p=>p.active).length;
 if(e.arrivalA&&e.arrivalB){if(cnt||e.spawned!==3)return fail(5);e.phase=1;e.running=0;e.score=500+e.attempts*40;e.event=7;return finish();}
 if(e.clock>=32||(e.spawned===3&&!cnt))return fail(1);
 return finish();
}
function checkWin(s){
 assert.equal(s.phase,1);assert.equal(s.running,0);assert.equal(s.splits,1);assert.equal(s.detected,1);assert.equal(s.switchHits,1);assert.equal(s.gatePass,1);assert(s.holdTicks>0);assert.equal(s.count,0);assert(s.arrivalA>0&&s.arrivalB>0);const gap=s.first===1?s.arrivalB-s.arrivalA:s.arrivalA-s.arrivalB;assert(gap>=s.minGap&&gap<=s.maxGap);assert.equal(s.score,500+s.attempts*40);
}
const short=[0,0,1,1],start0=last(short),config=planSignalSettings(start0),startConfig=configureSignals(start0,config),batch=[32,...idle(40)];
for(let stage=0;stage<8;stage++){const start=[0,stage,0,0],init=last(start),settings=planSignalSettings(init),cmd=[...configureSignals(init,settings),...batch],end=record(start,cmd);checkWin(end);assert.equal(end.attempts,3);console.log('full junction',stage+1,'clock',end.clock,'A',end.arrivalA,'B',end.arrivalB,'gate until',end.gateUntil,'score',end.score);}
const win=record(short,[...startConfig,...batch]);checkWin(win);assert.equal(win.arrivalA,9);assert.equal(win.arrivalB,11);assert.equal(win.score,620);
const thumb=record(short,[...startConfig,32,...idle(4)]);assert.equal(thumb.clock,4);assert.equal(thumb.count,3);assert.equal(thumb.splits,1);assert.equal(thumb.detected,1);assert.equal(thumb.switchHits,0);assert.equal(thumb.gatePass,0);console.log('canonical actual packets',JSON.stringify(thumb));
const gate=record(short,[...startConfig,32,...idle(6)]);assert.equal(gate.switchHits,1);assert.equal(gate.gatePass,1);assert.equal(gate.gateUntil,7);assert.equal(gate.clock,6);
const bD=at(start0,tile.DELAY_B),br=at(start0,tile.DELAY_BRANCH),ta=at(start0,tile.TURN_A),b2=at(start0,tile.TURN_B2);
const wrongs=[[{...config,[bD]:0},3],[{...config,[br]:3},2],[{...config,[ta]:0},1],[{...config,[bD]:1,[b2]:0},4],[{...config,[bD]:0,[b2]:0,[ta]:0},5]];
for(const [target,why] of wrongs){
 const prep=configureSignals(start0,target),lost=record(short,[...prep,...batch,...batch,...batch]);assert.equal(lost.phase,2);assert.equal(lost.reason,why,'true distinct consequence');assert.equal(lost.attempts,0);assert.equal(lost.failures,3);
}
const wrongPrep=configureSignals(start0,{...config,[bD]:0}),failOnce=[...wrongPrep,...batch],failed=last(short,failOnce);
assert.equal(failed.attempts,2);assert.equal(failed.reason,3);const recovery=record(short,[...failOnce,...configureSignals(failed,config),...batch]);checkWin(recovery);assert.equal(recovery.score,580);assert.equal(recovery.failures,1);
const livePrep=configureSignals(start0,{...config,[ta]:0},ta),live=record(short,[...livePrep,32,...idle(4),...Array(config[ta]).fill(16),...idle(40)]);checkWin(live);assert.equal(live.liveEdits,config[ta]);
const holdPrep=configureSignals(start0,config,bD),waiting=record(short,[...holdPrep,32,...idle(2),16]);assert.equal(waiting.clock,3);assert.equal(waiting.settings[bD],4);assert.equal(waiting.packets.find(p=>p.tag===3).wait,5);const waited=record(short,[...holdPrep,32,...idle(2),16,...idle(40)]);checkWin(waited);assert.equal(waited.arrivalB,11);assert.equal(waited.liveEdits,1);
const simultaneousStart=[0,2,0,0],sim0=last(simultaneousStart),simSetup=configureSignals(sim0);const simultaneous=record(simultaneousStart,[...simSetup,32,...idle(7)]);assert.equal(simultaneous.clock,7);assert.equal(simultaneous.gateUntil,8);assert.equal(simultaneous.switchHits,1);assert.equal(simultaneous.gatePass,1);
const waitingIdle=record(short,idle(600));assert.equal(waitingIdle.phase,0);assert.equal(waitingIdle.running,0);assert.equal(waitingIdle.started,0);assert.equal(waitingIdle.batches,0);
const late=record(short,[...idle(500),...startConfig,...batch]);checkWin(late);assert(late.ticks>500);
const timed=record([0,0,1,0],idle(DEADLINE+20));assert.equal(timed.phase,3);assert.equal(timed.ticks,DEADLINE);assert.equal(timed.started,0);
const timedWin=record([0,0,1,0],[...startConfig,...batch]);checkWin(timedWin);assert(timedWin.ticks<DEADLINE);
const blocked=record(short,[1,2,4,8,2,2,16,...idle(5)]); // cursor-only or empty-cell edit must never send data
assert.equal(blocked.batches,0);assert.equal(blocked.splits,0);assert.equal(blocked.arrivalA,0);
for(let l=0;l<9;l++){let r=0x4d1c69+l;all.push([0,l,l===8?1:0,l%2]);for(let i=0;i<675;i++){r=(Math.imul(r,1664525)+1013904223)>>>0;all.push([1,r>>>19&63]);}}
const rows=trace(all);
for(let i=0;i<all.length;i++){
 const actual=decodeSignal(rows[i]),cmd=all[i];
 const expect=cmd[0]===0?initial(...cmd.slice(1)):oracle(decodeSignal(rows[i-1]),cmd[1]);
 assert.deepEqual(actual,expect,'independent topology/state/delay/timing '+i+' cmd '+cmd);
 assert(actual.attempts>=0&&actual.attempts<=3);
 if(actual.gatePass)assert(actual.switchHits>0);
 if(actual.phase===1)checkWin(actual);
}
if(wasmPath){const {instance}=await WebAssembly.instantiate(readFileSync(wasmPath),{}),w=instance.exports;for(let i=0;i<all.length;i++){const a=all[i];a[0]===0?w.signal_begin(...a.slice(1)):w.signal_tick(a[1]);assert.deepEqual(Array.from({length:FIELDS},(_,j)=>w.signal_get(j)),rows[i],'native/WASM exact '+i);}console.log('Exact native/WASM/chronology',rows.length,'x',FIELDS);}
else console.log('Native chronology oracle',rows.length,'x',FIELDS,'WASM pending');
console.log('Signal junction actual split, detector, branch-delay gate, two timed streams and both arrival orders, all five exact failure causes, true 3 attempt loss, live routing edits and nonretroactive delay, recovery, untimed late and timed clear; eight stages.');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [, ,exe,wasm]=process.argv;assert(exe&&wasm);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm),{}),c=instance.exports;
const calls=[],trace=[];const get=i=>c.reaper_get(i),plots=()=>Array.from({length:6},(_,i)=>Array.from({length:5},(_,j)=>get(24+i*5+j)));
function snap(){const v=Array.from({length:54},(_,i)=>get(i));assert(v[5]>=0&&v[5]<6);assert.equal(v[6],v[7]*3-v[8]*2);assert(v[8]<=3);
 for(const [phase,timer,span,serial] of plots())assert(phase>=0&&phase<=3&&timer>0&&timer<=span&&serial>=0);
 if(v[0]===1)assert(v[6]>=v[11]&&v[7]>=v[20]);if(v[0]===2)assert.equal(v[8],3);
 trace.push(v.join(','));return v;
}
let before;
function begin(t,s,v){calls.push('b '+[t,s,v].join(' '));c.reaper_begin(t,s,v);before=snap();}
function tick(b=0,e=0){const old=before;calls.push('t '+b+' '+e);c.reaper_tick(b,e);before=snap();if(old[0])assert.deepEqual(before,old);else if(e){assert.equal(before[0],3);assert.equal(before[4],old[4]);}else assert.equal(before[4],old[4]+1);}
function press(b){tick();tick(b);tick();}
function move(t){while(Math.floor(get(5)/3)!==Math.floor(t/3))press(8);while(get(5)%3!==t%3)press((t%3-get(5)%3+3)%3===1?2:1);assert.equal(get(5),t);}
function harvest(phase){for(let n=0;n<1800;n++){const p=plots(),q=p.map((x,i)=>({i,x})).filter(y=>y.x[0]===phase&&y.x[1]>10).sort((a,b)=>b.x[1]-a.x[1])[0];if(q){move(q.i);if(plots()[q.i][0]!==phase)continue;const [score,r,e]=[get(6),get(7),get(8)];press(16);if(phase===2)assert.deepEqual([get(6),get(7),get(8)],[score+3,r+1,e]);if(phase===1)assert.deepEqual([get(6),get(7),get(8)],[score-2,r,e+1]);return;}tick();}assert.fail('No requested growth state');}
function win(){for(let n=0;n<32&&!get(0);n++)harvest(2);assert.equal(get(0),1);}
for(let s=0;s<8;s++){begin(1,0,s);win();assert.equal(get(7),5);assert.equal(get(6),15);begin(0,s,s);win();assert.equal(get(7),6+s);assert.equal(get(6),18+s*3);
 begin(1,0,s);for(let k=0;k<3;k++){harvest(1);assert.equal(get(8),k+1);assert.equal(get(6),-2*(k+1));}assert.equal(get(0),2);
 begin(0,s,s);for(let k=0;k<3;k++)harvest(1);assert.equal(get(0),2);
}
begin(1,0,1);harvest(1);win();assert.equal(get(6),16);assert.equal(get(7),6);assert.equal(get(8),1);
begin(1,0,2);press(32);assert.equal(get(15),1);press(32);assert.equal(get(15),0);const pos=get(5);tick(1);assert.notEqual(get(5),pos);tick(1);assert.equal(get(21),1);for(let i=0;i<18;i++)tick(1);assert(get(21)>1);
begin(1,0,0);for(let i=0;i<2619;i++)tick();assert.equal(get(0),0);assert(get(9)>0);win();
begin(1,0,0);tick(0,1);assert.equal(get(0),3);tick(16);
begin(1,0,0);const green=plots().findIndex(p=>p[0]===1);move(green);while(plots()[green][0]===1&&plots()[green][1]>1)tick();assert.equal(plots()[green][1],1);tick(16);assert.equal(get(8),1);
begin(1,0,0);const mature=plots().findIndex(p=>p[0]===2);move(mature);while(plots()[mature][0]===2&&plots()[mature][1]>1)tick();assert.equal(plots()[mature][1],1);tick(16);assert.equal(get(7),1);
const receipt=JSON.parse(readFileSync('scripts/fixtures/banana-reaper-orchard-bell-thumb-receipt.json','utf8'));
begin(...receipt.begin);for(const input of receipt.inputs)tick(input);const names='status,stage,trial,variant,age,cursor,score,ripe,early,missed,combo,target,mistakeLimit,actions,prev,inspect,feedback,lastKind,bestCombo,count,goal,moves,repeat,lastPlot'.split(',');
assert.deepEqual({...Object.fromEntries(names.map((k,i)=>[k,get(i)])),plots:plots()},receipt.witness,'actual thumb native receipt');
const actual=spawnSync(exe,[],{encoding:'utf8',input:calls.join('\n')+'\n',maxBuffer:64*1024*1024});assert.equal(actual.status,0,actual.stderr);const lines=actual.stdout.trim().split('\n');assert.equal(lines.length,trace.length);for(let i=0;i<trace.length;i++)assert.equal(lines[i],trace[i],'native/WASM parity '+i);
console.log('PASS '+trace.length+' exact native/WASM transitions ×54; 8 short/full wins, 8+8 early-pick real failures, own maturity boundaries, recovery, observation, directional hold, host cut and late untimed.');

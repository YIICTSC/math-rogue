import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [, ,native,wasm]=process.argv;assert(native&&wasm);
const {instance}=await WebAssembly.instantiate(readFileSync(wasm),{}),c=instance.exports;
const calls=[],trace=[];let before;
const get=i=>c.tower_get(i),gaps=f=>Array.from({length:get(19)},(_,i)=>[get(24+i*6),get(25+i*6),get(26+i*6)]).filter(p=>p[0]===f);
const delta=(a,b)=>(b-a+180)%120-60,dist=(a,b)=>Math.abs(delta(a,b)),isGap=(f,x)=>gaps(f).some(p=>dist(x,p[1])<=p[2]-1);
function capture(){const state=Array.from({length:84},(_,i)=>get(i));trace.push(state.join(','));assert(state[5]>=0&&state[5]<120);assert(state[6]>=0&&state[6]<=state[7]);assert(state[11]>=0);assert(state[19]>=state[7]&&state[19]<=8);for(let f=1;f<=state[7];f++)assert(gaps(f).length>0,'at least one migrating primary floor opening');assert.equal(state[12],state[13]*100);return state;}
function begin(trial,stage,variant){calls.push('b '+[trial,stage,variant].join(' '));c.tower_begin(trial,stage,variant);before=capture();}
function tick(bits=0,expired=0){calls.push('t '+bits+' '+expired);const last=before;c.tower_tick(bits,expired);before=capture();if(last[0]){assert.deepEqual(before,last);return;}
 if(expired){assert.equal(before[0],3);assert.equal(before[4],last[4]);return;}
 assert.equal(before[4],last[4]+1);
 if(before[6]>last[6]){assert.equal(last[8],1);assert.equal(last[9],7);assert(isGap(before[6],before[5]),'ascending through actual opening');assert.equal(before[13],last[13]+1);}
 if(before[6]<last[6]){assert.equal(last[8],2);assert.equal(last[9],1);assert.equal(before[14],last[14]+1);assert.equal(before[11],last[11]-(before[6]===0?1:0));}
 else assert.equal(before[11],last[11]);
 if(before[0]===1)assert.equal(before[6],before[7]);if(before[0]===2){assert.equal(before[6],0);assert.equal(before[11],0);}
}
function run(n,b=0){for(let i=0;i<n&&!get(0);i++)tick(b);}
function ground(){for(let i=0;i<100&&get(8)!==0&&!get(0);i++)tick();return get(8)===0&&!get(0);}
function aim(f){for(let n=0;n<180&&!get(0);n++){if(get(8)!==0){tick();continue;}const x=get(5),p=gaps(f).sort((a,b)=>dist(x,a[1])-dist(x,b[1]))[0];const d=delta(x,p[1]);if(Math.abs(d)<=2)return true;tick(d>0?2:1);}return false;}
function rise(){assert(ground());assert(aim(get(6)+1));tick();tick(16);run(13);return get(0);}
function win(){for(let i=0;i<30&&!get(0);i++)rise();assert.equal(get(0),1);}
function dropToBottom(){assert.equal(get(6),1);run(42);for(let i=0;i<180&&!get(0)&&get(8)!==2;i++){if(!aim(1))break;tick();}run(60);assert.equal(get(6),0);}
for(let s=0;s<8;s++){begin(1,0,s);win();assert.equal(get(13),3);assert.equal(get(12),300);assert.equal(get(11),1);}
for(let s=0;s<8;s++){begin(0,s,s);win();assert.equal(get(6),7);assert.equal(get(13),7);assert.equal(get(12),700);}
for(let s=0;s<8;s++){begin(1,0,s);rise();assert.equal(get(6),1);dropToBottom();assert.equal(get(0),2);assert.equal(get(14),1);}
begin(0,0,0);for(let k=0;k<3;k++){rise();dropToBottom();assert.equal(get(11),2-k);}assert.equal(get(0),2);
begin(1,0,0);run(90,2);assert(get(23)>0,'side wrapping');const f1=gaps(1).map(x=>x[1]);run(365);assert(get(17)>=get(7));assert.notDeepEqual(gaps(1).map(x=>x[1]),f1);
let bad=0;while(isGap(1,get(5))&&bad++<100)tick(2);tick();tick(16);run(18);assert.equal(get(6),0);assert.equal(get(15),1);assert.equal(get(8),3);assert.equal(get(11),1);run(22);assert.equal(get(8),0);
begin(1,0,0);run(2619);assert.equal(get(0),0);assert(get(17)>0);win();assert.equal(get(12),300);
begin(1,0,2);run(37);tick(0,1);assert.equal(get(0),3);tick(16);assert.equal(get(0),3);
const nativeRun=spawnSync(native,[],{input:calls.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});assert.equal(nativeRun.status,0,nativeRun.stderr);const lines=nativeRun.stdout.trim().split('\n');assert.equal(lines.length,trace.length);
for(let i=0;i<trace.length;i++)assert.equal(lines[i],trace[i],'native/WASM at '+i);
console.log('PASS '+trace.length+' native/WASM exact transitions × 84 fields. Independently observed actual moving opening at ascent, real fall/life accounting, wrap/migration, head bump, 8 short and 8 full wins, 8+full genuine bottom losses, late untimed and host cutoff.');

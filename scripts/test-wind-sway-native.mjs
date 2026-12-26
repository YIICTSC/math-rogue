import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
import {fields,projectedOffset,readCore} from './fixtures/wind-sway-driver.mjs';
const [native,wasm]=process.argv.slice(2),e=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports;
const goals=[[3,3],[3,4],[4,4],[4,5],[4,4,4],[5,5],[5,6],[5,6,6],[3,3]];
const rd=(x,d)=>Math.sign(x)*Math.floor((Math.abs(x)+d/2)/d);const tri=(i)=>{const k=i%48;return k<12?k:k<36?24-k:k-48;};
let ref;const input=[],expect=[];
function calcOffset(i,age=ref.age){return i<0?0:rd(ref.amplitude*(i+1)*tri(age+ref.station*5),12*Math.max(1,ref.level));}
const cbase=()=>64+(ref.station%2?7:-7),surface=()=>56-ref.level*5,ww=()=>ref.stage>=6?18:20;
function evaluate(){
 ref.wind=(Math.floor(ref.level/2)+(ref.stage===8?1:Math.floor(ref.stage/2)))*Math.sign(tri(Math.floor(ref.age/2)+ref.station*11+7));
 const bad=ref.layerQuality.slice(0,ref.level).reduce((a,b)=>a+12-b,0);
 ref.amplitude=ref.level?Math.min(15,Math.floor((ref.level*2+bad+ref.stage%3+1)/3)):0;
 ref.sway=calcOffset(ref.level-1);ref.top=ref.level?ref.centres[ref.level-1]+ref.sway:cbase();
}
function resetStation(){
 Object.assign(ref,{target:goals[ref.stage][ref.station],level:0,capacity:0,quality:0,carrier:(cbase()-32)*16,dir:1,fallX:0,fallY:0,fall:0,brake:0,brakeLeft:26+(ref.stage===8?4:0),settle:0,centres:Array(8).fill(0),layerQuality:Array(8).fill(0)});
 ref.need=8*ref.target;evaluate();
}
function start(stage,trial,host){
 ref={phase:0,stage:trial?8:stage,trial,host:+!!host,age:0,station:0,stations:goals[trial?8:stage].length,attempts:0,spares:3,placed:0,perfect:0,miss:0,reason:0,score:0,guide:0};resetStation();
}
function fail(n){Object.assign(ref,{phase:2,reason:n});return 2;}
function score(){ref.score=100*ref.station+12*ref.placed+35*ref.perfect+2*ref.capacity+8*ref.spares;}
function advance(held,edge){
 if(edge&64||ref.phase)return ref.phase;
 ref.age++;
 if(ref.trial&&!ref.host&&ref.age>=1050)return fail(4);
 if(ref.settle){ref.settle--;if(!ref.settle){ref.station++;if(ref.station>=ref.stations){ref.phase=1;score();return 1;}resetStation();}return 0;}
 evaluate();
 ref.brake=+(!!(held&32)&&ref.brakeLeft>0);ref.brakeLeft-=ref.brake;
 const step=ref.brake?9:ref.stage===8?27:24+3*ref.stage;
 const pos=ref.carrier+ref.dir*step;
 if(pos>1792){ref.carrier=3584-pos;ref.dir=-1;}else if(pos<256){ref.carrier=512-pos;ref.dir=1;}else ref.carrier=pos;
 if((edge&16)&&!ref.fall){ref.fall=1;ref.fallX=ref.carrier;ref.fallY=240;ref.attempts++;}else if((edge&32)&&!(held&32))ref.guide^=1;
 if(!ref.fall)return 0;
 ref.fallX+=ref.wind*4;ref.fallY+=64;
 if(ref.fallY<(surface()-5)*16)return 0;
 ref.fall=0;evaluate();
 const delta=rd(ref.fallX,16)-ref.top,err=Math.abs(delta);
 if(err>ww()-5){ref.miss++;ref.spares--;return ref.spares<=0?fail(1):0;}
 const q=Math.max(0,12-err),center=(ref.level?ref.centres[ref.level-1]:cbase())+delta;
 ref.centres[ref.level]=center;ref.layerQuality[ref.level]=q;ref.level++;ref.placed++;ref.quality=q;ref.capacity+=q;ref.perfect+=+(err<=2);evaluate();
 if(Math.abs(center-cbase())+ref.amplitude>26||(ref.level>=3&&ref.amplitude>=12))return fail(2);
 if(ref.level>=ref.target){if(ref.capacity<ref.need)return fail(3);ref.settle=12;score();}return 0;
}
function snapshot(){
 return fields.map((k,i)=>i<29?ref[k]:i===29?cbase():i===30?surface():i===31?ww():i===32?ref.guide:i===33?ref.host:i<42?ref.centres[i-34]:i<50?ref.layerQuality[i-42]:calcOffset(i-50));
}
function record(op,a,b,c=0){
 let result;if(op===0){start(a,b,c);e.wind_begin(a,b,c);}else{result=advance(a,b);assert.equal(e.wind_tick(a,b),result,'tick code');}
 const row=snapshot().map(x=>x||0);assert.deepEqual(fields.map((_,i)=>e.wind_get(i)),row,'WASM/reference at '+input.length+' '+fields.find((_,i)=>e.wind_get(i)!==row[i]));input.push([op,+a,+b,+c].join(' '));expect.push(row.join(' '));return readCore(e);
}
const begin=(s=0,t=0,h=0)=>record(0,s,t,h),tick=(h=0,b=0)=>record(1,h,b);
let wins=[];
function until(fn,max=1600){for(let i=0;i<max;i++){let s=readCore(e);if(fn(s))return s;if(s.phase)throw Error('Unexpected phase '+JSON.stringify(s));tick();}throw Error('Wait budget exhausted '+JSON.stringify(readCore(e)));}
function drop(d=0,tol=2){const s=until(x=>!x.fall&&!x.settle&&Math.abs(projectedOffset(x)-d)<=tol);tick(16,16);return until(x=>!x.fall||x.phase);}
function clear(variant,trial,host,late=0){begin(variant,trial,host);for(let i=0;i<late;i++)tick();for(let n=0;n<24;n++){const s=readCore(e);if(s.phase){assert.equal(s.phase,1);assert.equal(s.station,s.stations);wins.push([variant,trial,host,s.age,s.placed,s.score]);return s;}if(s.settle){const a=until(x=>!x.settle||x.phase);if(a.phase)continue;}drop();}throw Error('Did not finish');}
for(let n=0;n<8;n++)clear(n,0,0);
clear(0,1,0);clear(0,1,1,1200);
begin(0,1,1);const straight=drop(0);begin(0,1,1);const offset=drop(10,1);assert.ok(offset.amplitude>straight.amplitude&&offset.capacity<straight.capacity,'off-centre contact must destabilize the next layer and lower capacity');
begin(0,1,1);for(let i=0;i<3;i++){until(s=>!s.fall&&Math.abs(projectedOffset(s))>32);tick(16,16);until(s=>!s.fall||s.phase);}assert.equal(e.wind_get(25),1,'three lost blocks');
begin(0,1,1);for(let i=0;i<3;i++){const s=drop(i%2? -8:8,1);if(s.phase)break;}assert.equal(e.wind_get(25),3,'low capacity');
begin(0,1,1);for(let i=0;i<3;i++){const s=drop(11,1);if(s.phase)break;}assert.equal(e.wind_get(25),2,'accumulated instability');
begin(0,1,0);for(let i=0;i<1050;i++)tick();assert.equal(e.wind_get(25),4,'native timer');
begin(0,1,1);let prev=e.wind_get(28),pos=e.wind_get(11);tick(32,32);assert.equal(e.wind_get(28),prev-1);assert.equal(Math.abs(e.wind_get(11)-pos),9);
let seed=0x33839;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;}
for(let n=0;n<180;n++){begin(n%8,n%3===0,n%2===0);for(let i=0;i<140;i++){const d=rand(),h=d%7===0?16:d%9===0?32:0;tick(h,h);if(e.wind_get(0)&&i>22)break;}}
const res=spawnSync(native,[],{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(res.status,0,res.stderr);const rows=res.stdout.trim().split('\n');assert.equal(rows.length,expect.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],expect[i],'native/reference line '+i);
console.log('WIND_NATIVE_ORACLE '+rows.length+' transitions × '+fields.length+' fields exact, 10 wins incl late untimed, lost modules, tilt, capacity, native timeout, brake');console.log(JSON.stringify(wins));

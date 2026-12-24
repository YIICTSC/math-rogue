import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {sprintPlans} from './fixtures/skybridge-sprint-driver.mjs';
const path=process.argv[2]??'public/arcade/skybridge-sort-sprint/core.wasm',native=process.argv[3];
const bytes=readFileSync(path),mod=new WebAssembly.Module(bytes),e=new WebAssembly.Instance(mod).exports;
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const raw=readFileSync('native-arcade/skybridge-sort-sprint/core.cpp','utf8');
const courses=raw.split('routes[]={')[1].split('};')[0].split('\n').filter(l=>l.includes('{')).map(l=>JSON.parse(l.trim().replace(/,$/,'').replaceAll('{','[').replaceAll('}',']')));
assert.equal(courses.length,9);
const p=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18];
let checks=0,current;
const tape=[],nativeReceipt=[];
const nscore=(x,d)=>Math.min(600,Math.max(0,x+d));
function S(w,short,host){const a=courses[w];return {track:a,phase:0,level:0,rail:1,gear:0,metres:0,points:24,stamps:0,hp:3,ev:0,serial:0,age:0,time:short&&!host?480:-1,active:0,gate:0,ob:0,pulse:0,held:0};}
function snap(m){const [end,quota,count,obstacles]=m.track;return [m.phase,m.level,m.rail,m.gear,m.metres,m.points,m.stamps,m.hp,m.ev,m.serial,m.age,m.time,quota,end,count,m.active,m.gate,obstacles,m.pulse];}
function ctrl(m,h){
 const emit=(x)=>{m.ev=x;m.serial++;};
 const d=(h&63)&~m.held;m.held=h&63;if(m.phase)return;
 m.age++;
 if(d===16&&m.gear<5){m.gear++;m.active=1;emit(1);}
 else if(d===32&&m.gear>0){m.gear--;emit(2);}
 else if(d===1&&m.rail>0){m.rail--;emit(3);}
 else if(d===2&&m.rail<2){m.rail++;emit(3);}
 else if(d===4&&m.gear>0&&m.level<2){m.level++;emit(4);}
 else if(d===8&&m.gear>0&&m.level>0){m.level--;emit(4);}
 if(m.active&&++m.pulse===24){
  m.pulse=0;const bonus=m.gear===0?-3:m.level===0&&m.gear<2?-5:1+m.gear*(1+m.level)+(m.gear>=4?2:0);m.points=nscore(m.points,bonus);
 }
 const [end,quota,n,count,gates,blocks]=m.track;
 if(m.gear){
  const target=m.metres+m.gear;
  for(;m.ob<count&&blocks[m.ob][0]<=target;m.ob++){
    const [z,a,b]=blocks[m.ob];if(a!==m.level||b!==m.rail)continue;
    m.hp--;m.gear--;m.points=nscore(m.points,-18);emit(7);
    if(!m.hp){m.phase=2;m.metres=z;m.ob++;emit(9);return;}
  }
  for(;m.gate<n&&gates[m.gate][0]<=target;m.gate++){
   const [,a,b,lo,hi]=gates[m.gate];if(a===m.level&&b===m.rail&&m.gear>=lo&&m.gear<=hi){m.stamps++;m.points=nscore(m.points,20+3*a);emit(5);}else emit(6);
  }
  m.metres=Math.min(target,end);
  if(m.metres===end){m.phase=(m.stamps===n&&m.points>=quota)?1:2;emit(m.phase===1?8:9);}
 }
 if(!m.phase&&m.time>0&&!--m.time){m.phase=3;emit(10);}
}
function rec(r){assert.deepEqual(p.map(i=>e.sprint_get(i)),snap(current));checks++;if(native)nativeReceipt.push([r,...Array.from({length:61},(_,i)=>e.sprint_get(i))].join(' '));}
function boot(stage,short,host){current=S(short?8:stage,short,host);e.sprint_begin(stage,short,host);if(native)tape.push('0 '+stage+' '+short+' '+host);rec(0);}
function tick(k=0){ctrl(current,k);const r=e.sprint_tick(k);if(native)tape.push('1 '+k);assert.equal(r,current.phase);rec(r);}
const get=i=>e.sprint_get(i);function tap(k){tick(k);tick(0);}
function set(i,target,a,b){for(let x=0;x<8&&get(i)!==target;x++)tap(get(i)<target?a:b);assert.equal(get(i),target);}
function align(d,l,v){if(!get(3))tap(16);set(1,d,4,8);set(2,l,2,1);set(3,v,16,32);}
function win(stage){
 for(const [i,s]of sprintPlans[stage].entries()){
  align(...s);
  for(let t=0;t<280&&get(16)<=i&&!get(0);t++)tick();
  assert.equal(get(6),i+1,'true gate '+i+' stage '+stage);
 }
 align(2,1,5);for(let t=0;t<500&&!get(0);t++)tick();
 assert.equal(get(0),1,'true win stage '+stage+' score '+get(5)+' quota '+get(12));
 return get(5);
}
for(let i=0;i<9;i++){
 boot(i,+ (i===8),1);
 if(i===8){for(let t=0;t<1300;t++)tick();assert.equal(get(0),0);assert.equal(get(11),-1);}
 console.log('actual route '+i+', score '+win(i)+' at tick '+get(10));
}
boot(0,1,0);for(let i=0;i<480;i++)tick();assert.equal(get(0),3);
boot(0,1,1);align(0,0,1);for(let i=0;i<26;i++)tick();assert.equal(get(5),19,'slow lower track bleeds five');
boot(0,1,1);align(2,0,1);for(let i=0;i<26;i++)tick();assert.equal(get(5),28,'exact same pace on upper track earns four');
boot(0,1,1);for(const [i,s] of sprintPlans[8].entries()){align(...s);for(let t=0;t<300&&get(16)<=i&&!get(0);t++)tick();assert.equal(get(6),i+1);}
align(0,0,1);set(3,0,16,32);for(let i=0;i<1300;i++)tick();assert.equal(get(5),0);assert.equal(get(0),0);align(0,0,5);
for(let t=0;t<300&&!get(0);t++)tick();assert.equal(get(6),2);assert.equal(get(0),2,'score at finish matters even when both tags were scanned');
boot(0,1,1);align(2,1,5);for(let j=0;j<300&&!get(0);j++)tick();assert.equal(get(0),2);assert.equal(get(6),0);
boot(0,1,1);tap(16);for(let i=0;i<3;i++){
 while(!get(3)&&!get(0))tap(16);
 const x=get(7);for(let t=0;t<290&&get(7)===x&&!get(0);t++)tick();
}assert.equal(get(0),2);assert.equal(get(7),0);
let seed=76139;const a=[0,1,2,4,8,16,32,3,48,21,15,111];function rng(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
for(let stage=0;stage<9;stage++)for(let r=0;r<9;r++){boot(stage,+(stage===8),r%2);for(let i=0;i<130;i++){tick(a[rng()%a.length]);if(i%4!==0)tick();}}
if(native){
 const c=spawnSync(native,[],{input:tape.join('\n')+'\n',encoding:'utf8',maxBuffer:18_000_000});assert.equal(c.status,0,c.stderr);
 const actual=c.stdout.trimEnd().split('\n');assert.equal(actual.length,nativeReceipt.length);
 for(let i=0;i<actual.length;i++)assert.equal(actual[i],nativeReceipt[i],'native trace '+i);
}
console.log('PASS '+checks+' independent '+p.length+'-field model/WASM events'+(native?' and raw native/WASM 62-field states':'')+', all nine true routes, tests for slow/upper score, ordinary and late unlimited, missed score/flags and triple real collisions.');
console.log('WASM '+bytes.length+'B '+createHash('sha256').update(bytes).digest('hex'));

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const m=await WebAssembly.instantiate(await readFile(wasm),{}),w=m.instance.exports;
const names=['phase','age','gear','target','shift','speed','rpm','heat','faults','distance','goal','rival','shifts','score','reason','stage','short','host','maxGear','duel','last','clutch','power','peak','cool','hMode','shiftMax'];
const commands=[], expected=[];
let s;
const snapshot=()=>names.map(k=>s[k]);
function begin(stage,short,host){
 stage=Math.min(7,Math.max(0,stage));
 s=Object.fromEntries(names.map(x=>[x,0]));
 Object.assign(s,{stage,short:+!!short,host:+!!host,gear:1,target:1,goal:short?1650:2250+280*stage,maxGear:stage>=4&&!short?5:4,duel:!short&&(stage%2===1)?1:0,hMode:stage>=4&&!short?1:0,shiftMax:short?9:10+Math.floor(stage/3)});
 commands.push('b '+[stage,short,host].join(' '));w.radical_begin(stage,short,host);compare();
}
function compare(){const a=names.map((_,i)=>w.radical_get(i)),b=snapshot();assert.deepEqual(a,b,'WASM differs from reference at '+commands.length);expected.push(b.join(','));}
const finish=(phase,reason)=>{s.phase=phase;s.reason=reason;if(phase===1)s.score=Math.max(1,1200+40*s.shifts-2*s.heat-90*s.faults-Math.floor(s.age/3)+Math.floor(Math.max(0,s.distance-s.rival)/10));};
function reference(held,edge){
 if(s.phase)return;
 held&=63;edge&=63;
 s.age+=1;s.last=held;s.clutch=Number(Boolean(held&16));s.power=Number(Boolean(held&32));
 if(s.shift>0){
  if(!s.clutch){s.faults+=1;s.shift=0;s.target=s.gear;s.heat=Math.min(100,s.heat+15);s.speed=Math.max(0,s.speed-12);}
  else{ s.shift-=1;if(s.shift===0){s.gear=s.target;s.shifts+=1;} }
 }else if(s.clutch){
  let d=s.gear;
  if(s.hMode){
   if(edge&1){if(d>2)d-=2;}
   else if(edge&2){if(d+2<=s.maxGear)d+=2;}
   else if(edge&4){if(d%2===0)d-=1;}
   else if(edge&8){if(d%2&&d<s.maxGear)d+=1;}
  }else if(edge&4){d=Math.min(s.maxGear,d+1);}else if(edge&8){d=Math.max(1,d-1);}
  if(d!==s.gear){s.target=d;s.shift=s.shiftMax;}
 }
 const cap=20+s.gear*16,torque=[0,5,4,3,2,2][s.gear];
 if(s.power&&!s.clutch&&!s.shift){
  s.speed=Math.min(cap,s.speed+torque);s.rpm=Math.min(100,14+Math.floor(s.speed*100/cap));
  if(s.rpm>=82)s.heat=Math.min(100,s.heat+1+Math.floor((s.rpm-82)/9)+(s.gear>=4?1:0));
  else if(s.heat>0&&s.age%5===0)s.heat-=1;
 }else{
  s.speed=Math.max(0,s.speed-(s.clutch?1:2));s.rpm=Math.max(0,s.rpm-5);
  if(!s.power){s.heat=Math.max(0,s.heat-3);s.cool+=1;}
  else if(s.age%4===0)s.heat=Math.max(0,s.heat-1);
 }
 s.peak=Math.max(s.peak,s.heat);s.distance+=Math.floor(s.speed/4);
 if(s.duel)s.rival+=s.age<25?1:7+Math.floor(s.stage/2);
 if(s.faults>=3)finish(2,2);
 else if(s.heat>=100)finish(2,1);
 else if(s.distance>=s.goal){if(s.shifts<2)finish(2,4);else if(s.duel&&s.rival>=s.goal)finish(2,3);else finish(1,0);}
 else if(s.duel&&s.rival>=s.goal)finish(2,3);
}
function step(held=0,edge=0,n=1){for(let i=0;i<n;i++){const k=i?0:edge;reference(held,k);commands.push('t '+held+' '+k);assert.equal(w.radical_tick(held,k),s.phase);compare();}}
function shift(dir,good=true){step(16|dir,dir);if(good)step(16,0,s.shiftMax+1);step(0);}
function win(stage,short,host){
 begin(stage,short,host);let d=s.hMode?2:4;shift(d);shift(d);assert.equal(s.shifts,2);let power=false;
 for(let i=0;i<2000&&!s.phase;i++){if(power&&s.heat>=53)power=false;else if(!power&&s.heat<=27)power=true;step(power?32:0);}
 assert.equal(s.phase,1,'win stage '+stage+' heat/distance/age '+[s.heat,s.distance,s.age,s.rival].join('/'));assert.ok(s.score>0&&s.distance>=s.goal&&s.shifts>=2);return s.age;
}
for(let stage=0;stage<8;stage++)win(stage,0,1);
const shortAge=win(0,1,1);assert.ok(shortAge<600);begin(0,1,1);step(0,0,1080);assert.equal(s.phase,0);assert.equal(s.distance,0);shift(4);shift(4);let power=false;for(let i=0;i<1000&&!s.phase;i++){if(power&&s.heat>=53)power=false;else if(!power&&s.heat<=27)power=true;step(power?32:0);}assert.equal(s.phase,1);assert.ok(s.age>1080);
begin(0,1,1);step(32,32,170);assert.equal(s.reason,1);assert.equal(s.phase,2);const frozen=snapshot();step(0,0,20);assert.deepEqual(snapshot(),frozen);
begin(0,1,1);for(let i=0;i<3;i++)shift(4,false);assert.equal(s.reason,2);assert.equal(s.phase,2);
begin(1,0,1);step(0,0,1000);assert.equal(s.reason,3);assert.equal(s.phase,2);
begin(0,1,1);step(16|4,4,1);assert.ok(s.shift);step(0);assert.equal(s.gear,1);assert.equal(s.faults,1);
begin(0,1,1);step(4,4);assert.equal(s.shift,0);step(32,32,15);const heatBefore=s.heat;const coolBefore=s.cool;step(0,0,8);assert.equal(s.cool-coolBefore,8);assert.equal(s.heat,Math.max(0,heatBefore-24));assert.ok(heatBefore>0);
let rng=0x21e7cbed;const rand=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
for(let scene=0;scene<64;scene++){begin(scene%8,scene%3===0?1:0,scene%2);let held=0;for(let j=0;j<440;j++){const next=(rand()&7)===0?rand()&63:held;step(next,next&~held);held=next;}}
const n=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trim().split('\n'),expected,'native states diverged');
console.log('Verified',commands.length,'states ×',names.length,'fields, full8 / short / late Jikkuri / natural heat, clutch and rival loss');

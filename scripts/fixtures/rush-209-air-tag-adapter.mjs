import assert from 'node:assert/strict';
import {fields as airFields,AirTagReference} from './air-tag-reference.mjs';
import {makeAirTagDriver,controls as airKeys,rival as airRival,inputFor as airInput} from './air-tag-driver.mjs';
export function airTagAdapter(o){
 const read=k=>o.host.getAttribute('data-air-tag-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'air tag '+k+'='+v);
 const probe=()=>o.host.evaluate((el,fs)=>Object.fromEntries(fs.map(k=>[k,Number(el.getAttribute('data-air-tag-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),airFields);
 function expected(before,held,edge){
  const r=new AirTagReference();r.begin(before.stage,+(before.stage===8),before.host);
  for(const k of airFields.slice(0,34))r.s[k]=before[k];
  for(let i=0;i<2;i++)for(const k of ['State','X','Y','Vx','Vy','Life','Dir','Kind','Tags','Collected','Revived','Cool'])r.rivals[i][k]=before['r'+i+k];
  r.tick(held,edge);return r.values();
 }
 const tap=async mask=>{const off=await o.hold(mask);await off();};
 async function tick(held=0,edge=0){
  const before=await probe(),mask=held|edge,release=mask?await o.hold(mask):null;
  try{for(let i=0;i<9;i++){await o.advance(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase){
   assert.equal(s.age,before.age+1,'one actual native air tag tick');
   assert.deepEqual(airFields.map(k=>s[k]),expected(before,mask,mask),'actual simultaneous controls match independent relative-contact physics');
   if(s.tags>before.tags){assert(s.lastGap>=6&&s.lastGap<=26&&s.lastDx<=20);assert.equal(s.releases,s.tags);}
   if(s.marks>before.marks){assert([0,1].some(i=>airRival(before,i,'State')===2&&airRival(s,i,'State')===3));assert(s.py<=16);}
   return s;
  }}assert.fail('No real air tag tick at '+before.age);}
  finally{if(release)await release();}
 }
 const d=makeAirTagDriver(probe,tick);
 async function press(k){
  const old=[await read('scene'),await read('stage'),await read('phase')].join('/');
  await tap(k);for(let i=0;i<12;i++){await o.advance(17);if([await read('scene'),await read('stage'),await read('phase')].join('/')!==old)return;}
  if(k===16||k===32)assert.fail('Actual air-tag menu action did not change '+old);
 }
 function checkWin(s){
  assert.equal(s.phase,1);assert.equal(s.marks,2);assert.equal(s.markerBits,3);assert.equal(s.r0State,3);assert.equal(s.r1State,3);
  assert.equal(s.r0Collected,1);assert.equal(s.r1Collected,1);assert(s.tags>=2&&s.settles>=2);assert.equal(s.score,200+5*s.wind+20*s.attempts);return s;
 }
 async function win(){return checkWin(await d.finish());}
 async function partial(){const s=await d.firstTag();assert.equal(s.phase,0);assert.equal(s.tags,1);assert.equal(s.marks,0);assert.equal(s.r0State,1);assert(s.lastGap>=6&&s.lastGap<=26&&s.lastDx<=20);assert(s.r0Vy<0&&s.r0Y>0);return s;}
 async function groundSameHeight(){
  await d.wait(s=>!s.ready);for(let n=0;n<7;n++)await d.step(1);
  const equal=await d.wait(s=>s.misses>0);assert.equal(equal.px,40);assert.equal(equal.lastGap,0);assert.equal(equal.lastDy,0);assert.equal(equal.equalHits,1);assert.equal(equal.tags,0);assert.equal(equal.marks,0);
  // Leave the corner after the exact equal contact; the actual other
  // low contacts naturally finish before the ordinary host deadline.
  for(let n=0;n<7;n++)await d.step(2);return equal;
 }
 async function holdEdge(){
  await d.wait(s=>!s.ready);const before=await probe(),release=await o.hold(16);
  try{await o.advance(800);}finally{await release();}
  const s=await probe();assert.equal(s.flaps,before.flaps+1);assert.equal(s.wind,before.wind-1);assert.equal(s.tags,0);assert.equal(s.marks,0);return s;
 }
 async function away(){
  await d.wait(q=>!q.ready);let s=await probe();for(let i=0;i<65&&s.px<472&&!s.phase;i++)s=await d.step(2);
  assert.equal(s.px,472);assert.equal(s.marks,0);assert.equal(s.tags,0);assert.equal(s.attempts,3);return s;
 }
 async function expiry(){
  const a=await partial();let s=await d.step(34);assert.equal(s.r0State,1);assert(s.r0Y<a.r0Y);assert.equal(s.r0X,a.r0X+a.r0Vx);
  for(let i=0;i<140&&!s.revives&&!s.phase;i++){s=await d.step(34);if(s.r0State===2){assert.equal(s.r0Y,0);assert.equal(s.marks,0);}}
  assert.equal(s.revives,1);assert.equal(s.phase,0);assert.equal(s.r0State,0);assert.equal(s.r0Collected,0);assert.equal(s.marks,0);assert.equal(s.tags,1);assert.equal(s.px,472);
  const x=s.r0X;s=await d.step(0);assert.notEqual(s.r0X,x,'real reactivated rival resumes motion');
  return s;
 }
 async function exhaust(){
  let s=await probe();
  for(let i=0;i<100&&!s.phase&&s.wind;i++)s=await d.step(i%2?0:16);
  for(let i=0;i<60&&!s.phase;i++)s=await d.step(32);
  assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.wind,0);assert.equal(s.attempts,3);assert.equal(s.marks,0);assert.equal(s.score,0);assert(s.peakY>100);return s;
 }
 async function lose(k='idle'){
  if(k==='expiry'){await expiry();const s=await exhaust();assert.equal(s.tags,1);assert.equal(s.revives,1);return s;}
  if(k==='wind'){await away();const s=await exhaust();assert.equal(s.tags,0);return s;}
  if(k==='equal')await groundSameHeight();else if(k==='held-edge')await holdEdge();else assert.equal(k,'idle');
  const s=await d.wait(q=>q.phase!==0);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.attempts,0);assert.equal(s.tags,0);assert.equal(s.marks,0);assert.equal(s.score,0);
  if(k==='idle')assert(s.lowHits>0&&s.equalHits>0);return s;
 }
 let inspection=null;
 async function releaseInspection(){if(inspection){const f=inspection;inspection=null;await f();}}
 async function safeInspection(ms,release=true){
  const before=await probe();assert(before.ready>0,'only real preparation is safe to inspect');
  if(!inspection)inspection=await o.hold(32);
  try{await o.advance(ms);const s=await probe();assert.equal(s.phase,0);assert.equal(s.preview,1);assert.equal(s.ready,before.ready);assert.equal(s.tags,0);assert.equal(s.flaps,0);assert.equal(s.marks,0);assert.equal(s.r0X,before.r0X);assert.equal(s.r1X,before.r1X);return s;}
  finally{if(release)await releaseInspection();}
 }
 async function lateHold(){const a=await probe(),s=await safeInspection(62_500,true);assert(s.age-a.age>=1200);return s;}
 async function negative(k){assert.equal(k,'host-clock');return safeInspection(100,false);}
 async function canonicalFrame(){
  const fresh=await probe();assert.equal(fresh.stage,8);assert.equal(fresh.host,1);assert.equal(fresh.flaps,0);assert.equal(fresh.px,96);assert.equal(fresh.tags,0);
  const s=await partial(),r=new AirTagReference();r.begin(0,1,1);let lastA=false;
  while(!r.s.tags){const q=Object.fromEntries(airFields.map((k,i)=>[k,r.values()[i]])),m=airInput(q,lastA);r.tick(m,m&16);lastA=!!(m&16);}
  assert.deepEqual(airFields.map(k=>s[k]),r.values(),'actual official canonical high-tag release vector');
  assert.equal(s.age,50);assert.equal(s.px,176);assert.equal(s.py,66);assert.equal(s.r0X,194);assert.equal(s.r0Y,43);assert.equal(s.lastGap,23);assert.equal(s.lastDx,18);assert.equal(s.r0State,1);assert.equal(s.marks,0);return s;
 }
 return {...d,read,n,want,probe,snapshot:probe,tick,press,partial,win,lose,expiry,exhaust,groundSameHeight,holdEdge,lateHold,negative,releaseInspection,canonicalFrame};
}
export const airTagMode={
 shell:'.air-tag-relay',attr:'data-air-tag-',control:'data-air-tag-control',title:'[data-air-tag-scene="title"]',
 id:'gym/pocket-air-tag-relay',type:'airtag',titleName:'Joustish (rules reference)',author:'wuuff',
 titleDisplay:'Air Tag Relay',driver:airTagAdapter,save:'learning-rogue:air-tag-relay:v1',keys:airKeys,audioSilent:true,cut:'cut',
 shortMs:20_000,lateMs:62_500,fullKind:'airtag',progressBeforeWait:false,
 trials:['idle','equal','wind','held-edge','expiry','host-clock'],nativeFails:['idle','equal','wind','held-edge','expiry'],qualifiedTests:['expiry'],
 ready:async g=>{await g.want('stage',8);await g.want('phase',0);await g.want('marks',0);await g.want('tags',0);await g.want('flaps',0);await g.want('attempts',3);},
 quiet:g=>g.want('host',1),ordinaryQuiet:g=>g.want('host',1),play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
 lateHold:g=>g.lateHold(),negative:(g,k)=>g.negative(k),canonical:g=>g.canonicalFrame()
};
export function assertAirTagFullSave(save,pts,age,ribbons){
 const zeros=Array(7).fill(0);assert.equal(save.open,2);assert.equal(save.best,pts);
 assert.deepEqual(save.scores,[pts,...zeros]);assert.deepEqual(save.ticks,[age,...zeros]);assert.deepEqual(save.ribbons,[ribbons,...zeros]);
 assert.equal(pts,365);assert.equal(ribbons,2);
}


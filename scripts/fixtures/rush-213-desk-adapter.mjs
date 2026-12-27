import assert from 'node:assert/strict';
import {fields as deskFields,DeskReference,module as deskModule} from './instruction-desk-reference.mjs';
import {makeDeskDriver,controls as deskKeys,choice as deskChoice,history as deskHistory,page as deskPage} from './instruction-desk-driver.mjs';
export function instructionDeskAdapter(o){
 const read=k=>o.host.getAttribute('data-desk-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'desk '+k+'='+v);
 const probe=()=>o.host.evaluate((el,fs)=>Object.fromEntries(fs.map(k=>[k,Number(el.getAttribute('data-desk-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase())))])),deskFields);
 const vector=s=>deskFields.map(k=>s[k]);
 function verify(before,after,held,edge,elapsed=1){const r=new DeskReference();r.restore(before);for(let i=0;i<elapsed;i++)r.tick(i?0:held,i?0:edge);assert.deepEqual(vector(after),r.values(),'actual UI FIFO/physical page transaction oracle');}
 const tap=async k=>{const release=await o.hold(k);await release();};
 async function tick(held=0,edge=0){
  const before=await probe(),mask=held|edge,release=mask?await o.hold(mask):null;
  try{for(let i=0;i<9;i++){await o.advance(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase){assert.equal(s.age,before.age+1);verify(before,s,mask,mask);return s;}}assert.fail('No live desk tick at '+before.age);}
  finally{if(release)await release();}
 }
 async function advanceFrames(k){
  const before=await probe();await o.advance(k*50);let after=await probe();if(!after.phase&&after.age===before.age){await o.advance(17);after=await probe();}
  const elapsed=after.age-before.age;assert(elapsed>=0&&elapsed<=k+1,'actual elapsed inert native frames');verify(before,after,0,0,elapsed);return after;
 }
 const d=makeDeskDriver(probe,tick,advanceFrames);
 async function press(k){
  const old=[await read('scene'),await read('stage'),await read('phase')].join('/');
  await tap(k);for(let i=0;i<12;i++){await o.advance(17);if([await read('scene'),await read('stage'),await read('phase')].join('/')!==old)return;}
  if(k===16||k===32)assert.fail('Actual desk menu action did not change '+old);
 }
 function checkWin(s){
  assert.equal(s.phase,1);assert.equal(s.completed,2);assert.equal(s.correct,2*s.count);assert.equal(s.missed,0);assert.equal(s.wrong,0);assert.equal(s.integrity,3);
  assert.equal(s.valid0,s.count/2);assert.equal(s.valid1,s.count/2);assert.equal(s.score,20*s.seals+30*s.integrity+10*(s.valid0+s.valid1));
  for(let id=0;id<s.count;id++){const indexes=[0,1].map(t=>Array.from({length:s.count},(_,i)=>i).find(i=>deskHistory(s,t,i,'Id')===id));assert(indexes.every(i=>i!==undefined));assert.notEqual(deskHistory(s,0,indexes[0],'Compatible'),deskHistory(s,1,indexes[1],'Compatible'));assert.notEqual(deskHistory(s,0,indexes[0],'Mark'),deskHistory(s,1,indexes[1],'Mark'));}
  return s;
 }
 async function win(){return checkWin(await d.finish());}
 async function partial(){const s=await d.tray();assert.equal(s.phase,0);assert.equal(s.state,2);assert.equal(s.completed,1);assert.equal(s.tray,0);assert.equal(s.correct,s.count);assert.equal(s.valid0,s.count/2);assert.equal(s.missed,0);assert.equal(s.wrong,0);return s;}
 async function idleFinish(){
  let s=await probe();for(let i=0;i<50&&!s.phase&&s.state!==2;i++)s=await advanceFrames(Math.max(1,s.remaining));
  assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.score,0);return s;
 }
 async function lose(k='idle'){
  if(k==='wrong'){
   for(const [i,mark] of [[0,8],[1,4],[2,4]]){
    let s=await probe();if(s.state!==0)s=await d.wait(q=>q.state===0);assert.notEqual(mark,deskChoice(s));await d.mark(mark);s=await d.waitLoad(i+1);assert.equal(s.wrong,i+1);assert.equal(s.integrity,2-i);assert.equal(s.seals,4);assert.equal(s.missed,0);
    assert.equal(deskPage(s,0,i,'Kind'),i===0?4:3);
    if(i===0){assert.equal(deskPage(s,0,i,'A'),0);assert.equal(deskPage(s,0,i,'B'),0);}
    else assert(deskPage(s,0,i,'A')>deskPage(s,0,i,'B'));
   }
   const s=await probe();assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.integrity,0);assert.equal(s.score,0);return s;
  }
  if(k==='jam'){
   let s=await probe();while(s.loads<3)s=await advanceFrames(Math.max(1,s.remaining));
   assert.equal(s.pageCount,3);assert.equal(s.missed,3);assert.equal(deskPage(s,0,2,'Id'),3);await d.wait(q=>q.state===0);assert.equal(await n('slot'),2);
   await d.mark(8);s=await d.waitLoad(4);assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.overflow,1);assert.equal(s.integrity,2);assert.equal(deskPage(s,0,2,'Id'),2);assert.equal(deskPage(s,0,2,'Kind'),4);assert.equal(s.valid,1);return s;
  }
  if(k==='late'){
   await d.mark(4);let s=await d.step(8);s=await d.step(4);assert.equal(s.accepted,1);assert.equal(s.duplicate,2);assert.equal(s.mark,1);assert.equal(s.seals,4);
   s=await d.waitLoad(1);assert.equal(s.state,1);assert.equal(s.correct,1);assert.equal(s.seals,6);
   s=await d.step(4);assert.equal(s.late,1);assert.equal(s.accepted,1);assert.equal(deskHistory(s,0,0,'Mark'),1);
   s=await d.wait(q=>q.state===0);assert.equal(s.slot,1);assert.equal(s.mark,0);assert.equal(s.accepted,1);
   s=await idleFinish();assert.equal(s.accepted,1);assert.equal(s.correct,1);assert.equal(s.missed,3);assert.equal(s.integrity,3);return s;
  }
  if(k==='preview'){
   const a=await probe(),s=await d.step(32);assert.equal(s.preview,1);assert.equal(s.remaining,a.remaining-1);assert.equal(s.accepted,0);
  }else assert.equal(k,'idle');
  const first=await d.waitLoad(1);assert.equal(first.autoLoads,1);assert.equal(first.seals,3);assert.equal(first.integrity,3);assert.equal(first.wrong,0);assert.equal(deskPage(first,0,0,'Kind'),2);assert.equal(deskPage(first,0,0,'Id'),0);assert.equal(first.accepted,0);
  const s=await idleFinish();assert.equal(s.missed,4);assert.equal(s.accepted,0);assert.equal(s.integrity,3);assert.equal(s.seals,0);assert.equal(s.overflow,1);return s;
 }
 async function lateHold(){
  const before=await partial(),pages=deskFields.filter(k=>k.startsWith('p0_')).map(k=>before[k]);
  await o.advance(62_500);const s=await probe();assert(s.age-before.age>=1200);assert.equal(s.state,2);assert.equal(s.phase,0);assert.equal(s.loads,before.loads);assert.equal(s.seals,before.seals);assert.deepEqual(deskFields.filter(k=>k.startsWith('p0_')).map(k=>s[k]),pages);
  // Actual no-deadline waiting changes only age.
  assert.deepEqual({...s,age:before.age},before);return s;
 }
 async function canonicalFrame(){
  const fresh=await probe();assert.equal(fresh.stage,8);assert.equal(fresh.host,1);assert.equal(fresh.loads,0);assert.equal(fresh.accepted,0);assert.equal(fresh.goal,1);
  await d.sortOne();await d.sortOne();const s=await d.wait(q=>q.state===0);
  const r=new DeskReference();r.begin(0,1,1);while(!(r.s.loads===2&&r.s.state===0)){const q=Object.fromEntries(deskFields.map((k,i)=>[k,r.values()[i]])),k=deskChoice(q);r.tick(k,k);}
  assert.deepEqual(vector(s),r.values(),'actual official canonical FIFO and real output vector');
  assert.equal(s.age,128);assert.equal(s.slot,3);assert.equal(s.loads,2);assert.equal(s.seals,8);assert.equal(s.valid0,1);assert.equal(s.mark,0);assert.equal(deskPage(s,0,0,'Id'),0);assert.equal(deskPage(s,0,0,'Valid'),1);
  return s;
 }
 return {...d,read,n,want,probe,snapshot:probe,tick,press,advanceFrames,partial,win,lose,lateHold,canonicalFrame};
}
export const deskMode={
 shell:'.instruction-sorting-desk',attr:'data-desk-',control:'data-desk-control',title:'[data-desk-scene="title"]',
 id:'lab/pocket-instruction-sorting-desk',type:'instructiondesk',titleName:'AI_Arduboy (rules reference)',author:'Physics-Dude',
 titleDisplay:'Instruction Sorting Desk',driver:instructionDeskAdapter,save:'learning-rogue:instruction-sorting-desk:v1',keys:deskKeys,audioSilent:true,cut:'cut',
 shortMs:40_000,lateMs:62_500,fullKind:'instructiondesk',progressBeforeWait:true,
 trials:['idle','wrong','jam','late','preview','host-clock'],nativeFails:['idle','wrong','jam','late','preview'],qualifiedTests:['wrong','jam','late','host-clock'],
 ready:async g=>{await g.want('stage',8);await g.want('phase',0);await g.want('state',0);await g.want('slot',0);await g.want('accepted',0);await g.want('loads',0);await g.want('seals',4);await g.want('integrity',3);await g.want('window',60);},
 quiet:g=>g.want('host',1),ordinaryQuiet:g=>g.want('host',1),play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
 lateHold:g=>g.lateHold(),canonical:g=>g.canonicalFrame()
};
export function assertDeskFullSave(save,pts,s){
 const zeros=Array(7).fill(0);assert.equal(save.open,2);assert.equal(save.best,pts);assert.equal(pts,710);
 assert.deepEqual(save.scores,[pts,...zeros]);assert.deepEqual(save.ticks,[s.age,...zeros]);
 const report={seals:s.seals,integrity:s.integrity,valid:[s.valid0,s.valid1],pages:[0,1].map(t=>Array.from({length:4},(_,i)=>['Id','A','B','Valid','Kind'].map(k=>deskPage(s,t,i,k))).filter(p=>p[0]>=0))};
 assert.deepEqual(save.reports,[report,...Array(7).fill(null)]);
 assert.deepEqual(report.valid,[3,3]);assert.equal(report.seals,28);assert.equal(report.integrity,3);
}


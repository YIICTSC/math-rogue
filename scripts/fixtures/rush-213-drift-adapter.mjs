import assert from 'node:assert/strict';
import {driftDriver,driftSave,keys} from './drifting-footbridge-driver.mjs';

export function driftingFootbridgeAdapter(o){
 const d=driftDriver(o.page,o.host,{touch:o.touch}),read=d.attr,n=d.val,want=d.want;
 async function attached(s,id){
  assert.equal(s.attach,id);assert.equal(s.hop,0);assert.equal(s.x,s['p'+id]+s.offset);assert(Math.abs(s.offset)<=s['w'+id]);
 }
 async function win(){
  const s=await d.win();assert.equal(s.phase,1);assert.equal(s.marks,3);assert.equal(s.markcount,2);assert.equal(s.banks,2);assert.equal(s.opposite,2);assert.equal(s.active,0);
  assert(s.carried>0&&s.used===2&&s.cleared===2&&s.buffered>=4&&s.ignored>=4&&s.hops===8&&s.landings===8&&s.dup===2&&s.reject>=2);
  assert(s.x>=s.padl&&s.x<=s.padr&&s.score>0);return s;
 }
 async function lose(kind){
  if(kind==='one-mark'){const one=await d.middle();assert.equal(one.markcount,1);assert.equal(one.phase,0);assert.equal(one.active,0);
   const s=await d.lose('skipmark');assert.equal(s.reason,5);assert.equal(s.marks,1);assert.equal(s.banks,1);assert.equal(s.score,0);return s;}
  const s=await d.lose(kind);assert.equal(s.phase,2);assert.equal(s.score,0);
  if(kind==='missing'){assert.equal(s.reason,1);assert.equal(s.missed,1);assert(Math.abs(s.x-s.p0)>s.w0);}
  else if(kind==='scroll'){assert.equal(s.reason,3);assert(s.front>=s.y&&s.carried>0&&s.sinks===0);}
  else if(kind==='sinklanding'){assert.equal(s.reason,2);assert.equal(s.sunk,1);assert.equal(s.sinklanding,1);assert(Math.abs(s.x-s.p1)<=s.w1);}
  else if(kind==='sink'){assert.equal(s.reason,2);assert.equal(s.sunk,1);assert.equal(s.sinklanding,0);assert(s.occupied>=s.maxlife-2);}
  else{assert.equal(kind,'skipmark');assert.equal(s.reason,5);assert.equal(s.marks,0);assert.equal(s.opposite,0);}
  return s;
 }
 async function canonical(){
  const s=await d.partial();await attached(s,1);assert.equal(s.section,0);assert.equal(s.marks,1);assert.equal(s.markcount,1);assert.equal(s.opposite,1);
  assert(s.armed&&s.occupied>0&&s.life<s.maxlife&&s.travel>=24);assert.equal(s.phase,0);assert.equal(s.qual,1);return s;
 }
 async function middle(){const s=await d.middle();assert.equal(s.phase,0);assert.equal(s.active,0);assert.equal(s.attach,-1);assert.equal(s.section,1);assert.equal(s.marks,1);assert.equal(s.markcount,1);assert.equal(s.banks,1);assert.equal(s.score,0);return s;}
 async function negative(kind){
  if(kind==='idle'){const s=await d.run('idle');assert.equal(s.qual,0);assert.equal(s.active,0);assert.equal(s.phase,0);assert.equal(s.markcount,0);assert.equal(await n('qualified'),0);}
  else throw Error('unknown drift negative '+kind);
 }
 async function lateHold(){
  const s=await middle();await d.frame(2700);const q=await d.snap();assert.equal(q.age,s.age+2700);
  for(const k of ['front','activeticks','p0','p1','p2','life','marks','banks','qual','x','y'])assert.equal(q[k],s[k],'true safe pad still '+k);
  assert.equal(await n('untimed'),1);assert.equal(await n('left'),-1);assert.equal(q.phase,0);return q;
 }
 return {...d,read,n,want,attached,win,lose,partial:middle,middle,canonical,negative,lateHold,resume:()=>d.win('resume'),parameters:seed=>want('variant',(seed+2)&7)};
}
export const driftingFootbridgeMode={
 shell:'.drifting-footbridge-relay',attr:'data-drift-',control:'data-drift-control',title:'[data-drift-scene="title"]',
 audioSilent:true,keys,cut:'cut',id:'yard/pocket-drifting-footbridge-relay',type:'driftingbridge',
 titleName:'Why Did the Chicken Cross the Road (rules reference)',author:'TEAM a.r.g. / JO3RI',titleDisplay:'Drifting Footbridge Relay',
 driver:driftingFootbridgeAdapter,save:driftSave,seeded:true,shortMs:30_000,lateMs:45_000,fullKind:'driftingbridge',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['missing','scroll','sinklanding','one-mark','idle','host-clock'],nativeFails:['missing','scroll','sinklanding','one-mark'],qualifiedTests:['missing','scroll','sinklanding','one-mark','host-clock'],
 ready:async g=>{await g.want('phase',0);await g.want('stage',0);await g.want('trial',1);await g.want('section',0);await g.want('lane',0);await g.want('markcount',0);await g.want('qual',0);await g.want('qualified',0);await g.want('active',0);},
 quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);await g.want('cut',0);},
 ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);await g.want('cut',0);},
 play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.middle(),negative:(g,k)=>g.negative(k),canonical:g=>g.canonical(),lateHold:g=>g.lateHold()
};
export function assertDriftFullSave(save,pts,ticks){
 assert.equal(save.open,2);assert.equal(save.best,pts);assert.deepEqual(save.scores,[pts,...Array(7).fill(0)]);assert.deepEqual(save.ticks,[ticks,...Array(7).fill(0)]);assert.equal(save.draft,null);
}

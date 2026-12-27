import assert from 'node:assert/strict';
import {twinDriver,twinSave,keys} from './falling-twin-driver.mjs';
import {components,board,legal,verifyConservation} from './falling-twin-reference.mjs';

export function fallingTwinAdapter(o){
 const d=twinDriver(o.page,o.host,{touch:o.touch}),read=d.attr,n=d.val,want=d.want;
 async function win(){
  const s=await d.win();assert.equal(s.phase,1);assert.equal(s.markcount,2);assert.equal(s.marks,3);assert.equal(s.totalstages,4);assert.equal(s.bestchain,2);assert.equal(s.cascades,2);assert(s.splitframes>=2&&s.clears>=16&&s.score>0);verifyConservation(s);return s;
 }
 async function lose(kind){
  const s=await d.lose(kind);assert.equal(s.phase,2);assert.equal(s.score,0);assert.equal(s.markcount,0);verifyConservation(s);
  if(kind==='finite'){assert.equal(s.reason,1);assert.equal(s.pairsused,3);assert.equal(s.placements,3);assert.equal(s.clears,0);assert(components(s).every(g=>g.cells.length<4));}
  else{assert.equal(kind,'overflow');assert.equal(s.reason,2);assert.equal(s.pairlive,0);assert(s.c38!==0||s.c44!==0);}
  return s;
 }
 async function middle(){const s=await d.middle();assert.equal(s.mode,0);assert.equal(s.batch,1);assert.equal(s.markcount,1);assert.equal(s.marks,1);assert.equal(s.lastchain,2);assert.equal(s.totalstages,2);assert.equal(s.cascades,1);assert.equal(s.phase,0);return s;}
 async function negative(kind){
  if(kind==='idle'){const s=await d.run('idle');assert.equal(s.qual,0);assert.equal(s.mode,0);assert.equal(s.score,0);assert.equal(s.phase,0);await want('qualified',0);}
  else if(kind==='single-stage'){const s=await d.run('contrast');assert.equal(s.lastchain,1);assert.equal(s.totalstages,1);assert.equal(s.markcount,0);assert.equal(s.cascades,0);assert.equal(s.score,10*s.clears);assert.equal(s.mode,0);assert.equal(s.phase,0);if(s.variant===0){assert.equal(s.lastgroups,2);assert.equal(s.clears,8);assert.equal(s.score,80);}}
  else if(kind==='one-mark')await middle();
  else throw Error('unknown twin negative '+kind);
 }
 async function lateHold(){const q=await middle(),s={...q};await d.frame(2700);const after=await d.snap();assert.equal(after.age,s.age+2700);for(const k of Object.keys(s).filter(k=>k!=='age'&&k!=='prev'))assert.equal(after[k],s[k],'stable second tray while planning '+k);await want('untimed',1);await want('left',-1);return after;}
 async function canonical(){
  const s=await d.canonical();assert.equal(s.markcount,1);assert.equal(s.batch,1);assert.equal(s.lastchain,2);assert.equal(s.mode,1);assert.equal(s.pairlive,1);assert.equal(s.py,5);assert(s.cascades===1&&s.splitframes>0);assert(legal(s,s.px,s.py,s.orient));verifyConservation(s);return s;
 }
 return {...d,read,n,want,win,lose,partial:middle,middle,negative,lateHold,canonical,airDraft:d.partial,cascadeDraft:d.cascade,resumeAir:()=>d.win('resume'),resumeCascade:()=>d.win('resume-resolution'),parameters:seed=>want('variant',(seed+2)&7)};
}
export const fallingTwinMode={
 shell:'.falling-twin-cluster-lab',attr:'data-twin-',control:'data-twin-control',title:'[data-twin-scene="title"]',
 audioSilent:true,keys,cut:'cut',id:'lab/pocket-falling-twin-cluster-lab',type:'fallingtwin',
 titleName:'Blob Attack (rules reference)',author:'TEAM a.r.g. / JO3RI',titleDisplay:'Falling Twin Cluster Lab',
 driver:fallingTwinAdapter,save:twinSave,seeded:true,shortMs:30_000,lateMs:45_000,fullKind:'fallingtwin',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['finite','overflow','single-stage','one-mark','idle','host-clock'],nativeFails:['finite','overflow'],qualifiedTests:['finite','overflow','single-stage','one-mark','host-clock'],
 ready:async g=>{await g.want('phase',0);await g.want('mode',0);await g.want('stage',0);await g.want('trial',1);await g.want('batch',0);await g.want('pairlive',1);await g.want('markcount',0);await g.want('qual',0);await g.want('qualified',0);},
 quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);await g.want('cut',0);},
 ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);await g.want('cut',0);},
 play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.middle(),negative:(g,k)=>g.negative(k),canonical:g=>g.canonical(),lateHold:g=>g.lateHold()
};
export function assertTwinFullSave(save,pts,maxChain){
 assert.equal(save.open,2);assert.equal(save.best,pts);assert.deepEqual(save.scores,[pts,...Array(7).fill(0)]);assert.deepEqual(save.chains,[maxChain,...Array(7).fill(0)]);assert.equal(save.draft,null);
}

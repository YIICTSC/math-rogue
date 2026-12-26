import assert from 'node:assert/strict';
import {glimmerDriver} from './hidden-glimmer-driver.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function glimmerAdapter(o){
 const d=glimmerDriver(o.page,o.host,{touch:o.touch}),read=d.attr,n=d.val,want=d.want;
 const privateFields=['row0','row1','row2','row3','mark0','mark1','mark2','mark3','pendingid'];
 async function noLeak(){
  for(const key of privateFields)assert.equal(await read(key),null,'hidden observation mapping never exposed');
  if(await n('kind')===1){assert(await n('clue-row')>=0);assert.equal(await n('clue-mark'),-1);}
  else if(await n('kind')===2){assert(await n('clue-mark')>=0);assert.equal(await n('clue-row'),-1);}
  else{assert.equal(await n('clue-row'),-1);assert.equal(await n('clue-mark'),-1);}
 }
 async function provePending(){
  const prev={age:await n('age'),records:await n('records'),accepted:await n('accepted'),blocked:await n('blocked')},p=await d.observed();
  await d.choose(p.row,p.mark);await d.press(16);
  assert(await n('pending')>0);assert.equal(await n('pendingrow'),p.row);assert.equal(await n('pendingmark'),p.mark);
  assert.equal(await n('accepted'),prev.accepted+1);assert.equal(await n('records'),prev.records);
  await d.press(16);assert.equal(await n('accepted'),prev.accepted+1);assert(await n('blocked')>prev.blocked);await noLeak();
  await d.settle();assert.equal(await n('records'),prev.records+1);assert.equal(await n('pending'),0);return p;
 }
 async function win(){
  await noLeak();
  await d.win();await want('phase',1);assert.equal(await n('records'),await n('goal'));assert(await n('score')>0);
  const marks=(await read('record-marks')).split(',');assert.equal(marks.length,await n('goal'));assert.equal(new Set(marks).size,marks.length);await noLeak();
 }
 async function lose(kind='seal'){
  if(kind==='stale') {const q=await d.stale();assert.notEqual(q.again.row,q.p.row);assert(q.again.epoch>q.p.epoch);assert.equal(await n('records'),0);assert.equal(await n('seals'),1);}
  if(kind==='premature') {assert.equal((await n('seenrow'))&(await n('seenmark')),0,'actual early candidate before any complete clue');await d.press(16);await d.settle();assert.equal(await n('misses'),1);assert.equal(await n('records'),0);}
  await d.lose();assert.equal(await n('reason'),1);assert.equal(await n('seals'),0);assert.equal(await n('records'),0);assert.equal(await n('score'),0);await noLeak();
 }
 async function partial(){const p=await provePending();assert.equal(await n('records'),1);await want('phase',0);await want('qualified',await n('trial')?1:0);return p;}
 async function negative(kind){
  if(kind==='duplicate'){await d.duplicate();await want('records',1);await want('duplicates',1);await want('phase',0);await want('qualified',1);}
  else if(kind==='idle'){await d.press(2);await d.press(8);await d.press(32);await want('accepted',0);await want('qualified',0);await want('phase',0);}
  else throw Error('unknown glimmer negative '+kind);
  await noLeak();
 }
 async function canonical(){
  const q=await partial(),p=await d.observed();await d.choose(p.row,p.mark);
  assert.equal(await n('records'),1);assert.equal(await n('kind'),2);assert.equal(await n('clue-row'),-1);assert.equal(await n('clue-mark'),p.mark);assert.notEqual(q.mark,p.mark);await noLeak();return {q,p};
 }
 return {...d,read,n,want,noLeak,win,lose,partial,negative,canonical,parameters:seed=>want('variant',(seed+2)&7)};
}
export const glimmerMode={
 shell:'.hidden-glimmer-survey',attr:'data-glimmer-',control:'data-glimmer-control',title:'[data-glimmer-scene="title"]',
 audioSilent:true,keys,cut:'cut',id:'lab/pocket-hidden-glimmer-survey',type:'hiddenglimmer',
 titleName:'i4Arduboy (rules reference)',author:'Yomogimaru Amamoriya / Planet Marimo',titleDisplay:'Hidden Glimmer Survey',
 driver:glimmerAdapter,save:'learning-rogue:hidden-glimmer-survey:v1',
 seeded:true,shortMs:30_000,lateMs:45_000,fullKind:'glimmer',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['seal','stale','duplicate','premature','idle','host-clock'],nativeFails:['seal','stale','premature'],qualifiedTests:['seal','stale','duplicate','premature','host-clock'],
 ready:async g=>{await g.want('scene','field');await g.want('stage',0);await g.want('trial',1);await g.want('phase',0);await g.want('records',0);await g.want('seals',3);await g.want('accepted',0);await g.want('qualified',0);await g.noLeak();},
 quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);await g.want('cut',0);},
 ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);await g.want('cut',0);},
 play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),canonical:g=>g.canonical()
};
export function assertGlimmerFullSave(save,pts){
 assert.equal(save.open,2);assert.equal(save.best,pts);assert.deepEqual(save.scores,[pts,...Array(7).fill(0)]);assert.deepEqual(save.accuracy,[100,...Array(7).fill(0)]);assert.equal(save.draft,null);
}

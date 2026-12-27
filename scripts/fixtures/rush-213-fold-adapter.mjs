import assert from 'node:assert/strict';
import {unpackFoldAttrs,oracleFold,assertFold,passable,pathFold,restored,L,R,U,D,A,B} from './reopening-corridor-survey-driver.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function foldAdapter(o){
 const read=k=>o.host.getAttribute('data-fold-'+k.toLowerCase()),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'fold '+k+'='+v);
 const snapshot=()=>o.host.evaluate(el=>Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-fold-')).map(a=>[a.name.slice('data-fold-'.length),a.value]))).then(unpackFoldAttrs);
 async function tap(k){const off=await o.hold(k);await off();}
 async function advanceTo(goal){for(let i=0;i<1800;i++){const s=await snapshot();if(s.ticks===goal)return s;assert(s.ticks<goal&&!s.phase,'exact fold frame '+s.ticks+'/'+goal);await o.advance(Math.max(17,Math.min(2000,100*(goal-s.ticks-1))));}throw Error('no native fold clock progress '+goal);}
 async function step(k=0,count=1){
  if(!count)return snapshot();const before=await snapshot();assert.equal(before.phase,0);let expected=before;
  for(let i=0;i<count;i++)expected=oracleFold(expected,i?0:k);
  if(k)await tap(k);const after=await advanceTo(expected.ticks);assert.deepEqual(after,expected,'actual folding topology/position after '+k+' tick '+before.ticks+' +'+count);assertFold(after,assert);return after;
 }
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);}else return step(k);}
 const parameters=seed=>want('level',(seed+2)&7);
 async function walk(x,y){let s=await snapshot();for(const k of pathFold(s,x,y))s=await step(k);assert.equal(s.x,x);assert.equal(s.y,y);return s;}
 async function activate(i=0){const before=await snapshot();const s=await walk(before['sx'+i],before['sy'+i]);assert(s.timer>0&&s.used&(1<<i));for(let y=0;y<7;y++){assert.equal(s['fixed'+y],before['fixed'+y]);assert.equal(s['fold'+y],before['fold'+y]);assert.equal(s['pass'+y],8191&~s['fixed'+y]);}return s;}
 async function sample(which){const s=await snapshot();assert(s.timer>0);const x=which===1?4:8,y=which===1?s.sampley1:s.sampley2;await walk(x,y);const v=await step(A);assert(v.found&which);assert.equal(v.event,3);assert(v['fold'+v.y]&(1<<v.x));return v;}
 async function win(index){let s=await snapshot();if(!s.trial&&Number.isInteger(index))assert.equal(s.level,index);
  if(!s.timer&&s.found!==3)s=await activate(s.used&1?1:0);
  if(!(s.found&1))s=await sample(1);if(!(s.found&2))s=await sample(2);
  s=await walk(1,3);assert.equal(s.phase,1);assert.equal(s.event,8);assert.equal(s.found,3);assert.equal(s.forced,0);assert(s.started);return s;
 }
 async function lose(kind='seals'){
  let s=await snapshot();assert(s.trial);
  if(kind==='budget'){while(!s.phase)s=await step(L);assert.equal(s.reason,3);assert.equal(s.started,0);assert.equal(s.moves,0);assert.equal(s.spent,s.budget);}
  else if(kind==='seals'){
   for(let i=0;i<2;i++){s=await activate(i);s=await sample(1);assert.equal(s.found,1);const safe=[s.safex,s.safey];s=await step(0,s.timer);assert.deepEqual([s.x,s.y],safe);assert(passable(s,s.x,s.y));assert.equal(s.found,0);assert.equal(s.forced,i+1);assert.equal(s.timer,0);assert.equal(s.seals,1-i);}
   assert.equal(s.reason,1);assert.equal(s.started,1);
  }else if(kind==='switches'){
   for(let i=0;i<2;i++){s=await activate(i);s=await step(0,s.timer);assert(s.x<4);assert.equal(s.forced,0);assert.equal(s.seals,2);}
   assert.equal(s.reason,2);assert.equal(s.used,3);assert.equal(s.switches,1);assert.equal(s.started,1);
  }else throw Error('unknown natural fold failure '+kind);
  assert.equal(s.phase,2);assert(s.ticks<600);return s;
 }
 async function partial(){let s=await activate(0);s=await sample(1);s=await step(0,5);assert.equal(s.found,1);assert(s.timer>0);return s;}
 async function hostClockProgress(){const s=await step(R);assert.equal(s.started,1);assert.equal(s.timer,0);assert.equal(s.x,2);assert.equal(s.y,3);return s;}
 async function negative(kind,playAt){if(kind==='idle-clock'||kind==='inspect-clock'){let s=await step(kind==='inspect-clock'?B:0);if(Number.isFinite(playAt)){const elapsed=async()=>(await o.page.evaluate(()=>performance.now()))-playAt;while(await elapsed()<57_000){const left=57_000-await elapsed();s=await step(0,Math.max(1,Math.min(10,Math.floor(left/100))));assert.equal(s.started,0);assert.equal(s.timer,0);}assert(await elapsed()>=57_000&&await elapsed()<59_000);}else s=await step(0,569);assert.equal(s.started,0);assert.equal(s.timer,0);assert.equal(s.phase,0);return s;}throw Error('unknown fold negative '+kind);}
 async function lateHold(){const s=await step(0,700);assert.equal(s.phase,0);assert.equal(s.started,0);assert.equal(s.timer,0);assert.equal(s.used,0);return s;}
 async function lateWin(){const s=await win(8);assert(s.ticks>700);return s;}
 async function canonicalFrame(){const s=await snapshot();assert.equal(s.level,0);assert.equal(s.trial,1);assert.equal(s.untimed,1);for(const k of [R,R,R,A])await step(k);const r=await step(R);assert.equal(r.ticks,5);assert.equal(r.x,5);assert.equal(r.y,3);assert.equal(r.timer,87);assert.equal(r.found,1);assert.equal(r.used,1);assert.equal(r.score,470);return r;}
 async function finishCanonical(){assert.equal((await snapshot()).found,1);return win(8);}
 return {read,n,want,press,step,snapshot,advanceTo,walk,activate,sample,partial,hostClockProgress,win,lose,negative,lateHold,lateWin,canonicalFrame,finishCanonical,parameters};
}
export const foldMode={
 shell:'.reopening-corridor-survey',attr:'data-fold-',control:'data-fold-control',title:'[data-fold-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'lab/pocket-reopening-corridor-survey',type:'reopeningfold',titleName:'YUM YUM (rules reference)',author:'TEAM a.r.g. / JO3RI',titleDisplay:'Reopening Corridor Survey',
 driver:foldAdapter,save:'learning-rogue:reopening-corridor-survey:v1',seeded:true,shortMs:60_000,lateMs:70_000,lateMinMs:64_100,fullKind:'fold',progressBeforeWait:true,
 trials:['budget','seals','switches','host-clock','idle-clock','inspect-clock'],nativeFails:['budget','seals','switches'],qualifiedTests:['seals','switches','host-clock'],
 ready:async g=>{await g.want('stage',8);await g.want('trial',1);await g.want('phase',0);await g.want('x',1);await g.want('y',3);await g.want('started',0);},
 quiet:async g=>{await g.want('untimed',1);await g.want('left',0);},ordinaryQuiet:async g=>{await g.want('untimed',1);await g.want('left',0);},
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.hostClockProgress(),negative:(g,k,playAt)=>g.negative(k,playAt),lateHold:g=>g.lateHold(),lateWin:g=>g.lateWin(),
 canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertFoldPartialSave(save,s){assert.equal(save.v,1);assert.equal(save.resume.stage,s.level);assert(Array.isArray(save.resume.history)&&save.resume.history.length>0);const expected=restored(s.level,save.resume.history);assert(expected);for(const k of Object.keys(expected).filter(k=>!['ticks','hint'].includes(k)))assert.equal(s[k],expected[k],k);}
export function assertFoldFullSave(save,s){assert.equal(save.v,1);assert.equal(save.open,Math.min(8,s.level+2));assert.equal(save.best,s.score);assert.equal(save.records[s.level],s.score);assert.equal(save.resume,null);}
export function assertFoldRestored(s,previous,save){const expected=restored(previous.level,save.resume.history);assert(expected);assert.deepEqual(s,expected);assert.equal(s.timer,previous.timer);assert.equal(s.found,previous.found);}

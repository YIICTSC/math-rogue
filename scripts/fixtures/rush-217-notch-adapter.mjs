import assert from 'node:assert/strict';
import {unpackNotchAttrs,oracleNotch,assertNotch,station,targets,sideOf,pathNotch,passable,humanDecision,restoreNotch,L,R,U,D,A,B} from './linked-notch-record-race-driver.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function notchAdapter(o){
 const read=k=>o.host.getAttribute('data-notch-'+k.toLowerCase()),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'notch '+k+'='+v);
 const snapshot=()=>o.host.evaluate(el=>Object.fromEntries([...el.attributes].filter(a=>a.name.startsWith('data-notch-')).map(a=>[a.name.slice('data-notch-'.length),a.value]))).then(unpackNotchAttrs);
 async function tap(k){const off=await o.hold(k);await off();}
 async function advanceTo(goal){for(let i=0;i<2000;i++){const s=await snapshot();if(s.ticks===goal)return s;assert(s.ticks<goal&&!s.phase,'exact actual notch frame '+s.ticks+'/'+goal);await o.advance(Math.max(17,Math.min(2000,100*(goal-s.ticks-1))));}throw Error('no actual notch clock progress '+goal);}
 async function step(k=0,count=1){
  if(!count)return snapshot();const before=await snapshot();assert.equal(before.phase,0);let expected=before;
  for(let i=0;i<count;i++)expected=oracleNotch(expected,i?0:k);if(k)await tap(k);
  const after=await advanceTo(expected.ticks);assert.deepEqual(after,expected,'actual both room/hand/CPU state '+k+' @'+before.ticks+' +'+count);assertNotch(after,assert);return after;
 }
 async function press(k){if(await read('scene')!=='field'||await n('phase')){await tap(k);await o.advance(34);}else return step(k);}
 const parameters=seed=>want('level',(seed+2)&7);
 async function walk(x,y){let s=await snapshot();const path=pathNotch(s,'h',x,y);assert(path);for(const k of path)s=await step(k);assert.equal(s.hx,x);assert.equal(s.hy,y);return s;}
 async function select(id){let s=await snapshot(),i=0;while(s.hselected!==id){assert(++i<=4);s=await step(A);}return s;}
 async function use(id){let s=await snapshot();await walk(...station(s,targets[id]));s=await snapshot();while(!sideOf(s,'h').hand.includes(id)){assert(!s.phase&&s.hlen<4);s=await step(0,Math.max(1,12-s.hgauge));}await select(id);s=await step(B);assert(s.hconsumed&(1<<id));assert([4,5].includes(s.hevent));return s;}
 async function win(index){let s=await snapshot();if(!s.trial&&Number.isInteger(index))assert.equal(s.level,index);
  for(let i=0;!s.phase;i++){assert(i<1600);const k=humanDecision(s);s=await step(k,k?1:Math.max(1,12-s.hgauge));}
  assert.equal(s.phase,1);assert.equal(s.hprepared,7);assert.equal(s.hrecords,3);assert.equal(s.hplacements,3);assert(s.hstarted);return s;
 }
 async function lose(kind='budget'){
  let s=await snapshot();assert(s.trial);
  if(kind==='budget'||kind==='budget-qualified'){
   if(kind==='budget-qualified'){s=await step(R);assert(s.hstarted);s=await step(L);}
   while(!s.phase)s=await step(L);assert.equal(s.reason,2);assert.equal(s.hspent,s.budget);assert.equal(s.hstarted,+(kind==='budget-qualified'));
  }else if(kind==='stock'){
   while(!s.phase){if(s.hlen){const before=s;s=await step(B);assert.equal(s.hprev,before.hprev);assert.equal(s.hbonuses,before.hbonuses);}else s=await step(0,Math.max(1,12-s.hgauge));}
   assert.equal(s.reason,2);assert(s.hfiled>0);assert.equal(s.haccepted,0);assert.equal(s.hstarted,0);
  }else if(kind==='cpu'){
   // Generic ordinary-host CPU-fail case MUST use a fast profile seed1/2/4/5/7.
   // The rival completes the actual own five station plays before 60s.
   assert([1,2,4,5,7].includes(s.level),'ordinary CPU witness requires a fast seed');
   let expected=s;while(!expected.phase){assert(expected.ticks<600);expected=oracleNotch(expected,0);}
   s=await step(0,expected.ticks-s.ticks);assert.equal(s.reason,1);assert.equal(s.crecords,3);assert.equal(s.cprepared,7);assert.equal(s.caccepted,5);assert(s.cmoves>10&&s.cpuactions>s.caccepted);assert.equal(s.hstarted,0);
  }else throw Error('unknown notch loss '+kind);
  assert.equal(s.phase,2);assert(s.ticks<600);return s;
 }
 async function hostClockProgress(){const before=await snapshot();assert([0,3,6].includes(before.level),'host-clock witness requires slow CPU seed');const s=await step(R);assert.equal(s.hstarted,1);assert.equal(s.hx,1);assert.equal(s.hrecords,0);return s;}
 async function negative(kind,playAt){if(kind==='preview-clock'){let s=await snapshot();assert([0,3,6].includes(s.level),'preview-clock witness requires slow CPU seed');s=await step(0,12);s=await step(A);assert(Number.isFinite(playAt));const elapsed=()=>o.page.evaluate(()=>performance.now()).then(now=>now-playAt);await o.advance(Math.max(0,58_500-await elapsed()));const after=await snapshot();assert(await elapsed()>=58_500&&await elapsed()<60_000,'actual native preview immediately before the real host deadline');assert(after.ticks>s.ticks&&after.cpuactions>s.cpuactions,'real independent CPU advances while human only previews');let expected=s;for(let i=s.ticks;i<after.ticks;i++)expected=oracleNotch(expected,0);assert.deepEqual(after,expected,'every physical and rival state follows the independent oracle through the observed clock ticks');assertNotch(after,assert);assert.equal(after.hstarted,0);assert.equal(after.hconsumed,0);assert.equal(after.hbonuses,0);assert.equal(after.phase,0);return after;}throw Error('unknown notch negative '+kind);}
 async function partial(){let s=await step(0,60);s=await use(0);s=await use(2);s=await step(0,5);assert.deepEqual([s.hfifo0,s.hfifo1],[0,2]);assert(s.cpuactions>0);return s;}
 async function lateHold(){const s=await snapshot();assert([0,3,6].includes(s.level),'Jikkuri late witness requires slower actual CPU');const r=await step(0,700);assert.equal(r.phase,0);assert.equal(r.hstarted,0);assert(r.caccepted>0&&r.cmoves>0&&r.cpuactions>0);return r;}
 async function lateWin(){const s=await win(8);assert(s.ticks>700);return s;}
 async function canonicalFrame(){const s=await snapshot();assert.equal(s.level,0);assert.equal(s.trial,1);assert.equal(s.untimed,1);let r=await step(0,60);assert.equal(r.hhand0,0);assert.equal(r.chand0,1);r=await use(0);assert(!passable(r,'h',3,2));r=await use(2);assert(!passable(r,'h',3,2));r=await use(3);assert.equal(r.hremoved,0);assert.deepEqual([r.hfifo0,r.hfifo1],[2,3]);assert(passable(r,'h',3,2));r=await walk(3,2);assert.equal(r.ticks,73);assert.equal(r.hprepared,7);assert.equal(r.hrecords,0);assert.equal(r.score,99);assert.equal(r.cmoves,1);return r;}
 async function finishCanonical(){assert.equal((await snapshot()).hprepared,7);return win(8);}
 return {read,n,want,press,step,snapshot,advanceTo,walk,select,use,partial,hostClockProgress,win,lose,negative,lateHold,lateWin,canonicalFrame,finishCanonical,parameters};
}
export const notchMode={
 shell:'.linked-notch-record-race',attr:'data-notch-',control:'data-notch-control',title:'[data-notch-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'lab/pocket-linked-notch-record-race',type:'linkednotch',titleName:'BattleNetBoy (rules reference)',author:'SUMA (SUMA-EXE)',titleDisplay:'Linked-Notch Record Race',
 driver:notchAdapter,save:'learning-rogue:linked-notch-record-race:v1',seeded:true,shortMs:60_000,lateMs:70_000,lateMinMs:64_100,fullKind:'notch',progressBeforeWait:true,
 // IMPORTANT: actual scenario natural RNG seeds for indices 2/4/5 must map
 // to CPU fast/slow/slow respectively. Do not fake a faster rival/deadline.
 trials:['budget','stock','cpu','budget-qualified','host-clock','preview-clock'],nativeFails:['budget','stock','cpu','budget-qualified'],qualifiedTests:['budget-qualified','host-clock'],
 ready:async g=>{await g.want('stage',8);await g.want('trial',1);await g.want('phase',0);await g.want('hx',0);await g.want('hstarted',0);},
 quiet:async g=>{await g.want('untimed',1);await g.want('left',0);},ordinaryQuiet:async g=>{await g.want('untimed',1);await g.want('left',0);},
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.hostClockProgress(),negative:(g,k,playAt)=>g.negative(k,playAt),lateHold:g=>g.lateHold(),lateWin:g=>g.lateWin(),
 canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertNotchPartialSave(save,s){assert.equal(save.v,1);assert.equal(save.resume.stage,s.level);assert(Array.isArray(save.resume.history));const expected=restoreNotch(s.level,save.resume.history);assert(expected);assert.deepEqual(s,expected);}
export function assertNotchFullSave(save,s){assert.equal(save.v,1);assert.equal(save.open,Math.min(8,s.level+2));assert.equal(save.best,s.score);assert.equal(save.records[s.level],s.score);assert.equal(save.resume,null);}
export function assertNotchRestored(s,previous,save){const expected=restoreNotch(previous.level,save.resume.history);assert(expected);assert.deepEqual(s,expected);assert.deepEqual(s,previous);}

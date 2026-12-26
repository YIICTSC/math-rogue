import assert from 'node:assert/strict';
import {wallDriver,wallSave,keys} from './wall-latch-driver.mjs';

export function wallLatchAdapter(o){
 const d=wallDriver(o.page,o.host,{touch:o.touch}),read=d.attr,n=d.val,want=d.want;
 async function assertLatched(s){
  assert.equal(s.mode,3);assert(s.wall===-1||s.wall===1);
  assert.equal(s.x,(s.wall<0?s.lw+3:s.rw-3)*8);assert.equal(s.vx,0);assert.equal(s.vy,0);
  assert(s.y>=8*(s.wall<0?s.ltop:s.rtop)&&s.y<=8*(s.wall<0?s.lbottom:s.rbottom));
 }
 async function win(kind='near'){
  const s=await d.win(kind);assert.equal(s.phase,1);assert.equal(s.readings,2);assert.equal(s.readmask,3);assert.equal(s.chain,3);
  assert.equal(s.latches,2);assert.equal(s.departs,2);assert.equal(s.flights,3);assert.equal(s.safe,1);
  assert(s.x>=s.padl*8&&s.x<=s.padr*8&&s.y===53*8&&s.score>0&&s.dup===2&&s.crawl>=20);
  if(kind==='near')assert(s.reject>=1);return s;
 }
 async function lose(kind){
  const s=await d.lose(kind);assert.equal(s.phase,2);assert.equal(s.score,0);
  if(kind==='fuel'){assert.equal(s.reason,1);assert.equal(s.mode,0);assert.equal(s.fuel,0);assert.equal(s.readings,0);assert.equal(s.latches,0);assert(s.reject>=1);}
  else if(kind==='drop'){assert.equal(s.reason,2);assert.equal(s.drops,1);assert.equal(s.safe,0);assert.equal(s.departs,0);assert.equal(s.chain,1);assert.equal(s.readings,1);}
  else{assert.equal(kind,'unsafe');assert.equal(s.reason,2);assert.equal(s.readings,2);assert.equal(s.readmask,3);assert.equal(s.safe,0);assert.equal(s.drops,1);}
  return s;
 }
 async function partial(){
  const s=await d.partial();await assertLatched(s);assert.equal(s.wall,-1);assert.equal(s.readings,1);assert.equal(s.readmask,1);assert.equal(s.dup,1);assert.equal(s.chain,1);assert.equal(s.departs,0);assert.equal(s.qual,1);assert.equal(s.score,0);assert(s.crawl>=10);return s;
 }
 async function negative(kind){
  if(kind==='idle'){await d.press(16);await d.press(2);await d.press(4);await want('qual',0);await want('phase',0);await want('readings',0);await want('qualified',0);}
  else if(kind==='stationary'){
   const s=await partial(),age=s.age;await d.frame(120);const q=await d.snap();await assertLatched(q);
   for(const k of ['x','y','readmask','readings','fuel','latches','departs','flights','dup','chain'])assert.equal(q[k],s[k],'stationary true state '+k);
   assert(q.age>age);assert.equal(q.phase,0);
  }else throw Error('unknown wall negative '+kind);
 }
 return {...d,read,n,want,win,lose,partial,negative,assertLatched,parameters:seed=>want('variant',(seed+2)&7)};
}
export const wallLatchMode={
 shell:'.wall-latch-survey',attr:'data-wall-',control:'data-wall-control',title:'[data-wall-scene="title"]',audioSilent:true,keys,cut:'cut',
 id:'yard/pocket-wall-latch-survey',type:'walllatch',titleName:'Garboyle’s Quest (rules reference)',author:'Cédric Martin',titleDisplay:'Wall-Latch Survey',
 driver:wallLatchAdapter,save:wallSave,seeded:true,shortMs:30_000,lateMs:45_000,fullKind:'walllatch',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['fuel','unsafe','drop','stationary','idle','host-clock'],nativeFails:['fuel','unsafe','drop'],qualifiedTests:['fuel','unsafe','drop','stationary','host-clock'],
 ready:async g=>{await g.want('phase',0);await g.want('mode',0);await g.want('stage',0);await g.want('trial',1);await g.want('readings',0);await g.want('readmask',0);await g.want('qual',0);await g.want('qualified',0);},
 quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);await g.want('cut',0);},
 ordinaryQuiet:async g=>{await g.want('left',-1);await g.want('untimed',0);await g.want('cut',0);},
 play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),canonical:g=>g.partial()
};
export function assertWallFullSave(save,pts,fuel){
 assert.equal(save.open,2);assert.equal(save.best,pts);assert.deepEqual(save.scores,[pts,...Array(7).fill(0)]);assert.deepEqual(save.fuels,[fuel,...Array(7).fill(0)]);assert.equal(save.draft,null);
}

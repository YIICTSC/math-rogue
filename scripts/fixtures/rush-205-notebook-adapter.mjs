import assert from 'node:assert/strict';
import {notebookDriver,notebookSave,notebookKeys} from './forked-field-notebook-driver.mjs';
import {begin,act,plan,fields,fullSeeds,R,L,U,D,A,B} from './forked-field-notebook-reference.mjs';

export function notebookAdapter(o){
 const reach=async(fn,label,delta=24)=>{for(let i=0;i<200;i++){if(await fn())return;await o.advance(delta);}throw Error('notebook never reached '+label);};
 const hold=async key=>{await o.page.keyboard.down(key);return ()=>o.page.keyboard.up(key);};
 const tapControl=o.touch?async k=>{
  const ctl=o.host.locator('[data-notebook-control="'+k+'"]'),box=await ctl.boundingBox();
  assert(box&&box.width>=43.9&&box.height>=43.9,'44px notebook touch');
  assert(await ctl.isEnabled());assert(await ctl.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'actual target hit-testable');
  await o.page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
 }:undefined;
 const d=notebookDriver({host:o.host,advance:o.advance,hold,reach,tapControl});
 const n=d.n,read=k=>o.host.getAttribute('data-notebook-'+k),snapshot=d.read;
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'notebook '+k+'='+v);
 const parameters=seed=>want('variant',(seed+2)&7);
 function same(a,b,skip=['age']){for(const k of fields)if(!skip.includes(k))assert.equal(a[k],b[k],k);}
 async function input(k){await d.press(k);return snapshot();}
 async function partial(){
  if(await n('phase')===0){if(await n('choice')===1)await input(L);await input(A);}
  const s=await snapshot();assert.equal(s.phase,1);assert.equal(s.chosen,0);assert.equal(s.records,0);assert.equal(s.crossings,0);assert.equal(s.qualified,1);assert.equal(s.accepted,1);return s;
 }
 async function win(index=8){
  const current=await snapshot(),short=index===8||current.stage===8,stage=short?0:current.stage,variant=short?current.variant:fullSeeds[stage];
  const model=begin(stage,short,variant);
  let moves;
  if(current.phase===1){
   // A genuine safe commitment has occurred before the ordinary deadline/
   // untimed late wait; continue from the actual same-sheet state.
   assert.equal(current.chosen,0);assert(act(model,A));await d.exact(model);
   moves=plan(stage,short,variant,5,{paths:x=>(x&1)===0}).moves;assert.equal(moves[0],A);moves=moves.slice(1);
  }else {
   assert.equal(current.phase,0);assert.equal(current.choice,0);await d.exact(model);moves=plan(stage,short,variant,5).moves;
  }
  const s=await d.apply(model,moves);
  assert.equal(s.phase,5);assert.equal(s.crossings,s.regions);assert.equal(s.records,s.regions);assert(s.supplies>0&&s.score>0&&s.growth>=1);return s;
 }
 async function lose(kind='shortage'){
  const initial=await snapshot(),v=initial.variant,model=begin(0,true,v);await d.exact(model);
  if(kind==='erase'){
   // Seed/variant must be 0, 1, 2 or 7. A 0 mark after an actual bright
   // extension must erase the live provisional result, before true quit.
   const path=plan(0,true,v,3,{erased:x=>x>0}).moves,pre=path.slice(0,-1);
   const before=await d.apply(model,pre);assert(before.canrisk===1&&before.provisional>0);
   const after=await d.apply(model,[A]);
   assert.equal(after.erased,1);assert.equal(after.riskvalue,0);assert.equal(after.provisional,0);assert.equal(after.phase,3);assert.equal(after.records,before.records);
   const lose=await d.apply(model,[B]);assert.equal(lose.reason,4);assert.equal(lose.phase,6);return lose;
  }
  const reason=kind==='shortage'?2:4;
  const path=plan(0,true,v,6,{reason}).moves; // shortage requires v != 3
  const before=await d.apply(model,path.slice(0,-1)),end=await d.apply(model,[path.at(-1)]);
  assert.equal(end.phase,6);assert.equal(end.reason,reason);
  if(kind==='shortage'){assert.equal(before.phase,4);assert(before.records>=1);assert(before.supplies<before.exitcost||before.region===before.regions-1&&before.supplies===before.exitcost);}
  else assert.equal(before.phase,3);
  return end;
 }
 async function negative(kind){
  if(kind==='idle'){
   await input(R);await input(L);await input(B);
   const s=await snapshot();assert.equal(s.phase,0);assert.equal(s.accepted,0);assert.equal(s.qualified,0);assert.equal(s.records,0);return s;
  }
  if(kind==='irreversible'){
   const s=await partial();for(const k of [R,L,D,U,B])await input(k);
   const t=await snapshot();same(s,t);assert.equal(t.chosen,0);assert.equal(t.phase,1);return t;
  }
  if(kind==='partial')return partial();
  throw Error('unknown notebook negative '+kind);
 }
 async function lateHold(){
  const before=await partial();await o.advance(52000);const s=await snapshot();same(before,s);assert(s.age>before.age);await want('cut',0);return s;
 }
 async function canonical(){
  const s=await snapshot();assert.equal(s.stage,8);assert.equal(s.variant,0);assert.equal(s.phase,0);assert.equal(s.qualified,0);
  const model=begin(0,true,0),path=[R,A,A,A,A,A,B,A,A,A];
  const a=await d.apply(model,path);
  assert.equal(a.phase,2);assert.equal(a.region,1);assert.equal(a.rank,3);assert.equal(a.count,3);assert.deepEqual([a.mark0,a.mark1,a.mark2],[2,3,2]);assert.equal(a.provisional,7);assert.equal(a.target,3);assert.equal(a.supplies,2);assert.equal(a.paths,1);assert.equal(a.crossings,1);assert.equal(a.canrisk,1);assert.equal(a.records,1);return a;
 }
 // Optional same actual canonical state compare B instead of A. In another
 // fresh seed0 test the exact A branch erases; B must preserve 7.
 async function bankAlternative(){
  const model=begin(0,true,0),path=[R,A,A,A,A,A,B,A,A,A];await d.apply(model,path);
  const s=await d.apply(model,[B]);assert.equal(s.phase,4);assert.equal(s.banked,7);assert.equal(s.erased,0);assert.equal(s.records,2);
  const end=await d.apply(model,[A]);assert.equal(end.phase,5);assert(end.supplies>0);return end;
 }
 return {...d,n,read,snapshot,want,press:input,parameters,partial,win,lose,negative,lateHold,canonical,bankAlternative};
}
export const notebookMode={
 shell:'.forked-field-notebook',attr:'data-notebook-',control:'data-notebook-control',title:'[data-notebook-scene="title"]',
 audioSilent:true,keys:notebookKeys,cut:'cut',id:'lab/pocket-forked-field-notebook',type:'forkednotebook',
 titleName:'Mini Rogue (rules reference)',author:'Filmote / Vampirics · Paolo Di Stefano / Gabriel Gendron',titleDisplay:'Forked Field Notebook',
 driver:notebookAdapter,save:notebookSave,seeded:true,shortMs:48_000,lateMs:52_000,latePhase:1,fullKind:'notebook',
 winPhase:5,lossPhase:6,cutPhase:7,discoverOnReady:false,progressBeforeWait:true,
 trials:['shortage','quit','irreversible','idle','host-clock','erase'],nativeFails:['shortage','erase','quit'],
 qualifiedTests:['shortage','erase','quit','irreversible','host-clock'],
 ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('region',0);await g.want('rank',1);await g.want('accepted',0);await g.want('qualified',0);await g.want('records',0);},
 quiet:g=>g.want('cut',0),ordinaryQuiet:g=>g.want('cut',0),
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),lateHold:g=>g.lateHold(),canonical:g=>g.canonical()
};
export function assertNotebookFullSave(save,s){
 assert.equal(save.v,1);assert.equal(save.open,2);assert.equal(save.best,s.score);assert.deepEqual(save.scores,[s.score,...Array(7).fill(0)]);assert.equal(save.active,null);
 assert.equal(s.phase,5);assert.equal(s.crossings,s.regions);assert.equal(s.records,s.regions);assert(s.supplies>0);
}
export function assertNotebookFullNext(save,after){
 assert.deepEqual({...after,active:null},save);assert.deepEqual(after.active,{stage:1,history:[]});
}

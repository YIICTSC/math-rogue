import assert from 'node:assert/strict';
import {envelopeDriver,envelopeSave,envelopeKeys} from './perimeter-envelope-driver.mjs';
import {fields,begin,act,clone,state,winPlan,failurePlan,canonical,L,R,U,D,A,B} from './perimeter-envelope-reference.mjs';
const moves=[L,R,U,D],bits=v=>[0,1,2,3].filter(i=>v&(1<<i)).length;
function same(a,b,skip=['age']){for(const k of fields)if(!skip.includes(k))assert.equal(a[k],b[k],'exact envelope '+k);}
function matches(a,b){return fields.every(k=>k==='age'||a[k]===b[k]);}
export function threeEnvelopePlan(start,repeat=false){
 // Search actual legal corridor paths to exactly three sides of one genuine
 // target envelope, without revealing either card or taking a cart fault.
 // Do not write a board, frame, or route into the live mounted cabinet.
 const queue=[{s:clone(start),path:[]}],seen=new Set(),cell=start.targets[0];
 for(let i=0;i<queue.length&&i<100000;i++){
  const {s,path}=queue[i];if(s.phase||s.found||s.faults)continue;
  const v=state(s),mask=v['cell'+cell],hash=[s.pos,s.city,s.moves%s.stride,v.hm,v.vm].join(':');
  if(seen.has(hash))continue;seen.add(hash);
  if(bits(mask)===3){
   if(!repeat)return {path,cell,mask};
   for(const k of moves){
    const q=clone(s);if(!act(q,k)||q.phase||q.faults||q.novel||q.found)continue;
    if(state(q)['cell'+cell]===mask)return {path,cell,mask,repeat:k};
   }
  }
  for(const k of moves){const q=clone(s);if(act(q,k)&&!q.phase&&!q.found&&!q.faults)queue.push({s:q,path:[...path,k]});}
 }
 throw Error('No genuine safe 3-side/duplicate route for envelope '+start.stage+'/'+start.variant);
}
export function envelopeAdapter(o){
 // The common host accepts control masks. The independent driver accepts
 // key names, so adapt those explicitly. Touch uses the actual button at
 // its center and checks hit-testing and 44px prior to input.
 const reach=async(fn,label,delta=24)=>{for(let i=0;i<200;i++){if(await fn())return;await o.advance(delta);}throw Error('envelope never reached '+label);};
 const hold=key=>{const m=Object.keys(envelopeKeys).find(k=>envelopeKeys[k]===key);assert(m,'known envelope key '+key);return o.hold(Number(m));};
 const tapControl=o.touch?async k=>{
  const ctl=o.host.locator('[data-envelope-control="'+k+'"]'),box=await ctl.boundingBox();
  assert(box&&box.width>=43.9&&box.height>=43.9,'44px real envelope control');
  assert(await ctl.isEnabled());assert(await ctl.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),'native control center is hit-testable');
  await o.page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
 }:undefined;
 const d=envelopeDriver({host:o.host,advance:o.advance,hold,reach,tapControl});
 const n=d.n,read=k=>o.host.getAttribute('data-envelope-'+k),snapshot=d.read;
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'envelope '+k+'='+v);
 const parameters=seed=>want('variant',(seed+2)&7); // ordinary real second-round seed prop
 let model;
 async function live(){
  const actual=await snapshot();
  if(model&&matches(actual,state(model)))return model;
  assert.equal(actual.phase,0,'plan must start in a real nonterminal field');
  const short=actual.stage===8;model=begin(short?0:actual.stage,short,actual.variant);
  if(!short&&!matches(actual,state(model))&&o.page){
   // A freshly remounted full cabinet has already replayed its own saved
   // accepted input history; the driver only reads that same existing record.
   const save=await o.page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),envelopeSave);
   assert.equal(save?.active?.stage,actual.stage);assert(Array.isArray(save.active.history));
   for(const k of save.active.history){assert(moves.includes(k)||k===A);assert(act(model,k),'genuine saved input');}
  }
  await d.exact(model);return model;
 }
 async function input(k){await d.press(k);return snapshot();}
 async function partial(){
  const s=await live(),plan=threeEnvelopePlan(s);const a=await d.apply(s,plan.path);
  assert.equal(a.phase,0);assert.equal(a.found,0);assert.equal(a.filed,0);assert.equal(a.faults,0);
  assert.equal(a['cell'+plan.cell],plan.mask);assert.equal(bits(plan.mask),3);
  assert.equal(a['label'+plan.cell],0);assert.equal(a.qualified,1);assert(a.unique>=3);
  return a;
 }
 async function win(index=8){
  const s=await live();assert.equal(s.stage,index);
  const end=await d.apply(s,winPlan(s).moves);
  assert.equal(end.phase,1);assert.equal(end.found,3);assert.equal(end.filed,3);assert.equal(end.returned,1);
  assert.equal(end.pos,end.hatch);assert(end.score>0&&end.unique>=7&&end.faults<end.limit&&end.moves<=end.budget);return end;
 }
 async function lose(kind='cart'){
  const s=await live(),why=kind==='cart'?1:kind==='budget'?2:0;assert(why,'known actual native loss '+kind);
  const path=failurePlan(s,why).moves,before=await d.apply(s,path.slice(0,-1)),end=await d.apply(s,[path.at(-1)]);
  assert.equal(before.phase,0);assert.equal(end.phase,2);assert.equal(end.reason,why);
  assert.equal(end.qualified,1);assert.equal(end.returned,0);assert.equal(end.score,0);
  if(why===1){assert.equal(before.faults,end.limit-1);assert.equal(end.faults,end.limit);assert(end.moves<=end.budget);}
  else{assert.equal(before.moves,end.budget-1);assert.equal(end.moves,end.budget);assert(end.faults<end.limit);}
  return end;
 }
 async function negative(kind){
  const s=await live();
  if(kind==='preview'){
   const before=await snapshot();
   await d.apply(s,[B,A,L,U,B],false);const end=await snapshot();
   assert.equal(before.hint,0);assert.equal(end.hint,0);assert.equal(end.accepted,2);
   assert.equal(end.moves,0);assert.equal(end.unique,0);assert.equal(end.found,0);assert.equal(end.filed,0);
   assert.equal(end.qualified,0);assert.equal(end.pos,end.hatch);assert.equal(end.phase,0);return end;
  }
  if(kind==='three-side'){
   const plan=threeEnvelopePlan(s),before=await d.apply(s,plan.path);assert.equal(bits(before['cell'+plan.cell]),3);assert.equal(before['label'+plan.cell],0);
   const end=await d.apply(s,[A],false);same(before,end);
   assert.equal(end.found,0);assert.equal(end.filed,0);assert.equal(end.returned,0);assert.equal(end.phase,0);assert.equal(end.qualified,1);return end;
  }
  if(kind==='duplicate'){
   const plan=threeEnvelopePlan(s,true),before=await d.apply(s,plan.path);
   const end=await d.apply(s,[plan.repeat]);
   assert.equal(bits(before['cell'+plan.cell]),3);assert.equal(end['cell'+plan.cell],before['cell'+plan.cell]);assert.equal(end['label'+plan.cell],0);
   assert.equal(end.novel,0);assert.equal(end.unique,before.unique);assert.equal(end.hm,before.hm);assert.equal(end.vm,before.vm);assert.equal(end.revealed,before.revealed);
   assert.equal(end.moves,before.moves+1);assert.equal(end.found,0);assert.equal(end.filed,0);assert.equal(end.qualified,1);assert.equal(end.phase,0);return end;
  }
  if(kind==='partial'||kind==='host-clock')return partial();
  throw Error('unknown envelope negative '+kind);
 }
 async function lateHold(){
  const before=await partial();await o.advance(48_000);const end=await snapshot();
  same(before,end);assert(end.age>before.age);assert(end.age>=470);await want('cut',0);return end;
 }
 async function canonicalFrame(){
  const s=await live();assert.equal(s.stage,8);assert.equal(s.variant,0);assert.equal(s.moves,0);assert.equal(s.phase,0);
  const a=await d.apply(s,canonical);
  assert.equal(a.pos,10);assert.equal(a.cart,9);assert.equal(a.moves,10);assert.equal(a.found,1);assert.equal(a.filed,1);
  assert.equal(a.unique,6);assert.equal(a.hm,19);assert.equal(a.vm,70);assert.equal(a.cell1,15);assert.equal(a.label1,1);assert.equal(a.faults,0);assert.equal(a.phase,0);
  return a;
 }
 return {...d,n,read,snapshot,want,press:input,parameters,partial,win,lose,negative,lateHold,canonical:canonicalFrame,canonicalFrame,finishCanonical:()=>win(8)};
}
export const envelopeMode={
 shell:'.perimeter-envelope-archive',attr:'data-envelope-',control:'data-envelope-control',title:'[data-envelope-scene="title"]',
 id:'lab/pocket-perimeter-envelope-archive',type:'perimeterenvelope',titleName:'Oh Mummy (rules reference)',author:'Matthew Vicaradge · Gem Software / Amsoft',
 titleDisplay:'Perimeter Envelope Archive',driver:envelopeAdapter,save:envelopeSave,keys:envelopeKeys,audioSilent:true,cut:'cut',
 seeded:true,shortMs:42_000,lateMs:48_000,lateMinMs:46_100,latePhase:0,fullKind:'envelope',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['cart','budget','three-side','duplicate','preview','host-clock'],nativeFails:['cart','budget'],qualifiedTests:['cart','budget','three-side','duplicate','host-clock'],jikkuriFail:'cart',
 ready:async g=>{await g.want('stage',8);await g.want('phase',0);await g.want('moves',0);await g.want('faults',0);await g.want('found',0);await g.want('filed',0);await g.want('qualified',0);await g.want('returned',0);},
 quiet:g=>g.want('cut',0),ordinaryQuiet:g=>g.want('cut',0),
 play:(g,index)=>g.win(index),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),lateHold:g=>g.lateHold(),
 canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertEnvelopeFullSave(save,s){
 assert.equal(s.stage,0);assert.equal(s.phase,1);assert.equal(s.filed,3);assert.equal(s.returned,1);
 const zeros=Array(7).fill(0);assert.deepEqual(save,{v:1,open:2,best:s.score,scores:[s.score,...zeros],walks:[s.moves,...zeros],active:null});
 assert.equal(s.score,662);assert.equal(s.moves,14);
}
export function assertEnvelopeActiveSave(save,s){
 assert.equal(s.stage,1);assert.equal(s.phase,0);assert.equal(s.qualified,1);assert.equal(save.v,1);assert.equal(save.open,2);
 assert.equal(save.active?.stage,s.stage);assert(Array.isArray(save.active?.history)&&save.active.history.length>0);
 const model=begin(s.stage,false,0);for(const k of save.active.history){assert(moves.includes(k)||k===A,'save replays only actual gameplay');assert(act(model,k));}
 same(s,state(model));assert.equal(s.moves,save.active.history.length); // this partial contains only movement
 assert.equal(s.found,0);assert.equal(s.filed,0);assert.equal(bits(s['cell'+model.targets[0]]),3);
}
export function assertEnvelopeRestored(s,previous){
 assert.equal(s.stage,1);assert.equal(s.phase,0);same(s,previous);
}

import assert from 'node:assert/strict';
import {specimenDriver,specimenSave,specimenKeys} from './misfiled-specimen-driver.mjs';
import {fields,begin,act,state,winPlan,recoveryPlan,faultPlan,budgetPlan,takePlan,refilePlan,seek,canonical,L,R,U,D,A,B} from './misfiled-specimen-reference.mjs';
const movement=[L,R,U,D],valid=[...movement,A,B];
function same(a,b){for(const k of fields)if(k!=='age')assert.equal(a[k],b[k],'exact specimen '+k);}
function matches(a,b){return fields.every(k=>k==='age'||a[k]===b[k]);}
export function specimenAdapter(o){
 const reach=async(fn,label,delta=24)=>{for(let i=0;i<200;i++){if(await fn())return;await o.advance(delta);}throw Error('specimen never reached '+label);};
 const hold=key=>{const m=Object.keys(specimenKeys).find(k=>specimenKeys[k]===key);assert(m,'known specimen key '+key);return o.hold(Number(m));};
 const tapControl=o.touch?async k=>{
  const ctl=o.host.locator('[data-specimen-control="'+k+'"]'),box=await ctl.boundingBox();assert(box&&box.width>=43.9&&box.height>=43.9,'44px real specimen control');
  assert(await ctl.isEnabled());assert(await ctl.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),'native control center is hit-testable');
  await o.page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
 }:undefined;
 const d=specimenDriver({host:o.host,advance:o.advance,hold,reach,tapControl});
 const n=d.n,read=k=>o.host.getAttribute('data-specimen-'+k),snapshot=d.read,want=(k,v)=>reach(async()=>String(await read(k))===String(v),'specimen '+k+'='+v);
 const parameters=seed=>want('variant',(seed+2)&7);
 let model;
 async function live(){
  const actual=await snapshot();if(model&&matches(actual,state(model)))return model;
  assert.equal(actual.phase,0);const short=actual.stage===8;model=begin(short?0:actual.stage,short,actual.variant);
  if(!short&&!matches(actual,state(model))&&o.page){
   const save=await o.page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),specimenSave);
   assert.equal(save?.active?.stage,actual.stage);assert(Array.isArray(save.active.history));
   for(const k of save.active.history){assert(valid.includes(k));assert(act(model,k),'genuine save action');}
  }
  await d.exact(model);return model;
 }
 async function input(k){await d.press(k);return snapshot();}
 async function partial(){
  const s=await live(),plan=takePlan(s),pickup=await d.apply(s,plan.moves.slice(0,plan.pickup));assert.equal(pickup.held,1);assert.equal(pickup.loc0,-1);
  const taken=await d.apply(s,plan.moves.slice(plan.pickup));assert.equal(taken.loc0,-2);assert.equal(taken.cartheld,1);assert.equal(taken.held,0);assert.equal(taken.thefts,1);assert.equal(taken.filed,0);
  // One actual B wait transports the same cart-held record one more adjacent
  // cell. In all eight courses the deposit requires another movement after this.
  const held=await d.apply(s,[B]);assert.equal(held.cartheld,1);assert.equal(held.loc0,-2);assert.equal(held.cartsteps,taken.cartsteps+1);assert.notEqual(held.cart,taken.cart);
  assert.equal(held.phase,0);assert.equal(held.qualified,1);return held;
 }
 async function win(index=8){
  const s=await live();assert.equal(s.stage,index);
  let steps;
  if(state(s).cartheld===1){const ref=refilePlan(s);const end=winPlan(ref.s);steps=[...ref.moves,...end.moves];}
  else {const p=recoveryPlan(s);steps=p.moves;}
  const result=await d.apply(s,steps);
  assert.equal(result.phase,1);assert.equal(result.filed,3);assert.equal(result.loc0,-3);assert.equal(result.loc1,-3);
  assert.equal(result.pos,result.desk);assert.equal(result.recoveredmask&1,1);assert.equal(result.relocations,1);assert.equal(result.recoveries,1);assert.equal(result.thefts,1);assert(result.score>0);return result;
 }
 async function finishCanonical(){return win(8);}
 async function avoid(){const s=await live(),r=await d.apply(s,winPlan(s).moves);assert.equal(r.phase,1);assert.equal(r.thefts,0);assert.equal(r.recoveries,0);assert.equal(r.filed,3);return r;}
 async function lose(kind='cart'){
  const s=await live(),path=kind==='cart'?faultPlan(s).moves:kind==='budget'?budgetPlan(s).moves:null;assert(path);
  const before=await d.apply(s,path.slice(0,-1)),after=await d.apply(s,path.slice(-1));assert.equal(before.phase,0);assert.equal(after.phase,2);assert.equal(after.qualified,1);assert.equal(after.filed,0);assert.equal(after.score,0);
  if(kind==='cart'){assert.equal(before.thefts,2);assert.equal(after.thefts,3);assert.equal(after.relocations,2);assert.equal(after.recoveries,2);assert.equal(after.reason,1);}
  else {assert.equal(before.turn,after.budget-1);assert.equal(after.turn,after.budget);assert.equal(after.reason,2);assert.equal(after.thefts,0);}
  return after;
 }
 async function negative(kind){
  const s=await live();
  if(kind==='preview'){
   const before=await snapshot(),end=await d.apply(s,[A,B,A,B],false);
   assert.equal(end.turn,before.turn+2);assert.equal(end.pos,end.desk);assert.equal(end.qualified,0);assert.equal(end.faults,0);assert.equal(end.loc0,end.old0);assert.equal(end.loc1,end.old1);assert.equal(end.phase,0);return end;
  }
  if(kind==='duplicate'){
   const plan=takePlan(s),held=await d.apply(s,plan.moves.slice(0,plan.pickup));assert.equal(held.loc0,-1);assert.equal(held.held,1);assert.equal(held.phase,0);
   const end=await d.apply(s,[A],false);same(held,end);assert.equal(end.qualified,1);assert.equal(end.filed,0);return end;
  }
  if(kind==='stale'){
   const plan=takePlan(s),taken=await d.apply(s,plan.moves);assert.equal(taken.loc0,-2);assert.equal(taken.cartheld,1);
   while(state(s).cartheld){await d.apply(s,[B]);}
   const relocated=await snapshot();assert.equal(relocated.relocations,1);assert.notEqual(relocated.loc0,relocated.old0);
   const route=seek(s,x=>x.player===relocated.old0,x=>!x.phase&&x.faults===1,[L,R,U,D,B]);await d.apply(s,route.moves);
   const before=await snapshot(),end=await d.apply(s,[A],false);same(before,end);assert.equal(end.pos,end.old0);assert.equal(end.loc0,relocated.loc0);assert.equal(end.recoveries,0);assert.equal(end.held,0);assert.equal(end.qualified,1);assert.equal(end.filed,0);return end;
  }
  if(kind==='host-clock'||kind==='partial')return partial();
  throw Error('unknown specimen negative '+kind);
 }
 async function lateHold(){
  let before=await partial();await o.advance(62_000);const end=await snapshot();same(before,end);assert(end.age>=620&&end.age>before.age);await want('cut',0);assert.equal(end.cartheld,1);return end;
 }
 async function canonicalFrame(){
  const s=await live();assert.equal(s.stage,8);assert.equal(s.variant,0);assert.equal(s.turn,0);
  const a=await d.apply(s,canonical());assert.equal(a.phase,0);assert.equal(a.pos,31);assert.equal(a.cart,30);assert.equal(a.nextcart,29);assert.equal(a.turn,9);assert.equal(a.faults,1);assert.equal(a.loc0,-2);assert.equal(a.loc1,34);assert.equal(a.held,0);assert.equal(a.cartheld,1);assert.equal(a.cartsteps,1);assert.equal(a.hint,1);assert.equal(a.filed,0);return a;
 }
 return {...d,n,read,snapshot,want,press:input,parameters,partial,win,avoid,lose,negative,lateHold,canonical:canonicalFrame,canonicalFrame,finishCanonical};
}
export const specimenMode={
 shell:'.misfiled-specimen-recovery',attr:'data-specimen-',control:'data-specimen-control',title:'[data-specimen-scene="title"]',
 id:'yard/pocket-misfiled-specimen-recovery',type:'misfiledspecimen',titleName:'Cursed Mansion 1300 (rules reference)',author:'Claudio (ImMrShrike)',
 titleDisplay:'Misfiled Specimen Recovery',driver:specimenAdapter,save:specimenSave,keys:specimenKeys,audioSilent:true,cut:'cut',seeded:true,
 shortMs:55_000,lateMs:62_000,lateMinMs:59_100,latePhase:0,fullKind:'specimen',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['cart','budget','stale','duplicate','preview','host-clock'],nativeFails:['cart','budget'],qualifiedTests:['cart','budget','stale','duplicate','host-clock'],jikkuriFail:'cart',
 ready:async g=>{await g.want('stage',8);await g.want('phase',0);await g.want('turn',0);await g.want('faults',0);await g.want('filed',0);await g.want('qualified',0);await g.want('held',0);await g.want('cartheld',0);},
 quiet:g=>g.want('cut',0),ordinaryQuiet:g=>g.want('cut',0),play:(g,i)=>g.win(i),avoid:g=>g.avoid(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),lateHold:g=>g.lateHold(),canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertSpecimenFullSave(save,s){
 assert.equal(s.stage,0);assert.equal(s.phase,1);assert.equal(s.filed,3);assert.equal(s.recoveredmask&1,1);assert.equal(s.recoveries,1);assert.equal(s.thefts,1);
 const zeros=Array(7).fill(0);assert.deepEqual(save,{v:1,open:2,best:s.score,scores:[s.score,...zeros],turns:[s.turn,...zeros],active:null});assert.equal(s.score,698);assert.equal(s.turn,40);
}
export function assertSpecimenActiveSave(save,s){
 assert.equal(s.stage,1);assert.equal(s.phase,0);assert.equal(s.qualified,1);assert.equal(save.v,1);assert.equal(save.open,2);assert.equal(save.active?.stage,1);
 assert(Array.isArray(save.active.history)&&save.active.history.length>0);
 const model=begin(1,false,0);for(const k of save.active.history){assert(valid.includes(k),'save real accepted gameplay');assert(act(model,k));}
 same(s,state(model));assert.equal(s.turn,save.active.history.length);assert.equal(s.loc0,-2);assert.equal(s.cartheld,1);assert.ok(s.cartsteps>=1);assert.equal(s.filed,0);
}
export function assertSpecimenRestored(s,prior){assert.equal(s.stage,1);assert.equal(s.phase,0);same(s,prior);assert.equal(s.loc0,-2);assert.equal(s.cartheld,1);}

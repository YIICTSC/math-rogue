import assert from 'node:assert/strict';
import {shapeDriver,shapeSave,shapeKeys} from './hidden-shape-driver.mjs';
import {fields,begin,act,state,plan,move,playQueries,A,B,L,R,U,D} from './hidden-shape-reference.mjs';
const arrays=['own','view','other','rows','cols','ownrows','owncols'];
function same(a,b,{transient=false}={}){for(const k of fields)if(k!=='age'&&(!transient||k!=='event'))assert.equal(a[k],b[k],'shape '+k);for(const k of arrays)assert.deepEqual(a[k],b[k],'shape '+k);}
function replay(a){
 const s=begin(a.stage,false,0);
 for(const [at,rot] of a.entries){
  move(s,at);if(!s.mode&&s.rot!==rot)act(s,B);
  const before=s.placed+s.turn;assert(act(s,A));assert.equal(s.placed+s.turn,before+1);assert.equal(s.phase,0);
 }
 move(s,a.cur);if(!s.mode&&s.rot!==a.rot)act(s,B);assert.equal(s.rot,a.rot);return s;
}
export function hiddenShapeAdapter(o){
 const reach=async(fn,label,delta=24)=>{for(let i=0;i<200;i++){if(await fn())return;await o.advance(delta);}throw Error('shape match never reached '+label);};
 const hold=key=>{const m=Object.keys(shapeKeys).find(k=>shapeKeys[k]===key);assert(m);return o.hold(Number(m));};
 const tapControl=o.touch?async k=>{
  const ctl=o.host.locator('[data-shape-control="'+k+'"]'),box=await ctl.boundingBox();assert(box&&box.width>=43.9&&box.height>=43.9,'44px real shape control');
  assert(await ctl.isEnabled());assert(await ctl.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),'native control center hit-testable');
  await o.page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
 }:undefined;
 const d=shapeDriver({host:o.host,advance:o.advance,hold,reach,tapControl}),n=d.n,read=d.raw,snapshot=d.read;
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'shape '+k+'='+v);
 const parameters=seed=>want('variant',(seed+2)&7);
 let model;
 async function live(){
  const actual=await snapshot();
  if(model){try{same(actual,state(model),{transient:true});return model;}catch{}}
  assert.equal(actual.phase,0);const short=actual.stage===8;
  model=begin(short?0:actual.stage,short,actual.variant);
  if(!short&&o.page){
   const save=await o.page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),shapeSave);
   if(save?.active?.entries){assert.equal(save.active.stage,actual.stage);model=replay(save.active);}
  }
  await d.exact(model,{transient:true});return model;
 }
 async function partial(){
  const s=await live();assert.equal(s.turn,0);assert.equal(s.placed,0);
  const p=plan(s.stage===8?0:s.stage,s.short,s.variant),first=p.moves.findIndex((k,i)=>i>=p.setup&&k===A)+1;
  const a=await d.apply(s,p.moves.slice(0,first));
  assert.equal(a.mode,1);assert.equal(a.turn,1);assert.equal(a.cpuTurns,1);assert.equal(a.mine,0);assert.equal(a.phase,0);assert.equal(a.qualified,1);
  assert.equal(a.view.filter(v=>v>0).length,1);assert.equal(a.view.filter(v=>v>=3).length,0);return a;
 }
 async function win(index=8){
  const s=await live();assert.equal(s.stage,index);
  const actions=s.mode?playQueries(structuredClone(s),'best'):plan(index===8?0:index,s.short,s.variant).moves;
  const r=await d.apply(s,actions);assert.equal(r.phase,1);assert.equal(r.mine,r.count);assert.ok(r.theirs<r.count);assert(r.score>0);return r;
 }
 async function lose(kind){
  const s=await live(),reason=kind==='cpu'?1:kind==='budget'?2:0;assert(reason);
  const p=plan(s.stage===8?0:s.stage,s.short,s.variant,2,reason);
  const prior=await d.apply(s,p.moves.slice(0,-1)),end=await d.apply(s,p.moves.slice(-1));assert.equal(prior.phase,0);assert.equal(end.phase,2);assert.equal(end.reason,reason);assert.equal(end.qualified,1);assert.equal(end.score,0);
  if(reason===1)assert.equal(end.theirs,end.count);else{assert.equal(end.turn,end.budget);assert.ok(end.theirs<end.count);}
  return end;
 }
 async function negative(kind){
  const s=await live();
  if(kind==='placement'){
   const before=await snapshot(),to=move(structuredClone(s),s.w-1);await d.apply(s,to);let bad=await d.apply(s,[A]);assert.equal(bad.placed,0);assert.equal(bad.event,1);assert.deepEqual(bad.own,before.own);
   const good=await d.apply(s,[B,A]);assert.equal(good.placed,1);assert.deepEqual(good.own.flatMap((v,i)=>v?[i]:[]),[s.w-1,2*s.w-1]);
   bad=await d.apply(s,[A,B,A]);assert.equal(bad.event,1);assert.equal(bad.placed,1);assert.deepEqual(bad.own,good.own);assert.equal(bad.qualified,0);assert.equal(bad.turn,0);assert.equal(bad.phase,0);return bad;
  }
  if(kind==='partial'||kind==='host-clock')return partial();
  if(kind==='duplicate'){
   const a=await partial(),b=await d.apply(s,[A]);assert.equal(b.event,3);
   same({...a,event:3},b);assert.equal(b.qualified,1);assert.equal(b.phase,0);return b;
  }
  throw Error('unrecognized negative '+kind);
 }
 async function lateHold(){
  const a=await partial();await o.advance(62_000);const b=await snapshot();same(a,b);assert(b.age>=620&&b.age>a.age);await want('cut',0);return b;
 }
 async function canonical(){
  const s=await live();assert.equal(s.stage,8);assert.equal(s.variant,0);assert.equal(s.turn,0);
  const path=plan(0,true,0).moves.slice(0,31),r=await d.apply(s,path);
  assert.equal(r.turn,4);assert.equal(r.mine,1);assert.equal(r.theirs,1);assert.equal(r.view.filter(v=>v===2).length,1);assert.equal(r.view.filter(v=>v>=3).length,3);assert.equal(r.phase,0);return r;
 }
 return {...d,n,read,snapshot,want,parameters,partial,win,lose,negative,lateHold,canonical,canonicalFrame:canonical,finishCanonical:()=>win(8)};
}
export const hiddenShapeMode={
 shell:'.hidden-shape-match',attr:'data-shape-',control:'data-shape-control',title:'[data-shape-scene="title"]',
 id:'lab/pocket-hidden-shape-match',type:'hiddenshape',titleName:'PlainRadarWar (abstract rule reference only)',author:'Atsuro Ida (iserlown-y)',titleDisplay:'Hidden Shape Match',
 driver:hiddenShapeAdapter,save:shapeSave,keys:shapeKeys,audioSilent:true,cut:'cut',seeded:true,
 shortMs:55_000,lateMs:62_000,lateMinMs:59_100,latePhase:0,fullKind:'hiddenshape',winPhase:1,lossPhase:2,cutPhase:3,discoverOnReady:false,progressBeforeWait:true,
 trials:['cpu','budget','partial','duplicate','placement','host-clock'],nativeFails:['cpu','budget'],qualifiedTests:['cpu','budget','partial','duplicate','host-clock'],jikkuriFail:'cpu',
 ready:async g=>{await g.want('stage',8);await g.want('phase',0);await g.want('placed',0);await g.want('turn',0);await g.want('qualified',0);},
 quiet:g=>g.want('cut',0),ordinaryQuiet:g=>g.want('cut',0),play:(g,i)=>g.win(i),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),negative:(g,k)=>g.negative(k),lateHold:g=>g.lateHold(),canonical:g=>g.canonicalFrame(),finishCanonical:g=>g.finishCanonical()
};
export function assertShapeFullSave(save,s){
 assert.equal(s.stage,0);assert.equal(s.phase,1);assert.equal(s.mine,s.count);
 const zeros=Array(7).fill(0);assert.deepEqual(save,{v:1,open:2,best:s.score,scores:[s.score,...zeros],turns:[s.turn,...zeros],active:null});
}
export function assertShapeActiveSave(save,s){
 assert.equal(s.stage,1);assert.equal(s.phase,0);assert.equal(s.qualified,1);assert.equal(save.v,1);assert.equal(save.open,2);assert.equal(save.active?.stage,1);
 assert.equal(save.active.entries.length,s.placed+s.turn);assert.equal(s.turn,1);assert.equal(s.cpuTurns,1);
 same(s,state(replay(save.active)),{transient:true});
}
export function assertShapeRestored(s,prior){assert.equal(s.stage,1);same(s,prior,{transient:true});assert.equal(s.turn,1);assert.equal(s.cpuTurns,1);}

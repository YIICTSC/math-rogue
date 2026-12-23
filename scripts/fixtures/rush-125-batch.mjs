import assert from 'node:assert/strict';
import {iceTrayDriver} from './icicle-tray-rush-driver.mjs';
import {campusCartDriver,campusCartShort} from './campus-cart-survey-rush-driver.mjs';
import {junctionDriver,trialMoves,charts} from './constellation-junction-rush-driver.mjs';
import {pulseDriver} from './pulse-rail-observatory-rush-driver.mjs';
import {assertBatch121Verdict,playBatch121Full} from './rush-121-batch.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
function ice(params){
 const g=iceTrayDriver(params);
 return {...g,read:g.attr,n:g.num,want:g.seek,press:g.tap};
}
function junction({page,touch,advance,reach}){
 const g=junctionDriver(page,{touch,advance});
 const read=async k=>String(await g.n(k.replace(/-([a-z])/g,(_m,c)=>c.toUpperCase())));
 return {...g,read,want:(k,v)=>reach(async()=>await read(k)===String(v),'junction '+k+'='+v)};
}
function pulse({host,hold,reach,advance}){
 const g=pulseDriver({host,hold:key=>hold(+Object.entries(keys).find(([,k])=>k===key)[0]),reach,advance});
 async function press(k){await g.press(keys[k]);}
 async function snapshot(){
  return host.evaluate(el=>Object.fromEntries(Object.entries(el.dataset).filter(([k])=>k.startsWith('pulse')).map(([k,v])=>[k.slice(5).toLowerCase(),Number(v)])));
 }
 async function lap(){
  const f=await snapshot();assert.equal(f.phase,0);assert.equal(f.lane,0);
  assert(f.marked<=1);assert(f.armor>0);
  if(f.x>=28&&f.dir>0)await press(1);
  else if(f.x<=10&&f.dir<0)await press(2);
  else await advance(82);
 }
 async function parkUntil(age){
  for(let i=0;i<1000;i++){
   const f=await snapshot();
   if(f.age>=age){assert.equal(f.phase,0);assert.equal(f.lane,0);assert(f.marked<=1);return f;}
   await lap();
  }
  throw Error('Pulse Rail never reached its genuine active movement horizon');
 }
 async function parkBeforeDeadline(timeLeft){
  for(let i=0;i<400;i++){
   const left=await timeLeft();
   assert(left>0,'charge laps must remain active just before the real Rush cutoff');
   if(left<=350){
    const f=await snapshot();
    assert.equal(f.phase,0);assert.equal(f.lane,0);assert.equal(f.marked,1);assert(f.armor>0);
    return;
   }
   await lap();
  }
  throw Error('Pulse Rail did not reach the actual host deadline margin');
 }
 async function lateWin(){
  for(let i=0;i<150;i++){
   const f=await snapshot();
   if(f.x>=17&&f.x<=24&&f.dir===1&&f.charge>=31&&f.marked===1){
    await press(8);await g.want('phase',1);await g.want('marked',2);return;
   }
   await lap();
  }
  throw Error('No real pulse charge aligned with second gate');
 }
 async function realCollisionLoss(){
  await press(8);await g.want('lane',1);
  for(let i=0;i<150;i++){
   const f=await snapshot();
   if(f.phase===2){assert.equal(f.armor,0);assert.equal(f.charges,0);assert.equal(f.marked,0);assert.equal(f.event,3);return;}
   const toward=f.sx>=f.x?1:-1;
   if(f.dir===toward)await advance(54);else await press(toward>0?2:1);
  }
  throw Error('No physical sentinel collisions');
 }
 async function reachUpper(){
  await g.want('marked',1);
  await reach(async()=>await g.n('x')>=67,'physical crossing of the second gate column on wrong track');
  await g.want('lane',0);await g.want('marked',1);await g.want('phase',0);
 }
 return {...g,press,snapshot,parkUntil,parkBeforeDeadline,lateWin,realCollisionLoss,reachUpper};
}
export const batch125Modes=[
 {id:'yard/pocket-icicle-tray-keeper',type:'icicletray',shell:'.icicle-tray-keeper',attr:'data-ice-',control:'data-ice-control',
  title:'[data-ice-scene="title"]',titleName:'Ravine Despoiler',author:'Ben Combee',titleDisplay:'Icicle Tray Keeper',
  selection:'routes',stage:'stage',cut:'cut',keys,save:'learning-rogue:icicle-tray-keeper:v1',driver:ice,hasNotice:true,
  cases:['tray-only','cursor-only','two-caught','gravity-no-credit','two-real-misses','host-clock'],fatal:'two-real-misses',
  ready:async g=>{await g.want('phase',0);await g.want('caught',0);await g.want('left',-1);},
  quiet:async g=>g.want('left',-1),
  play:async(g,i)=>{if(i===8){await g.first();await g.second();await g.want('caught',3);}else await g.solveStage();await g.want('phase',1);},
  fail:async g=>{await g.badFall();await g.want('caught',0);await g.want('phase',2);},
 },
 {id:'yard/pocket-campus-cart-survey',type:'campuscart',shell:'.campus-cart-survey',attr:'data-cart-',control:'data-cart-control',
  title:'[data-cart-scene="title"]',titleName:'Small Theft Auto',author:'Joël Coster',titleDisplay:'Campus Cart Survey Trail',
  selection:'levels',stage:'stage',cut:'cut',keys,save:'learning-rogue:campus-cart-survey:v1',driver:campusCartDriver,
  cases:['boxed-exit','first-check-only','without-cart-at-second','remote-remount-denied','empty-ink','host-clock'],fatal:'empty-ink',
  ready:async g=>{await g.want('phase',0);await g.want('cart',21);await g.want('left',-1);},
  quiet:async g=>{await g.want('left',-1);await g.want('untimed',1);},
  play:async(g,i)=>{await g.solve(i===8?-1:i);await g.want('stamped',i===8?3:5);await g.want('mounted',1);},
  fail:async g=>{await g.run([32,32,32]);await g.want('tickets',0);await g.want('phase',2);},
 },
 {id:'lab/pocket-constellation-junction',type:'constellation',shell:'.constellation-junction',attr:'data-junction-',control:'data-junction-control',
  title:'[data-junction-scene="title"]',titleName:'Dominoes',author:'Press Play On Tape',titleDisplay:'Constellation Junction Lab',
  selection:'routes',stage:'stage',cut:'cut',keys,save:'learning-rogue:constellation-junction:v1',saveFormat:'records',points:'total',driver:junction,
  cases:['one-star','tile-collision','wrong-terminal','unflipped-tile','straight-dead-end','host-clock'],fatal:'straight-dead-end',
  ready:async g=>{await g.want('phase',0);await g.want('placed',0);await g.want('left',-1);},
  quiet:async g=>g.want('left',-1),
  play:async(g,i)=>{const f=await g.solve(i===8?trialMoves:charts[i]);assert.equal(f.phase,1);if(i===8)assert.equal(f.lights,3);},
  fail:async g=>{await g.press(16);await g.want('report',8);await g.want('phase',2);},
 },
 {id:'yard/pocket-pulse-rail-observatory',type:'pulserail',shell:'.pulse-rail-observatory',attr:'data-pulse-',control:'data-pulse-control',kanaLabel:'ひかりの レール かんそくじょの えきしょう',
  title:'[data-pulse-scene="title"]',titleName:'Paku Paku',author:'OBONO / ABA Games',titleDisplay:'Pulse Rail Observatory',
  selection:'levels',stage:'stage',cut:'cut',keys,save:'learning-rogue:pulse-rail-observatory:v1',driver:pulse,
  cases:['idle-upper','first-gate-upper','early-lane-return','reverse-without-survey','three-physical-collisions','host-clock'],fatal:'three-physical-collisions',
  ready:async g=>{await g.want('phase',0);await g.want('left',-1);await g.want('lane',0);},
  quiet:async g=>g.want('left',-1),
  play:async(g,i)=>{if(i===8)await g.solveShort();else if(i===0)await g.solveFirstFull();else throw Error('Full audio must exercise actual steering on subsequent pulse routes');},
  fail:async g=>g.realCollisionLoss(),
  lateHold:async g=>g.parkUntil(1300),
  lateWin:async g=>g.lateWin(),
  audioSample:async g=>{const old=await g.n('dir');await g.press(16);await g.want('dir',-old);await g.want('phase',0);},
 },
];
export function batch125Cases(){
 const sizes=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch125Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...sizes.map(([w,h,t],i)=>[w,h,t,false,mode,true,false,false,null,null,null,null,mode.cases[i]]),
 ]);
}
export async function playBatch125Short({mode,test,driver:g,advance,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();await mode.ready(g);
 assert.equal(await saved(),null);assert.equal(await record(),null);
 if(wins){await mode.play(g,8);await reach(async()=>!!(await saved()),'actual new short win discovers the full game');}
 else if(test===mode.fatal)await mode.fail(g);
 else if(test==='host-clock'){
  if(mode.type==='pulserail'){
   await g.parkUntil(303);await g.want('phase',0);assert.equal(await g.n('lane'),0);
   assert((await g.n('charges'))>1,'safe physical turns recharge in real play');
  }else{
   await advance(Math.max(0,10_800-(await page.evaluate(()=>performance.now())-playAt)));
   if(mode.type==='icicletray'){await g.tray(1);await g.want('caught',0);}
   if(mode.type==='campuscart'){await g.press(2);await g.want('cart',22);}
   if(mode.type==='constellation'){await g.attach(trialMoves[0]);await g.want('placed',1);}
  }
  await g.want('left',-1);await g.want('phase',0);assert.equal((await state()).tag,'play');
 }else if(mode.type==='icicletray'){
  if(test==='tray-only'){await g.tray(4);await g.want('caught',0);await g.want('removed',0);}
  else if(test==='cursor-only'){await g.select(16);await g.want('cursor',16);await g.want('fall',0);}
  else if(test==='two-caught'){await g.first();await g.want('caught',2);await g.want('phase',0);}
  else if(test==='gravity-no-credit'){
   await g.tray(1);await g.unclip(13);await g.want('fall',2);await g.want('caught',0);await proof('physical-fall-before-any-catch');
  }else throw Error(test);
 }else if(mode.type==='campuscart'){
  if(test==='boxed-exit'){await g.boxed();await g.want('phase',0);}
  else if(test==='first-check-only'){await g.run(campusCartShort.slice(0,4));await g.want('stamped',1);await g.want('mounted',1);}
  else if(test==='without-cart-at-second'){await g.survey();await g.want('pos',45);await g.want('phase',0);await proof('walker-and-real-parked-cart');}
  else if(test==='remote-remount-denied'){await g.survey();await g.press(16);await g.want('event',7);await g.want('pos',45);await g.want('cart',24);}
  else throw Error(test);
 }else if(mode.type==='constellation'){
  const branch=await g.attach(trialMoves[0]);assert.equal(branch.placed,1);assert.equal(branch.links,3);
  if(test==='one-star'){const f=await g.attach(trialMoves[1]);assert.equal(f.lights,1);assert.equal(f.phase,0);}
  else if(test==='tile-collision'){const f=await g.attach([3,3,0,0]);assert.equal(f.report,2);assert.deepEqual(f.board,branch.board);}
  else if(test==='wrong-terminal'){const f=await g.attach([3,3,3,3]);assert.equal(f.report,3);assert.deepEqual(f.board,branch.board);}
  else if(test==='unflipped-tile'){await g.attach(trialMoves[1]);const f=await g.attach([3,3,1,1]);assert.equal(f.report,1);assert.equal(f.lights,1);}
  else throw Error(test);
 }else if(mode.type==='pulserail'){
  if(test==='idle-upper'){await g.want('lane',0);await g.want('marked',1);}
  else if(test==='first-gate-upper'){await g.reachUpper();}
  else if(test==='early-lane-return'){
   await g.want('marked',1);await g.press(8);await g.want('lane',1);await g.press(4);await g.want('lane',0);
   assert.equal(await g.n('marked'),1);await g.parkUntil(140);
   // The car never stops moving. Keep cruising the upper charge strip instead of
   // releasing it for ~7 s, when a genuine third collision can beat the host clock.
   await g.parkBeforeDeadline(async()=>(mode.shortMs??12_000)-((await page.evaluate(()=>performance.now()))-playAt));
  }else if(test==='reverse-without-survey'){
   await reach(async()=>await g.n('x')>=18,'pulse car physically advances');await g.press(1);await g.want('dir',-1);await g.want('marked',0);
   await g.parkUntil(140);
  }else throw Error(test);
 }
 if(!wins)assert.equal(await saved(),null);
 assert.equal(await record(),null,'short game never writes archive course state');
}
export const assertBatch125Verdict=assertBatch121Verdict;
export async function playBatch125Full(args){
 if(args.mode.hasNotice)assert.equal(await args.host.locator('a[href$="NOTICE.txt"]').count(),1);
 await playBatch121Full(args);
}

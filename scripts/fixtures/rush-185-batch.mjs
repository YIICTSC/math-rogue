import assert from 'node:assert/strict';
import {plans as wheelPlans} from './elastic-wheel-lab-driver.mjs';
import {planNextPin,holdToReach,unpackAttrs,dist} from './rotary-anchor-driver.mjs';
import {mosaicDriver,mosaicKeys,mosaicSave} from './dot-count-mosaic-driver.mjs';
import {swingDriver,swingKeys,swingSave} from './swing-cloud-relay-driver.mjs';
import {make as makeSwing} from './swing-cloud-relay-reference.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const basic=(slug,tag)=>({shell:'.'+slug,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',audioSilent:true,keys,cut:'cut',shortMs:24_000});
function readers(o,tag){
 const read=k=>o.host.getAttribute('data-'+tag+'-'+k),n=async k=>Number(await read(k)),want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 return {read,n,want};
}
function wheel(o){
 const {read,n,want}=readers(o,'wheel');
 const tick=async(n=1)=>o.advance(n*34);
 const press=async k=>{const release=await o.hold(k);try{await tick();}finally{await release();}await tick();};
 async function configure(m,air,slope){
  if(await n('mode')===3&&!await n('phase'))await press(32);
  for(const [row,k,v] of [[0,'material',m],[1,'air',air],[2,'slope',slope]]){
   for(let i=0;i<4&&await n('row')!==row;i++)await press(8);
   await want('row',row);
   for(let i=0;i<4&&await n(k)!==v;i++)await press(await n(k)<v?2:1);
   await want(k,v);
  }
 }
 async function fire(charge=20){
  const release=await o.hold(16);
  try{
   await tick();
   for(let i=0;i<160&&await n('charge')!==charge;i++)await o.advance(17);
   await want('mode',1);await want('charge',charge);
  }finally{await release();}
  await want('mode',2);await want('launch-charge',charge);
 }
 async function finish(){
  for(let i=0;i<150&&await n('mode')===2;i++)await tick(4);
  await want('mode',3);
 }
 async function win(){const p=wheelPlans[await n('stage')];assert(p);await configure(...p.slice(0,3));await fire(p[3]);await finish();await want('phase',1);await want('hits',3);assert((await n('x'))/256>=await n('target'));}
 async function lose(kind='short-loss'){
  for(let i=0;i<3;i++){await configure(1,1,0);await fire(kind==='marker-loss'?20:1);await finish();await want('spent',i+1);}
  await want('phase',2);await want('reason',kind==='marker-loss'?2:1);
 }
 async function partial(){await configure(1,1,0);await fire(1);await finish();await want('spent',1);await want('phase',0);}
 return{read,n,want,tick,press,configure,fire,finish,win,lose,partial,advance:o.advance};
}
function rotary(o){
 const {read,n,want}=readers(o,'rotary');
 const snap=()=>o.host.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('rotary')).map(([k,v])=>[k.slice(6).toLowerCase(),v]))).then(unpackAttrs);
 const press=async k=>{const release=await o.hold(k);await release();await o.advance(100);};
 async function beats(count){
  if(!count)return;const goal=await n('ticks')+count;
  for(let guard=0;guard<1000;guard++){const now=await n('ticks');if(now===goal)return;assert(now<goal,'rotary exact native tick did not overshoot');assert.equal(await n('phase'),0);await o.advance(Math.max(17,Math.min(700,80*(goal-now-1))));}
  throw Error('rotary exact clock did not reach '+goal);
 }
 async function link(){
  const s=await snap(),plan=planNextPin(s);await beats(plan.wait);
  const before=await snap();assert.equal(before.hint,plan.hold);assert.equal(holdToReach(before),plan.hold);
  const release=await o.hold(16);let contact;
  try{
   for(let guard=0;guard<240;guard++){
    const q=await snap();
    if(q.anchor===s.anchor+1){contact=q;break;}
    assert.equal(q.anchor,s.anchor,'no skipped anchor');
    assert.equal(q.phase,0,'not terminal without geometric contact');
    assert(q.ticks<=before.ticks+plan.hold+2,'capture outside exact geometry window');
    await o.advance(17);
   }
   assert(contact,'actual higher anchor intersection');
   assert(Math.abs(contact.ticks-before.ticks-plan.hold)<=2);
   assert.equal(contact.anchor,s.anchor+1);assert.equal(contact.lock,1);assert.equal(contact.catches,contact.anchor);
   assert.equal(contact.catchDistance,dist({x:contact.catchX,h:contact.catchY},contact.pins[contact.anchor]));
   assert(contact.catchDistance<=contact.tolerance**2);assert(contact.height>before.height);
  }finally{await release();}
  return contact;
 }
 async function win(){while(await n('phase')===0)await link();await want('phase',1);await want('anchor',await n('goal'));await want('score',100*await n('goal')+50);}
 async function tiny(){const release=await o.hold(16);try{await beats(1);}finally{await release();}await beats(2);await want('started',1);await want('anchor',0);await want('mode',0);}
 async function lose(kind='early-loss'){
  await want('phase',0);
  if(kind==='overlong-loss'){
   let s=await snap(),wait=0;while(wait<65&&holdToReach(s,(s.angle+wait*s.speed)&63)!==0)wait++;
   assert(wait<65,'choose a real geometric miss');await beats(wait);
   const release=await o.hold(16);
   try{for(let i=0;i<28&&await n('mode')!==2&&await n('phase')===0;i++)await beats(1);}
   finally{await release();}
   await want('reason',2);
  }else{
   const release=await o.hold(16);try{await beats(3);}finally{await release();}await beats(1);await want('reason',1);
  }
  await want('mode',2);const h=await n('height');
  for(let i=0;i<300&&await n('phase')===0;i++)await o.advance(17);
  await want('phase',2);assert(await n('height')<h&&await n('height')<await n('camera')-4);
 }
 return{read,n,want,press,beats,snap,link,win,lose,tiny,advance:o.advance};
}
function mosaic(o){
 const tapControl=async k=>{const release=await o.hold(k);await release();};
 return mosaicDriver({...o,tapControl,hold:k=>o.hold(Number(Object.keys(mosaicKeys).find(n=>mosaicKeys[n]===k)))});
}
function swing(o){
 const tapControl=async k=>{const release=await o.hold(k);await release();};
 const d=swingDriver({...o,tapControl,hold:k=>o.hold(Number(Object.keys(swingKeys).find(n=>swingKeys[n]===k)))});
 async function parameters(seed){const variant=await d.n('variant');assert(variant>=0&&variant<8);if(seed!==undefined)assert.equal(variant,(seed+2)&7);const s=makeSwing(0,true,variant);for(const k of ['goal','length','gap','dx','dy','speed','amplitude','gravity','radius'])await d.want(k,s[k]);}
 async function postLoss(){await d.partial();for(let i=0;i<180&&await d.n('vx')>=-200;i++)await d.step();assert(await d.n('vx')<-200);await d.release();await d.want('phase',3);await d.want('transfers',1);assert(await d.n('reason')>0);}
 return {...d,parameters,postLoss};
}
const wheelQuiet=async g=>{await g.want('host',1);await g.want('short',1);};
const rotaryQuiet=async g=>{await g.want('left',-1);await g.want('untimed',1);};
const mosaicQuiet=async g=>{await g.want('left',-1);await g.want('untimed',1);};
const mosaicOrdinary=async g=>{await g.want('left',-1);await g.want('untimed',0);};
const swingQuiet=async g=>{await g.want('cut',0);await g.parameters();};
export const swingNaturalSeeds=Object.freeze({"0":1025846,"1":429479,"2":415024,"3":531457,"4":596818,"5":194155,"6":323492,"7":118197});
export const batch185Modes=[
 {...basic('elastic-wheel-lab','wheel'),id:'yard/pocket-elastic-wheel-lab',type:'elasticwheel',titleName:'Tire Tester',author:'Jay Chugstein (jaychugstein)',titleDisplay:'Elastic Wheel Lab',driver:wheel,save:'learning-rogue:elastic-wheel-lab:v1',discoverOnReady:true,lateMs:45_000,fullKind:'wheel',progressBeforeWait:true,
  trials:['short-loss','marker-loss','one-pass-miss','setup-only','idle','host-clock'],nativeFails:['short-loss','marker-loss'],qualifiedTests:[],
  ready:async g=>{await g.want('scene','field');await g.want('phase',0);await g.want('stage',8);await g.want('spent',0);await g.want('mode',0);await g.want('target',270);},
  quiet:wheelQuiet,ordinaryQuiet:wheelQuiet,play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='one-pass-miss')await g.partial();else if(k==='setup-only'){await g.press(8);await g.want('row',1);}await g.want('phase',0);}
 },
 {...basic('pin-climb-rotary-anchor','rotary'),id:'roof/pocket-pin-climb-rotary-anchor',type:'rotaryanchor',titleName:'Pin Climb',author:'OBONO / ABA Games (Kenta Cho)',titleDisplay:'Pin Climb: Rotary Anchor Ascent',driver:rotary,save:'learning-rogue:pin-climb-rotary-anchor:v1',lateMs:43_000,fullKind:'rotary',
  trials:['early-loss','overlong-loss','one-link','tap-only','idle','host-clock'],nativeFails:['early-loss','overlong-loss'],qualifiedTests:['early-loss','overlong-loss','one-link','tap-only','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('anchor',0);await g.want('goal',3);await g.want('started',0);},
  quiet:rotaryQuiet,ordinaryQuiet:rotaryQuiet,play:g=>g.win(),fail:(g,k)=>g.lose(k),progress:g=>g.tiny(),
  negative:async(g,k)=>{if(k==='one-link'){await g.link();await g.want('anchor',1);}else if(k==='tap-only')await g.tiny();else {await g.press(2);await g.press(32);await g.want('started',0);}await g.want('phase',0);}
 },
 {...basic('dot-count-mosaic','mosaic'),id:'lab/pocket-dot-count-mosaic',type:'dotmosaic',titleName:'Dot Arduboy Edition (rules reference)',author:'Sergei Petrov (SuperSolik) / OuzzGame (concept)',titleDisplay:'Dot-count Mosaic',driver:mosaic,save:mosaicSave,lateMs:47_500,fullKind:'mosaic',
  trials:['three-errors','one-dot','one-wrong','direction-only','blank-check','host-clock'],nativeFails:['three-errors'],qualifiedTests:['three-errors','one-dot','one-wrong','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('board',0);await g.want('checks',0);await g.want('width',4);await g.want('height',3);await g.want('total',6);},
  quiet:mosaicQuiet,ordinaryQuiet:mosaicOrdinary,play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.partial(1),
  negative:async(g,k)=>{if(k==='one-dot')await g.partial(1);else if(k==='one-wrong'){await g.setTo(1);await g.press(32);await g.want('errors',1);await g.press(32);await g.want('checks',1);}else if(k==='direction-only'){await g.press(2);await g.want('board',0);}else {await g.press(32);await g.press(32);await g.want('checks',0);}await g.want('phase',0);}
 },
 {...basic('swing-cloud-relay','swing'),id:'roof/pocket-swing-cloud-relay',type:'swingcloud',titleName:'Ball Tour',author:'OBONO / ABA Games (Kenta Cho)',titleDisplay:'Swing Cloud Relay',driver:swing,save:swingSave,keys:swingKeys,shortMs:20_000,lateMs:45_000,fullKind:'swing',winPhase:2,lossPhase:3,cutPhase:4,fullPhase:2,seeded:true,progressBeforeWait:true,extraNotice:'ORIGINAL-LICENSE.txt',
  trials:['backward-loss','post-first-loss','one-transfer','guide-only','idle','host-clock'],nativeFails:['backward-loss','post-first-loss'],qualifiedTests:['backward-loss','post-first-loss','one-transfer','host-clock'],
  ready:async g=>{await g.want('phase',0);await g.want('stage',8);await g.want('anchor',0);await g.want('releases',0);await g.want('transfers',0);await g.want('goal',2);await g.parameters();},
  quiet:swingQuiet,ordinaryQuiet:swingQuiet,play:g=>g.win(),fail:(g,k)=>k==='post-first-loss'?g.postLoss():g.lose(),progress:g=>g.partial(),
  negative:async(g,k)=>{if(k==='one-transfer')await g.partial();else if(k==='guide-only'){await g.step(32);await g.want('guide',0);await g.want('releases',0);}else {await g.step(2);await g.want('releases',0);}await g.want('phase',0);}
 }
];
export function batch185Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch185Modes.flatMap(m=>[[1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],[568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
 ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady&&!m.qualifiedTests.includes(m.trials[i]),false,false,null,null,null,null,m.trials[i]])]);
}
const noScore=async(record,saved,mode,reach,qualified)=>{
 assert.equal(await record(),null,'trial never changes complete cabinet save');
 if(qualified){await reach(async()=>!!(await saved()),'actual qualification discovers only the cabinet');assert.deepEqual(await saved(),{best:0});}
 else assert.equal(await saved(),null);
};
export async function playBatch185Short({mode,test,driver:g,wins,host,page,record,saved,reach,advance,state,playAt,seed}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await mode.ordinaryQuiet(g);
 if(mode.seeded)await g.parameters(seed);
 await noScore(record,saved,mode,reach,!!mode.discoverOnReady||(!!mode.tickQualification&&await g.n('ticks')>0));
 if(wins){await mode.play(g,8);await reach(async()=>!!await saved(),'genuine native clear discovers actual entry');}
 else if(mode.nativeFails.includes(test))await mode.fail(g,test);
 else if(test==='host-clock'){
  if(mode.progressBeforeWait)await mode.progress(g);
  const late=mode.shortMs-1400;await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));if(!mode.progressBeforeWait)await mode.progress(g);
  assert(await g.n('phase')<(mode.winPhase??1),'partial real action has not finished');assert.equal((await state()).tag,'play');
 }else await mode.negative(g,test);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function assertBatch185Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const fatal=!wins&&mode.nativeFails.includes(test),dt=(await page.evaluate(()=>performance.now()))-playAt;
 assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?(mode.winPhase??1):fatal?(mode.lossPhase??2):(mode.cutPhase??3));await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native verdict before deadline '+dt);
 if(!wins)await noScore(record,saved,mode,reach,!!mode.discoverOnReady||mode.qualifiedTests.includes(test));else assert.equal(await record(),null);
}
export async function enterBatch185Full(mode,g,host,index){
 await g.want('scene','title');await host.locator('['+mode.control+'="16"]:enabled').waitFor({timeout:30_000});await host.focus();
 await g.press(16);await g.want('scene','levels');await g.want('stage',index);
 await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch185Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null);const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt',...(mode.extraNotice?[mode.extraNotice]:[])])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enterBatch185Full(mode,g,host,0);await mode.play(g,0);await g.want('phase',mode.winPhase??1);
 const save=await record(),pts=await g.n('score');assert(pts>0);assert.equal(save?.open,2);assert.equal(save?.best,pts);
 if(mode.fullKind==='wheel'){assert.deepEqual(save.distances,[Math.floor((await g.n('x'))/256),0,0,0,0,0,0,0]);assert.deepEqual(save.attempts,[await g.n('spent'),0,0,0,0,0,0,0]);}
 else if(mode.fullKind==='mosaic'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);}
 else if(mode.fullKind==='swing'){assert.deepEqual(save.scores,[pts,0,0,0,0,0,0,0]);assert.deepEqual(save.stars,[await g.n('stars'),0,0,0,0,0,0,0]);assert.deepEqual(save.distances,[await g.n('distance'),0,0,0,0,0,0,0]);}
 else assert.deepEqual(save,{open:2,best:pts});
 await reach(async()=>(await saved())?.best===pts,'real full clear updates correct library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores archive focus');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await g.want('scene','title');await g.want('open',2);assert.deepEqual(await record(),save);
 await enterBatch185Full(mode,g,host,1);assert.deepEqual(await record(),save);
 await proof('actual-full-cabinet-resume');
}

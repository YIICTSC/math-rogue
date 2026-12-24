import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sprintDriver,sprintSave,sprintControls} from './skybridge-sprint-driver.mjs';
import {wordsDriver,wordsSave,keys as wordsKeys,primary,wrong} from './word-specimens-rush-driver.mjs';
import {clinicDriver,clinicSave,clinicKeys} from './komorebi-clinic-rush-driver.mjs';
import {snapshot,decideGear} from './gear-rescue-driver.mjs';

const remap=(o,d,adjust)=>{const read=async k=>adjust(k,d);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,k);return Number(v);};
 const want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),k+'='+v);
 return {...d,read,n,want};};
const transform=(v,f)=>v===null?null:String(f(v));
const sprint=o=>remap(o,sprintDriver(o),async(k,d)=>d.read(k==='score'?'points':k));
const words=o=>remap(o,wordsDriver(o),async(k,d)=>d.value(k));
const clinic=o=>remap(o,clinicDriver(o),async(k,d)=>{
 if(k==='scene')return transform(await d.read(k),v=>v==='shift'?'levels':v);
 if(k==='stage')return transform(await d.read(k),v=>Math.max(0,Number(v)-1));
 if(k==='phase')return transform(await d.read(k),v=>({2:3,3:2})[v]??v);
 return d.read(k);
});
let gearBytes;
function gear({host,hold,reach,advance}){
 const val=k=>host.getAttribute('data-gear-'+k);
 const read=async k=>k==='scene'?transform(await val(k),v=>v==='map'?'levels':v):
   k==='phase'?val('outcome'):k==='open'?transform(await val('mask'),v=>(Number(v)&1)?2:1):val(k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,k);return Number(v);};
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'gear '+k+'='+v);
 async function press(mask){const release=await hold(mask);try{await advance(24);}finally{await release();}await advance(26);}
 let e, previous=0;
 async function play(stage,short,mode,ticks=5000){
  const at=await n('ticks');
  if(!e||at<=5||at!==e.gear_get(18)||stage!==e.gear_get(1)){
   assert(at<8,'reference starts only at entry, no test state injection: '+at);
   gearBytes??=readFile(new URL('../../public/arcade/gear-rescue/core.wasm',import.meta.url));
   e=(await WebAssembly.instantiate(await gearBytes)).instance.exports;
   e.gear_begin(stage,+short,+short);for(let i=0;i<at;i++)e.gear_tick(0);previous=0;
  }
  const tape=[];
  for(let i=0;i<ticks&&!e.gear_get(0);i++){
   const f=snapshot(e);
   const mask=mode==='wait'?decideGear(f,previous,false)&~16:decideGear(f,previous);
   const prior=tape.at(-1);if(prior?.mask===mask)++prior.steps;else tape.push({mask,steps:1});
   previous=mask;e.gear_tick(mask);
  }
  // Generate controller choices on the independent exact candidate kernel and
  // play them through the real browser keyboard or touch controls. Only clocks
  // and the visible, live cabinet state are read; game state is never altered.
  let target=at;
  for(const {mask,steps} of tape){
   target+=steps;
   const release=mask?await hold(mask):null;
   try{
    if(steps>1)await advance(Math.floor((steps-1)*1000/60));
    await tightReach(async()=>await n('ticks')>=target || await n('phase')>0,'native timeline reaches '+target);
    assert.equal(await n('ticks'),target,'a real cabinet receives every scripted input tick');
   }finally{await release?.();}
  }
  assert.equal(await n('phase'),e.gear_get(0));assert.equal(await n('fixed'),e.gear_get(10));assert.equal(await n('score'),e.gear_get(12));
 }
 const tightReach=async(f,k)=>{for(let i=0;i<100;i++){if(await f())return;await advance(1);}throw Error(k);};
 async function idleLoss(){
  assert((await n('ticks'))<8,'start the no-input loss on a clean stage');
  // No controller input at all. Let the actual browser run the hazards; wait for
  // its own terminal event rather than assuming requestAnimationFrame cadence.
  await advance(6_000);
  await reach(async()=>await n('phase')>0,'native third unaided collision');
  await want('phase',2);await want('damage',3);await want('fixed',0);await want('ticks',466);
 }
 return {read,n,want,press,play,idleLoss};
}
const cabin=(name,tag)=>({shell:'.'+name,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',selection:'levels',stage:'stage',localGate:true});
const aliasKit=async(g,t)=>{
 if(t==='step-only')await g.press(2);
 else if(t==='partial-treatment'){const [x,,k]=await g.guest(0);await g.move(x);await g.care(k,205);assert.equal(await g.n('served'),0);}
 else if(t==='wrong-tool-once'){const [x,,k]=await g.guest(0);await g.move(x);await g.care((k+1)%3);await g.want('mistakes',1);}
 await g.want('served',0);await g.want('phase',0);
};
export const batch141Modes=[
 {...cabin('skybridge-sort-sprint','sprint'),id:'yard/pocket-skybridge-sort-sprint',type:'skybridge',
  titleName:'Street Racer',author:'marggines',titleDisplay:'Skybridge Sort Sprint',cut:'cut',keys:sprintControls,save:sprintSave,driver:sprint,shortMs:15_000,lateMs:44_000,
  trials:['first-tag-only','shift-only','low-pace','idle','missed-parcels','host-clock'],fatal:'missed-parcels',
  ready:async g=>{await g.want('phase',0);await g.want('stamps',0);},
  quiet:async g=>{await g.want('untimed',1);await g.want('left',-1);},
  ordinaryQuiet:async g=>{await g.want('untimed',0);await g.want('left',-1);},
  play:(g,i)=>g.solve(i),fail:g=>g.miss(),progress:g=>g.press(2),
  negative:async(g,t)=>{if(t==='first-tag-only'){await g.scan(8,0);await g.want('stamps',1);
      await g.press(32);await g.press(32);await g.press(32);await g.want('speed',0);}
   else if(t==='shift-only')await g.press(4);
   else if(t==='low-pace'){await g.lowPace();await g.press(32);await g.want('speed',0);}
   await g.want('phase',0);
  },
 },
 {...cabin('word-specimens','words'),id:'lab/pocket-word-specimens',type:'wordspecimens',
  titleName:'Term Twirl',author:'Corruptio',titleDisplay:'Word Specimen Room',keys:wordsKeys,save:wordsSave+':ja',driver:words,shortMs:18_000,lateMs:46_000,
  trials:['first-word','hand-only','duplicate-word','idle','three-wrong-words','host-clock'],fatal:'three-wrong-words',
  ready:async g=>{await g.want('phase',0);await g.want('level',8);await g.want('done',0);},
  quiet:g=>g.want('untimed',1),ordinaryQuiet:g=>g.want('untimed',0),
  play:async(g,i)=>{
   const isEnglish=/^[A-Z]/.test(await g.read('rack'));
   const js=[['なつ','みかん','なつみかん'],['もも','くも','くもり'],['とり','おと','おんがく']];
   const en=[['SEA','NOTE','STONE'],['APE','SEA','APPLE'],['OLD','COLD','CLOUD']];
   await g.solve(i===8?(isEnglish?primary.en:primary.ja):(isEnglish?en[i]:js[i]));
  },
  fail:async g=>{for(let i=0;i<3;i++)await g.submit(wrong.ja);await g.want('phase',2);},
  progress:g=>g.press(2),
  negative:async(g,t)=>{if(t==='first-word'||t==='duplicate-word'){await g.submit(primary.ja[0]);if(t==='duplicate-word')await g.submit(primary.ja[0]);await g.want('done',1);}
   else if(t==='hand-only'){await g.fill(primary.ja[0]);await g.want('done',0);}
   await g.want('phase',0);
  },
 },
 {...cabin('komorebi-clinic','clinic'),id:'yard/pocket-komorebi-clinic',type:'komorebiclinic',
  titleName:'Monpals',author:'Revlis64',titleDisplay:'Komorebi Clinic',cut:'cut',keys:clinicKeys,save:clinicSave,driver:clinic,manualSelect:true,
  discoverOnReady:true,soundLabel:'Game sounds',shortMs:23_000,lateMs:48_000,
  trials:['step-only','partial-treatment','wrong-tool-once','idle','three-wrong-supplies','host-clock'],fatal:'three-wrong-supplies',
  ready:async g=>{await g.want('phase',0);await g.want('served',0);},
  quiet:async g=>{await g.want('untimed',1);await g.want('left',-1);},ordinaryQuiet:async g=>{await g.want('untimed',0);await g.want('left',-1);},
  play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.press(2),negative:aliasKit,
 },
 {...cabin('gear-rescue','gear'),id:'yard/pocket-gear-rescue',type:'gearrescue',
  titleName:'TechnoMonkey',author:'Zachariah Falgout',titleDisplay:'Gear Rescue Workshop',cut:'cut',keys:sprintControls,save:'learning-rogue:gear-rescue:v1',driver:gear,manualSelect:true,
  discoverOnReady:true,shortMs:16_000,lateMs:43_000,
  trials:['survive-without-repair','jump-without-repair','zero-pulses','still-no-pulses','three-collisions','host-clock'],fatal:'three-collisions',
  ready:async g=>{await g.want('phase',0);await g.want('fixed',0);},
  quiet:g=>g.want('left',-1),
  play:(g,i)=>g.play(i===8?0:i,i===8,'win'),
  fail:g=>g.idleLoss(),
  negative:async g=>{await g.play(0,true,'wait',Math.max(0,925-await g.n('ticks')));await g.want('fixed',0);await g.want('phase',0);},
  lateHold:async g=>{await g.play(0,true,'wait',2550);await g.want('fixed',0);},
  nextFull:async(g,i)=>{await g.press(32);await g.want('scene','levels');await g.press(2);await g.want('stage',i);await g.press(32);await g.want('scene','field');},
 },
];
export function batch141Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch141Modes.flatMap(m=>[
  [1280,800,false,true,m,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,m,false,false,false,null,null,null,null,'solve'],
  ...touch.map(([w,h,t],i)=>[w,h,t,false,m,!m.discoverOnReady,false,false,null,null,null,null,m.trials[i]]),
 ]);
}
const noRecord=async(record,saved,mode,reach)=>{
 assert.equal(await record(),null,'trial cannot mutate full-game cabinet storage');
 if(mode.discoverOnReady){await reach(async()=>!!(await saved()),'real ready cabinet records the encounter');assert.deepEqual(await saved(),{best:0},'ordinary encounter alone earns no full-game score');}
 else assert.equal(await saved(),null,'this cabinet requires a clear to reveal its full entry');
};
export async function playBatch141Short({mode,test,driver:g,wins,host,record,saved,reach,advance,page,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await (mode.ordinaryQuiet??mode.quiet)(g);
 await noRecord(record,saved,mode,reach);
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'genuine host clear discovers its actual full cabinet');assert.equal(await record(),null);
 } else {
  if(test===mode.fatal)await mode.fail(g);
  else if(mode.type==='gearrescue')await mode.negative(g,test);
  else if(test==='host-clock'){
   const late=mode.shortMs-1_400;
   await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
   await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');
  } else await mode.negative(g,test);
  await noRecord(record,saved,mode,reach);
 }
}
export async function assertBatch141Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
 const outcome=await verdict.getAttribute('data-outcome'),dt=(await page.evaluate(()=>performance.now()))-playAt;
 const fatal=!wins&&test===mode.fatal;
 assert.equal(outcome,wins?'clear':fatal?'mistake':'time',mode.id+' '+test);
 await g.want('phase',wins?1:fatal?2:3);
 if(mode.cut)await g.want(mode.cut,!wins&&!fatal?1:0);
 if(!wins&&!fatal)assert(dt>=mode.shortMs-500&&dt<=mode.shortMs+3000,mode.id+' true host deadline '+dt);
 else assert(dt<mode.shortMs,mode.id+' direct native result within timer '+dt);
 if(!wins)await noRecord(record,saved,mode,reach);
 else assert.equal(await record(),null);
}
async function enter(mode,g,host,index) {
 await g.want('scene','title');await host.focus();await g.press(16);await g.want('scene','levels');
 if(mode.manualSelect)while((await g.n('stage'))<index)await g.press(2);
 await g.want('stage',index);await g.press(16);await g.want('scene','field');await g.want('stage',index);
}
export async function playBatch141Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null,'not yet in the full version');
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 const credit=mode.packageOnlyLicense?['SOURCE.txt','BUILD.txt']:['COPYING.txt','SOURCE.txt','BUILD.txt'];
 for(const n of credit)assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 if(mode.packageOnlyLicense){
  const source=await host.locator('a[href$="SOURCE.txt"]').evaluate(a=>a.href);
  const license=await page.request.get(new URL('COPYING.txt',source).href);
  assert(license.ok()&&(await license.text()).includes(mode.licensePhrase??'Permission is hereby granted'));
 }
 const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
 if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5);
 await enter(mode,g,host,0);await mode.play(g,0);await g.want('phase',1);
 const save=await record(),pts=mode.scoreFromSave?save?.best:await g.n('score');
 assert(pts>0);if(mode.type==='gearrescue')assert.equal(save?.clearMask,1);
 else assert.equal(save?.open??save?.unlocked,2);
 assert.equal(save?.best??save?.scores?.[0],pts);
 await reach(async()=>(await saved())?.best===pts,'real full play updates its own library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back restores focus to exact archive card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enter(mode,g,host,1);
 assert.deepEqual(await record(),save);await proof('actual-cleared-full-course-two-resume');
}

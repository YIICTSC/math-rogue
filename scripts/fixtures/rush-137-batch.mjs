import assert from 'node:assert/strict';
import {washiDriver,washiKeys,washiSave} from './washi-crease-courier-rush-driver.mjs';
import {heightDriver,heightKeys,heightSave} from './cloud-height-rush-driver.mjs';
import {cartsDriver,cartsControls,cartsSave,cartsShort,cartsFull} from './greenhouse-switch-carts-driver.mjs';

const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const dirs={L:1,R:2,U:4,D:8,A:16,B:32};
const fanControls={1:'left',2:'right',4:'up',8:'down',16:'a',32:'b',64:'menu'};
// Physical routes cross the animated swept cells only after the rotation finishes.
const fanPlans=[
 'RB    RBRRRUBDDDA    RBRRRRUB',
 'RRRUUUBLB    RRRDDDRDA    RRRUURRUBLLDDDBLLLLUUUB',
 'UUULLUBLDDDRRA    RRRURUB    RRRRDRRBLLLULLBDDDLDLB',
 'RRDDDDA    RBRRRRDBLULUUBRUUA    RRRRRRDDDDB',
];
const fromKey=(raw,fn)=>raw===null?null:String(fn(raw));
const savedField=(opts,key,p)=>opts.page.evaluate(([k,f])=>JSON.parse(localStorage.getItem(k)??'{}')[f]??1,[key,p]);
const fanSave='learning-rogue:fan-door-conservatory:v1';
function fanDriver(opts){
 const {host,hold,reach,advance}=opts;
 const read=async k=>{
  if(k==='open')return savedField(opts,fanSave,'open');
  if(k==='scene'){
   // The cover renders before fetching the kernel after re-entry. Wait for actual input readiness.
   if(await host.getAttribute('data-fan-ready')!=='yes')return null;
   return fromKey(await host.getAttribute('data-fan-scene'),v=>v==='route'?'levels':v);
  }
  if(k==='stage')return fromKey(await host.getAttribute('data-fan-stage'),v=>Math.max(0,Number(v)-1));
  return host.getAttribute('data-fan-'+k);
 };
 const n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'fan '+k+'='+v);
 async function press(k){const up=await hold(k);try{await advance(45);}finally{await up();}await advance(58);}
 async function route(seq){for(let i=0;i<seq.length;i++){
  if(seq[i]===' '){while(seq[i+1]===' ')i++;await advance(480);await want('active',-1);}
  else await press(dirs[seq[i]]);
 }}
 return {read,n,want,press,route};
}
function washiAdapter(opts){
 const d=washiDriver(opts),read=(k)=>d.value(k),want=(k,v)=>d.wait(k,v);
 return {...d,read,want};
}
function heightAdapter(opts){
 const d=heightDriver(opts);
 const read=async k=>{
  if(k==='scene')return fromKey(await d.read(k),v=>v==='route'?'levels':v);
  if(k==='stage')return fromKey(await d.read(k),v=>Number(v)-1);
  if(k==='phase')return fromKey(await d.read(k),v=>({2:3,3:2})[v]??v);
  return d.read(k);
 };
 const n=async k=>Number(await read(k)??-99);
 const want=(k,v)=>opts.reach(async()=>String(await read(k))===String(v),'height '+k+'='+v);
 return {...d,read,n,want};
}
function cartsAdapter(opts){
 const d=cartsDriver(opts);
 return d;
}
const useShort=(i)=>i===8;
export const batch137Modes=[
 {id:'lab/pocket-washi-crease-courier',type:'washi',shell:'.washi-crease-courier',
  attr:'data-washi-',control:'data-washi-control',title:'[data-washi-scene="title"]',
  titleName:'LongCat',author:'jaguile6',titleDisplay:'Washi Crease Courier',selection:'levels',stage:'stage',
  cut:'cut',keys:washiKeys,save:washiSave,driver:washiAdapter,localGate:true,shortMs:12_000,lateMs:44_000,
  trials:['armed-only','first-seal-only','walk-only','idle-unplayed','wrong-seal-order','host-clock'],fatal:'wrong-seal-order',
  ready:async g=>{await g.want('phase',0);await g.want('level',8);await g.want('stamp',0);},
  quiet:async g=>g.want('untimed',1),ordinaryQuiet:async g=>g.want('untimed',0),
  play:async g=>g.play(),fail:async g=>g.wrongOrder(),
  progress:async g=>g.press(2),
  negative:async(g,t)=>{
   if(t==='armed-only'){await g.press(16);await g.want('fold',1);}
   else if(t==='first-seal-only'){for(const k of [2,2,16,2])await g.press(k);await g.want('stamp',1);await g.want('used',1);}
   else if(t==='walk-only'){await g.press(2);await g.want('pos',1);}
   else if(t==='idle-unplayed')await g.want('stamp',0);
   else throw Error(t);
   await g.want('phase',0);
  },
 },
 {id:'lab/pocket-fan-door-conservatory',type:'fandoor',shell:'.fan-door-conservatory',
  attr:'data-fan-',control:'data-fan-control',controlValues:fanControls,title:'[data-fan-scene="title"][data-fan-ready="yes"]',
  titleName:'Kwirk',author:'Press Play On Tape',titleDisplay:'Fan Door Conservatory',selection:'levels',stage:'stage',keys,
  save:fanSave,driver:fanDriver,localGate:true,scoreFromSave:true,discoverOnReady:true,packageOnlyLicense:true,licensePhrase:'Redistribution and use in source and binary forms',
  shortMs:38_000,lateMs:46_000,
  trials:['first-wall-stall','seedling-in-hand','rotation-only','idle-unplayed','three-real-wall-stalls','host-clock'],fatal:'three-real-wall-stalls',
  ready:async g=>{await g.want('phase',0);await g.want('pos',47);await g.want('planted',0);},
  quiet:async g=>g.want('clock',0),ordinaryQuiet:async g=>assert((await g.n('clock'))>0),
  play:async(g,i)=>{await g.route(fanPlans[useShort(i)?0:i+1]);await g.want('planted',3);await g.want('phase',1);},
  fail:async g=>{await g.route('RAAA');await g.want('phase',2);await g.want('strain',3);},
  progress:async g=>{await g.route('R');await g.want('pos',48);},
  negative:async(g,t)=>{
   if(t==='first-wall-stall'){await g.route('RA');await g.want('strain',1);}
   else if(t==='seedling-in-hand'){await g.route('RRB');await g.want('hold',1);}
   else if(t==='rotation-only'){await g.route('RB');await g.want('active',0);}
   else if(t!=='idle-unplayed')throw Error(t);
   await g.want('phase',0);await g.want('planted',0);
  },
 },
 {id:'lab/pocket-cloud-height-control',type:'cloudheight',shell:'.cloud-height-control',
  attr:'data-height-',control:'data-height-control',title:'[data-height-scene="title"]',
  titleName:'ArduJudge',author:'ajsaucier',titleDisplay:'Cloud Height Control',selection:'levels',stage:'stage',
  manualSelect:true,cut:'cut',keys:heightKeys,save:heightSave,driver:heightAdapter,localGate:true,discoverOnReady:true,soundLabel:'Game sounds',
  shortMs:22_000,lateMs:42_000,
  trials:['align-without-crossing','only-first-gate','only-one-miss','idle-unplayed','three-real-misses','host-clock'],fatal:'three-real-misses',
  ready:async g=>{await g.want('phase',0);await g.want('passed',0);await g.want('needed',2);},
  quiet:async g=>g.want('untimed',1),ordinaryQuiet:async g=>g.want('untimed',0),
  play:async g=>g.win(),fail:async g=>g.lose(),progress:async g=>g.press(2),
  negative:async(g,t)=>{
   if(t==='align-without-crossing'){await g.aim();await g.want('passed',0);}
   else if(t==='only-first-gate'){await g.one();await g.want('passed',1);}
   else if(t==='only-one-miss'){await g.flyUntil(async()=>await g.n('miss')===1);await g.want('passed',0);}
   else if(t==='idle-unplayed')await g.want('miss',0);
   else throw Error(t);
   await g.want('phase',0);
  },
 },
 {id:'yard/pocket-greenhouse-switch-carts',type:'greencarts',shell:'.greenhouse-switch-carts',
  attr:'data-carts-',control:'data-carts-control',title:'[data-carts-scene="title"]',
  titleName:'Creapawn',author:'Revlis64',titleDisplay:'Greenhouse Switch Carts',selection:'levels',stage:'stage',
  keys:cartsControls,save:cartsSave,driver:cartsAdapter,localGate:true,cut:'cut',shortMs:12_000,lateMs:44_000,
  trials:['exchange-only','first-cart-step','one-invalid-swap','idle-unplayed','three-battery-loss','host-clock'],fatal:'three-battery-loss',
  ready:async g=>{await g.want('phase',0);await g.want('fuses',3);await g.want('locks',0);},
  quiet:async g=>{await g.want('untimed',1);await g.want('left',-1);},ordinaryQuiet:async g=>{await g.want('untimed',0);await g.want('left',-1);},
  play:async(g,i)=>{await g.route(useShort(i)?cartsShort:cartsFull[i]);await g.want('phase',1);},
  fail:async g=>{await g.route([32,32,32]);await g.want('phase',2);await g.want('fuses',0);},
  progress:async g=>g.press(2),
  negative:async(g,t)=>{
   if(t==='exchange-only'){await g.route(cartsShort.slice(0,10));await g.want('red',18);await g.want('blue',16);await g.want('locks',1);}
   else if(t==='first-cart-step'){await g.route(cartsShort.slice(0,5));await g.want('locks',0);}
   else if(t==='one-invalid-swap'){await g.press(32);await g.want('fuses',2);}
   else if(t==='idle-unplayed')await g.want('fuses',3);
   else throw Error(t);
   await g.want('phase',0);
  },
 },
];
export function batch137Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch137Modes.flatMap(m=>[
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
export async function playBatch137Short({mode,test,driver:g,wins,host,record,saved,reach,advance,page,state,playAt}){
 await g.want('scene','field');await host.focus();await mode.ready(g);await (mode.ordinaryQuiet??mode.quiet)(g);
 await noRecord(record,saved,mode,reach);
 if(wins){
  await mode.play(g,8);await reach(async()=>!!(await saved()),'genuine host clear discovers its actual full cabinet');assert.equal(await record(),null);
 } else {
  if(test===mode.fatal)await mode.fail(g);
  else if(test==='host-clock'){
   const late=mode.shortMs-1_400;
   await advance(Math.max(0,late-((await page.evaluate(()=>performance.now()))-playAt)));
   await mode.progress(g);await g.want('phase',0);assert.equal((await state()).tag,'play');
  } else await mode.negative(g,test);
  await noRecord(record,saved,mode,reach);
 }
}
export async function assertBatch137Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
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
export async function playBatch137Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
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
 assert(pts>0);assert.equal(save?.open??save?.unlocked,2);
 assert.equal(save?.best??save?.scores?.[0],pts);
 await reach(async()=>(await saved())?.best===pts,'real full play updates its own library score');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back restores focus to exact archive card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enter(mode,g,host,1);
 assert.deepEqual(await record(),save);await proof('actual-cleared-full-course-two-resume');
}

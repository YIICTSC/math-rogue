import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {flightPlan,tunnelButtons,tunnelSave} from './wind-tunnel-driver.mjs';
import {skateDriver,skateSave,skateKeys} from './wall-glow-skating-rush-driver.mjs';
import {shelfDriver,shelfSave,controls as shelfKeys,tapTarget,fullTarget,imperfect,lossRows} from './display-shelf-rush-driver.mjs';
import {coursePlan,pulseSave,keys as pulseKeys} from './waterlab-pulse-driver.mjs';
const rootCabin=(name,tag)=>({shell:'.'+name,attr:'data-'+tag+'-',control:'data-'+tag+'-control',title:'[data-'+tag+'-scene="title"]',selection:'levels',stage:'stage',localGate:true});
function common(tag,{host,hold,reach,advance},alias={},ms=[37,36]){
 const read=k=>host.getAttribute('data-'+tag+'-'+(alias[k]??k)),n=async k=>{const v=await read(k);assert.notEqual(v,null,k);return Number(v);};
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),tag+' '+k+'='+v);
 const press=async mask=>{const release=await hold(mask);try{await advance(ms[0]);}finally{await release();}await advance(ms[1]);};
 return {read,n,want,press,advance};
}
let tunnelBytes;
function tunnel(o){
 const g=common('tunnel',o,{score:'points'});const {hold,advance,reach}=o;
 async function untilAge(v){
   const now=await g.n('age');if(v-now>1)await advance(Math.floor((v-now-1)*1000/30));
   for(let i=0;i<50&&await g.n('age')<v;i++)await advance(2);
   assert.equal(await g.n('age'),v,'each exact native flight input boundary');
 }
 async function fly(stage,short,limit){
   const age=await g.n('age');assert.equal(await g.n('active'),0);
   tunnelBytes??=readFile(new URL('../../public/arcade/windtunnel-weather-courier/core.wasm',import.meta.url));
   const core=(await WebAssembly.instantiate(await tunnelBytes)).instance.exports;
   const seq=flightPlan(core,stage,short,age),end=Math.min(seq.length,limit??seq.length);
   for(let i=0;i<end;){
     const mask=seq[i];let j=i+1;while(j<end&&seq[j]===mask)j++;
     const release=mask?await hold(mask):null;
     try{await untilAge(age+j);}finally{await release?.();}
     i=j;
   }
 }
 async function fail(){await g.press(32);await advance(4_300);await reach(async()=>await g.n('phase')>0,'real dry-flight third collision');await g.want('phase',2);await g.want('shields',0);}
 return {...g,fly,fail};
}
function skate(o){
 const g=skateDriver(o),read=async k=>{
   const v=await g.read(k);if(k==='scene')return v==='course'?'levels':v;
   if(k==='stage')return String(Math.max(0,Number(v)-1));
   if(k==='phase')return String(({2:3,3:2})[v]??v);return v;
 };
 const want=(k,v)=>o.reach(async()=>String(await read(k))===String(v),'skate '+k+'='+v);
 const n=async k=>Number(await read(k));
 const press=async(mask,frames)=>{if(await read('scene')==='field'&&await n('phase')===0)return g.press(mask,frames);
  const release=await o.hold(mask);try{await o.advance(37);}finally{await release();}await o.advance(36);};
 return {...g,read,n,want,press};
}
function shelf(o){const g=shelfDriver(o);return {...g,read:g.value,want:g.wait};}
function water(o){
 const g=common('pulse',o,{score:'points'},[39,46]);
 const route=async seq=>{for(const a of seq){await g.press(a.k);for(const [k,v]of Object.entries(a.w??{}))await g.want(k,v);}};
 return {...g,route};
}
const timed=async(g)=>{await g.want('untimed',0);await g.want('left',0);};
const untimed=async(g)=>{await g.want('untimed',1);await g.want('left',0);};
const shelfRows=[fullTarget,[5,2,4],[4,2,4]];
export const batch145Modes=[
 {...rootCabin('windtunnel-weather-courier','tunnel'),id:'yard/pocket-windtunnel-weather-courier',type:'windtunnel',titleName:'Helii',author:'Stephen Eisenhauer',titleDisplay:'Wind-Tunnel Weather Courier',keys:tunnelButtons,driver:tunnel,save:tunnelSave,cut:'cut',shortMs:15_000,lateMs:43_400,
  trials:['first-ring-only','brakes-only','direction-only','idle','third-collision','host-clock'],fatal:'third-collision',
  ready:async g=>{await g.want('phase',0);await g.want('active',0);await g.want('passed',0);},
  quiet:untimed,ordinaryQuiet:timed,play:(g,i)=>g.fly(i===8?0:i,i===8),fail:g=>g.fail(),progress:g=>g.press(32),
  negative:async(g,k)=>{if(k==='first-ring-only'){await g.advance(11_700);await g.fly(0,true,50);await g.want('passed',1);await g.want('shields',3);}
   else if(k==='brakes-only')await g.press(16);else if(k==='direction-only')await g.press(2);
   await g.want('phase',0);}
 },
 {...rootCabin('wall-glow-skating','skate'),id:'gym/pocket-wall-glow-skating',type:'wallglowskating',titleName:'Omega Chase',author:'Karl P. Williams',titleDisplay:'Wall-Glow Skating',keys:skateKeys,driver:skate,save:skateSave,cut:'cut',manualSelect:true,discoverOnReady:true,soundLabel:'Game sounds',shortMs:24_000,lateMs:50_000,
  trials:['first-wall-only','center-only','one-wrong-wall','idle','three-wrong-walls','host-clock'],fatal:'three-wrong-walls',
  ready:async g=>{await g.want('phase',0);await g.want('lit',0);await g.want('fault',0);},
  quiet:async g=>{await g.want('untimed',1);await g.want('left',-1);},ordinaryQuiet:async g=>{await g.want('untimed',0);await g.want('left',-1);},
  play:g=>g.win(),fail:g=>g.lose(),progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='first-wall-only'){await g.lap();await g.want('lit',1);await g.brake(14);}
   else if(k==='center-only'){await g.brake(13);await g.want('lit',0);}
   else if(k==='one-wrong-wall'){await g.line();await g.firstContact(2);await g.want('fault',1);await g.brake(14);}
   await g.want('phase',0);}
 },
 {...rootCabin('display-shelf','shelf'),id:'lab/pocket-display-shelf',type:'displayshelf',titleName:'Mastermind',author:'Frank van de Ven',titleDisplay:'Display Shelf Studio',keys:shelfKeys,driver:shelf,save:shelfSave,shortMs:16_000,lateMs:43_500,
  trials:['first-clue','draft-only','duplicate-check','idle','four-wrong-rows','host-clock'],fatal:'four-wrong-rows',
  ready:async g=>{await g.want('phase',0);await g.want('level',8);await g.want('tries',0);},
  quiet:g=>g.want('untimed',1),ordinaryQuiet:g=>g.want('untimed',0),
  play:(g,i)=>g.solve(i===8?tapTarget:shelfRows[i]),
  fail:async g=>{for(const row of lossRows)await g.inspect(row);await g.want('phase',2);await g.want('tries',4);},
  progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='first-clue'||k==='duplicate-check'){await g.inspect(imperfect);if(k==='duplicate-check')await g.inspect(imperfect);await g.want('tries',1);}
   else if(k==='draft-only'){await g.fill(tapTarget);await g.want('tries',0);}await g.want('phase',0);}
 },
 {...rootCabin('waterlab-pulse-line','pulse'),id:'lab/pocket-waterlab-pulse-line',type:'waterlabpulse',titleName:'Pipe Boy',author:'Glitsch3n',titleDisplay:'Water Lab Pulse Line',keys:pulseKeys,driver:water,save:pulseSave,cut:'cut',shortMs:27_000,lateMs:43_300,
  trials:['pipe-only','filter-only','one-leak','idle','empty-pressure','host-clock'],fatal:'empty-pressure',
  ready:async g=>{await g.want('phase',0);await g.want('room',8);await g.want('distance',0);await g.want('pressure',2);},
  quiet:untimed,ordinaryQuiet:timed,play:(g,i)=>g.route(coursePlan(i)),lateWin:g=>g.route(coursePlan(8,{damage:true})),
  fail:async g=>{await g.press(32);await g.want('pressure',1);await g.press(32);await g.want('phase',2);},
  progress:g=>g.press(2),
  negative:async(g,k)=>{if(k==='pipe-only'){await g.press(16);await g.want('placed',1);await g.want('distance',0);}
   else if(k==='filter-only'){const plan=coursePlan(8);await g.route(plan.slice(0,plan.findIndex(a=>a.capture)+1));await g.want('filtered',1);await g.want('valved',0);}
   else if(k==='one-leak'){await g.press(32);await g.want('pressure',1);}await g.want('phase',0);}
 }
];
export function batch145Cases(){
 const touch=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch145Modes.flatMap(m=>[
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
export async function playBatch145Short({mode,test,driver:g,wins,host,record,saved,reach,advance,page,state,playAt}){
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
export async function assertBatch145Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved,reach}){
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
export async function playBatch145Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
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
